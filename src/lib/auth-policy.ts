import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { account, user } from "@/db/schema";

type Identity = { email?: unknown; emailVerified?: unknown };
type Source = { action: string; method: string; oauth?: { providerId: string; profile?: Record<string, unknown> } };
const denied = { error: "account_not_available", errorDescription: "Use the Google email activated after your payment, or contact AC." };

// Better Auth calls this before a provider account is linked and on every returning OAuth sign-in.
export async function validateIncomingIdentity(incoming: Identity, source: Source) {
  if (source.action === "create-user") return denied;
  if (source.method !== "oauth" || source.oauth?.providerId !== "google") return denied;
  if (incoming.emailVerified !== true || typeof incoming.email !== "string") return denied;
  const email = incoming.email.trim().toLowerCase();
  const [provisioned] = await db.select({ id: user.id }).from(user).where(eq(user.email, email)).limit(1);
  if (!provisioned) return denied;
  const subject = source.oauth.profile?.sub;
  if (typeof subject === "string") {
    const [linked] = await db.select({ userId: account.userId }).from(account)
      .where(and(eq(account.providerId, "google"), eq(account.accountId, subject))).limit(1);
    if (linked && linked.userId !== provisioned.id) return denied;
  }
}
