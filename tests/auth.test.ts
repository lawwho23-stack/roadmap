import { beforeAll, beforeEach, afterAll, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import { readdirSync, readFileSync } from "node:fs";
import { hashPassword } from "better-auth/crypto";
import * as schema from "../src/db/schema";

type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;
const context = vi.hoisted(() => ({ database: null as TestDatabase | null }));
vi.mock("@/db", () => ({ db: new Proxy({}, { get(_target, key) { const value = Reflect.get(context.database!, key); return typeof value === "function" ? value.bind(context.database) : value; } }) }));
vi.mock("better-auth/next-js", () => ({ nextCookies: () => ({ id: "test-next-cookies" }) }));

let client: PGlite;
let auth: ReturnType<typeof import("../src/lib/auth")["getAuth"]>;
const origin = "http://localhost:3000";
const password = "Test-password-12345";
async function request(path: string, body?: Record<string, unknown>, cookie?: string) {
  return auth.handler(new Request(`${origin}/api/auth${path}`, {
    method: body ? "POST" : "GET", headers: { "content-type": "application/json", origin, ...(cookie ? { cookie } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }));
}
function cookieHeader(response: Response) { return response.headers.getSetCookie().map(value => value.split(";")[0]).join("; "); }

async function googleCallback(email = "paid@example.com", verified = true) {
  const authContext = await auth.$context;
  const provider = authContext.socialProviders.find(value => value.id === "google")!;
  // Stub only the external identity exchange. Exercise real state, callback, linking and session handlers.
  provider.validateAuthorizationCode = async () => ({ accessToken: "fixture-provider-token", scopes: ["openid", "email", "profile"] });
  provider.getUserInfo = async () => ({
    user: { name: "Paid learner", email, emailVerified: verified },
    data: { sub: "fixture-google-subject", name: "Paid learner", email, email_verified: verified },
  });
  const start = await request("/sign-in/social", { provider: "google", callbackURL: `${origin}/dashboard`, errorCallbackURL: `${origin}/sign-in?error=google`, disableRedirect: true });
  expect(start.status).toBe(200);
  const { url } = await start.json();
  const state = new URL(url).searchParams.get("state");
  expect(state).toBeTruthy();
  return request(`/callback/google?code=fixture-code&state=${encodeURIComponent(state!)}`, undefined, cookieHeader(start));
}

beforeAll(async () => {
  client = new PGlite();
  for (const file of readdirSync("drizzle").filter(f => f.endsWith(".sql")).sort()) await client.exec(readFileSync(`drizzle/${file}`, "utf8"));
  context.database = drizzle(client, { schema });
  process.env.BETTER_AUTH_URL = origin;
  process.env.BETTER_AUTH_SECRET = "test-only-auth-secret-at-least-32-characters";
  process.env.GOOGLE_CLIENT_ID = "test-google-client";
  process.env.GOOGLE_CLIENT_SECRET = "test-google-secret";
  const { getAuth } = await import("../src/lib/auth");
  auth = getAuth();
});
beforeEach(async () => {
  await client.exec('TRUNCATE ac."user", ac.account, ac.session, ac.rate_limit, ac.verification CASCADE');
  await context.database!.insert(schema.user).values({ id: "paid-user", name: "Paid learner", email: "paid@example.com", role: "user", mustChangePassword: true });
  await context.database!.insert(schema.account).values({ userId: "paid-user", accountId: "paid-user", providerId: "credential", password: await hashPassword(password) });
});
afterAll(async () => { await client?.close(); });

describe("provisioned-account authentication", () => {
  it.each([false, true])("keeps one account for both methods when password-first is %s", async passwordFirst => {
    if (passwordFirst) expect((await request("/sign-in/email", { email: "paid@example.com", password })).status).toBe(200);
    const google = await googleCallback();
    expect(google.status).toBe(302);
    expect(google.headers.get("location")).toBe(`${origin}/dashboard`);
    const current = await request("/get-session", undefined, cookieHeader(google));
    const googleSession = await current.json();
    expect(googleSession.user.id).toBe("paid-user");
    expect(googleSession.session.authMethod).toBe("google");
    const credential = await request("/sign-in/email", { email: "paid@example.com", password });
    expect(credential.status).toBe(200);
    expect((await credential.json()).user.id).toBe("paid-user");
    expect(await context.database!.select().from(schema.user)).toHaveLength(1);
    const identities = await context.database!.select().from(schema.account);
    expect(identities).toHaveLength(2);
    expect(identities.every(identity => identity.userId === "paid-user")).toBe(true);
  });
  it("rejects an unverified Google email without linking it", async () => {
    const google = await googleCallback("paid@example.com", false);
    expect(google.headers.get("location")).toContain("error=");
    expect(await context.database!.select().from(schema.account)).toHaveLength(1);
  });
  it("rejects an unknown Google email without creating an account", async () => {
    const google = await googleCallback("unknown@example.com");
    expect(google.headers.get("location")).toContain("error=");
    expect(await context.database!.select().from(schema.user)).toHaveLength(1);
  });
  it("authenticates generated credentials and preserves the first-password-change requirement", async () => {
    const response = await request("/sign-in/email", { email: "paid@example.com", password });
    expect(response.status).toBe(200);
    const signedIn = await response.json();
    expect(signedIn.user.id).toBe("paid-user");
    const session = await request("/get-session", undefined, cookieHeader(response));
    const result = await session.json();
    expect(result.user.mustChangePassword).toBe(true);
    expect(result.session.authMethod).toBe("password");
  });
  it("rejects public registration without creating another account", async () => {
    const response = await request("/sign-up/email", { name: "Unknown", email: "unknown@example.com", password });
    expect(response.status).toBe(403);
    expect(await context.database!.select().from(schema.user)).toHaveLength(1);
  });
  it("does not accept privilege or temporary-password-state changes from the client", async () => {
    const signedIn = await request("/sign-in/email", { email: "paid@example.com", password });
    await request("/update-user", { name: "Learner", role: "admin", mustChangePassword: false }, cookieHeader(signedIn));
    const [stored] = await context.database!.select().from(schema.user).where(eq(schema.user.id, "paid-user"));
    expect(stored.role).toBe("user");
    expect(stored.mustChangePassword).toBe(true);
  });
  it("disables outgoing-email recovery endpoints", async () => {
    expect((await request("/request-password-reset", { email: "paid@example.com" })).status).toBe(403);
  });
  it("stores login throttling in PostgreSQL and rejects excess attempts", async () => {
    let status = 0;
    for (let attempt = 0; attempt < 10; attempt++) status = (await request("/sign-in/email", { email: "paid@example.com", password: "wrong-password-123" })).status;
    expect(status).toBe(429);
    expect((await context.database!.select().from(schema.rateLimit)).length).toBeGreaterThan(0);
  });
});
