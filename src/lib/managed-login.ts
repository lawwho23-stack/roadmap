import "server-only";
import { and, eq, sql } from "drizzle-orm";
import {
  NEON_AUTH_COOKIE_PREFIX,
  NEON_AUTH_SESSION_COOKIE_NAME,
  NEON_AUTH_SESSION_DATA_COOKIE_NAME,
  parseSetCookies,
  processAuthMiddleware,
  validateSessionData,
} from "@neon/auth/server";
import { db } from "@/db";
import { loginSession, user } from "@/db/schema";
import { getManagedAuthConfig } from "./managed-auth";

type LoginMethod = "password" | "oauth";
type ManagedSessionRow = { id: string; userId: string; expiresAt: Date | string };

export async function registerManagedLogin(input: { sessionId: string; userId: string; method: LoginMethod; expiresAt: Date }) {
  // A session's method is immutable. Replaying a callback cannot reclassify an existing password session.
  await db.insert(loginSession).values(input).onConflictDoNothing();
  const [saved] = await db.select().from(loginSession).where(and(eq(loginSession.sessionId, input.sessionId), eq(loginSession.userId, input.userId))).limit(1);
  if (!saved || saved.method !== input.method) throw new Error("The authentication session could not be registered.");
}

async function matchingProfile(userId: string, email: string) {
  const [profile] = await db.select({ id: user.id, email: user.email }).from(user).where(eq(user.id, userId)).limit(1);
  return profile?.email.trim().toLowerCase() === email.trim().toLowerCase() ? profile : null;
}

export async function recordManagedPasswordLogin(response: Response): Promise<boolean> {
  if (!response.ok) return false;
  const result: unknown = await response.clone().json().catch(() => null);
  if (!result || typeof result !== "object" || !("token" in result) || typeof result.token !== "string" || !("user" in result) || !result.user || typeof result.user !== "object") return false;
  const incoming = result.user;
  if (!("id" in incoming) || typeof incoming.id !== "string" || !("email" in incoming) || typeof incoming.email !== "string") return false;
  if (!await matchingProfile(incoming.id, incoming.email)) return false;
  // Managed identity tables are read-only. The remote service owns passwords and sessions.
  const sessions = await db.execute<ManagedSessionRow>(sql`
    SELECT id::text AS id, "userId"::text AS "userId", "expiresAt" AS "expiresAt"
    FROM neon_auth.session
    WHERE token = ${result.token} AND "userId" = ${incoming.id}::uuid AND "expiresAt" > now()
    LIMIT 1
  `);
  const session = sessions.rows[0];
  if (!session) return false;
  await registerManagedLogin({ sessionId: session.id, userId: session.userId, method: "password", expiresAt: new Date(session.expiresAt) });
  return true;
}

/** Clear newly issued cookies when remote authentication cannot be matched to a provisioned AC profile. */
export function clearManagedAuthCookies(response: Response, issuedCookies: string[] = []) {
  const cleared = new Response(response.body, { status: response.status, statusText: response.statusText, headers: new Headers(response.headers) });
  const names = new Set([NEON_AUTH_SESSION_COOKIE_NAME, NEON_AUTH_SESSION_DATA_COOKIE_NAME]);
  for (const header of issuedCookies) for (const cookie of parseSetCookies(header)) if (cookie.name.startsWith(NEON_AUTH_COOKIE_PREFIX)) names.add(cookie.name);
  for (const name of names) cleared.headers.append("Set-Cookie", `${name}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
  cleared.headers.set("Cache-Control", "no-store");
  return cleared;
}

export async function completeManagedOAuth(request: Request): Promise<Response> {
  const config = getManagedAuthConfig();
  const failure = () => clearManagedAuthCookies(Response.redirect(new URL("/sign-in?error=google_account_not_available", request.url), 303));
  // This route owns verifier consumption. Ordinary proxy middleware must exclude /auth/complete.
  const exchange = await processAuthMiddleware({
    request, pathname: "/auth/complete", skipRoutes: ["/auth/complete"], loginUrl: "/sign-in",
    baseUrl: config.baseUrl, cookieSecret: config.cookies.secret,
    sessionDataTtl: config.cookies.sessionDataTtl, sameSite: config.cookies.sameSite,
  });
  if (exchange.action !== "redirect_oauth") return failure();
  const issued = exchange.cookies.flatMap(header => parseSetCookies(header));
  const tokenCookie = issued.find(cookie => cookie.name === NEON_AUTH_SESSION_COOKIE_NAME && cookie.value && cookie.maxAge !== 0);
  const dataCookie = issued.find(cookie => cookie.name === NEON_AUTH_SESSION_DATA_COOKIE_NAME && cookie.value && cookie.maxAge !== 0);
  if (!tokenCookie || !dataCookie) return failure();
  const validated = await validateSessionData(dataCookie.value, config.cookies.secret);
  const payload = validated.valid ? validated.payload : null;
  if (!payload?.user || !payload.session || payload.user.emailVerified !== true || !await matchingProfile(payload.user.id, payload.user.email)) return failure();
  const expiresAt = new Date(payload.session.expiresAt);
  if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date()) return failure();
  // The upstream exchange has authenticated an OAuth session. Bind the bypass to this exact ID only.
  await registerManagedLogin({ sessionId: payload.session.id, userId: payload.user.id, method: "oauth", expiresAt });
  const response = Response.redirect(new URL("/dashboard", request.url), 303);
  // Response.redirect() has immutable headers; preserve the SDK cookie attributes on a fresh response.
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  for (const cookie of exchange.cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}
