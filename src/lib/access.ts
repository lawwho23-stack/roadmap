import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import { auth } from "./auth";
import { db } from "@/db";
import { loginSession, membership, user } from "@/db/schema";
import { isMembershipActive } from "./membership";
import { getManagedAuth, isManagedAuth } from "./managed-auth";

type AppSession = {
  user: typeof user.$inferSelect;
  session: { id: string; userId: string; token: string; expiresAt: Date; authMethod: string };
};

async function readManagedSession(): Promise<AppSession | null> {
  const result = await getManagedAuth().getSession();
  if (result.error || !result.data?.user || !result.data.session) return null;
  const remote = result.data;
  const [profile] = await db.select().from(user).where(eq(user.id, remote.user.id)).limit(1);
  if (!profile || profile.email.toLowerCase() !== remote.user.email.toLowerCase()) return null;
  // The SDK may return a signed five-minute cache. Check the managed session's live row so
  // admin resets/revocations and bans take effect immediately. Managed tables are read-only.
  const live = await db.execute<{ id: string; expiresAt: Date }>(sql`
    SELECT s.id::text AS id, s."expiresAt" AS "expiresAt"
    FROM neon_auth.session s JOIN neon_auth."user" u ON u.id = s."userId"
    WHERE s.id = ${remote.session.id}::uuid AND s."userId" = ${profile.id}::uuid
      AND s."expiresAt" > now() AND NOT coalesce(u.banned, false)
      AND lower(u.email) = ${profile.email.toLowerCase()}
    LIMIT 1
  `);
  if (!live.rows[0]) return null;
  const [marker] = await db.select().from(loginSession).where(and(eq(loginSession.sessionId, remote.session.id), eq(loginSession.userId, profile.id))).limit(1);
  return { user: profile, session: { id: remote.session.id, userId: profile.id, token: remote.session.token,
    expiresAt: new Date(live.rows[0].expiresAt), authMethod: marker && marker.expiresAt > new Date() ? marker.method : "unknown" } };
}

export async function requireSession(options: { allowPasswordChange?: boolean } = {}) {
  const current = isManagedAuth() ? await readManagedSession() : await auth.api.getSession({ headers: await headers() });
  if (!current) redirect("/sign-in");
  // Read role and password state afresh rather than authorizing from a cookie snapshot.
  const [fresh] = await db.select().from(user).where(eq(user.id, current.user.id)).limit(1);
  if (!fresh) redirect("/sign-in");
  const result = { ...current, user: { ...current.user, ...fresh } };
  if (fresh.mustChangePassword && !["google", "oauth"].includes(current.session.authMethod) && !options.allowPasswordChange) redirect("/change-password");
  return result;
}
export async function getMemberContext() {
  const current = await requireSession();
  const [member] = await db.select().from(membership).where(eq(membership.userId, current.user.id)).limit(1);
  return { ...current, membership: member ?? null, active: isMembershipActive(member), isAdmin: current.user.role === "admin" };
}
export async function requireMember() {
  const context = await getMemberContext();
  if (!context.isAdmin && !context.active) redirect("/account?notice=membership");
  return context;
}
export async function requireAdmin() {
  const current = await requireSession();
  if (current.user.role !== "admin") redirect("/dashboard");
  return current;
}
