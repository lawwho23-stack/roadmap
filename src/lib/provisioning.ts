import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import type { UserWithRole } from "@neon/auth/types";
import { db } from "@/db";
import { account, loginSession, session, user } from "@/db/schema";
import { requireAdmin } from "./access";
import { getManagedAuth, isManagedAuth } from "./managed-auth";

// Only intentionally written, credential-free guidance may cross the admin action boundary.
export class ProvisioningError extends Error {}

// @neon/auth 0.8.2 loses nested admin inference through its plugin-array declaration.
// This narrow contract mirrors its installed admin endpoints; all requests still
// pass through the managed SDK and its authenticated Next.js request context.
type ManagedResult<T> = { data: T | null; error: unknown };
type AdminApi = {
  createUser(input: { email: string; password: string; name: string; role: "user" }): Promise<ManagedResult<{ user: UserWithRole }>>;
  removeUser(input: { userId: string }): Promise<ManagedResult<{ success: boolean }>>;
  setUserPassword(input: { userId: string; newPassword: string }): Promise<ManagedResult<{ status: boolean }>>;
  revokeUserSessions(input: { userId: string }): Promise<ManagedResult<{ success: boolean }>>;
};

type RemoteIdentity = { id: string; email: string; role: string | null; emailVerified: boolean };
async function findRemoteIdentity(lookup: { email: string } | { id: string }): Promise<RemoteIdentity | undefined> {
  try {
    // Identity inspection is read-only. All password and session changes use the SDK.
    const where = "email" in lookup ? sql`lower(email) = ${lookup.email}` : sql`id = ${lookup.id}`;
    const result = await db.execute<RemoteIdentity>(sql`select id, email, role, "emailVerified" from neon_auth."user" where ${where} limit 1`);
    return result.rows[0];
  } catch {
    throw new ProvisioningError("The managed identity could not be checked. Confirm database access and try again before changing this account.");
  }
}
function requireRemoteMember(identity: RemoteIdentity | undefined): asserts identity is RemoteIdentity {
  if (!identity) throw new ProvisioningError("The managed identity could not be found. Review the identity before changing this member account.");
  if (identity.role !== "user") throw new ProvisioningError("This identity has an administrator or unsupported role. Manage it through identity administration instead of member provisioning or password reset.");
}

export function generateTemporaryPassword() { return randomBytes(24).toString("base64url"); }
export async function provisionAccount(email: string, name: string): Promise<{ userId: string; password: string }> {
  await requireAdmin();
  const normalized = email.trim().toLowerCase();
  const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, normalized)).limit(1);
  if (existing) throw new Error("This account already exists. Record a payment to renew access, or reset its password separately.");
  const password = generateTemporaryPassword();
  if (isManagedAuth()) {
    const admin = getManagedAuth().admin as AdminApi;
    let remote: Pick<RemoteIdentity, "id" | "emailVerified">;
    let createdIdentity = false;
    const preexisting = await findRemoteIdentity({ email: normalized });
    if (preexisting) {
      // An earlier Google attempt may have created only the managed identity.
      // Attach that exact identity after payment, without creating another user.
      requireRemoteMember(preexisting);
      const [local] = await db.select({ id: user.id }).from(user).where(eq(user.id, preexisting.id)).limit(1);
      if (local) throw new ProvisioningError("This identity already has an AC account. Record a payment or reset its password from the existing member account.");
      try {
        const changed = await admin.setUserPassword({ userId: preexisting.id, newPassword: password });
        if (changed.error || !changed.data?.status) throw new Error("Password update was not confirmed.");
      } catch {
        throw new ProvisioningError("The existing identity's temporary password could not be set. Check your administrator session before retrying provisioning.");
      }
      try {
        const revoked = await admin.revokeUserSessions({ userId: preexisting.id });
        if (revoked.error || !revoked.data?.success) throw new Error("Session revocation was not confirmed.");
      } catch {
        throw new ProvisioningError("The existing identity's password changed, but session revocation could not be confirmed. Retry provisioning before sharing credentials.");
      }
      remote = preexisting;
    } else {
      try {
        const result = await admin.createUser({ email: normalized, password, name: name.trim(), role: "user" });
        if (result.error || !result.data?.user?.id) throw new Error("Identity creation was not confirmed.");
        remote = result.data.user;
        createdIdentity = true;
      } catch {
        throw new ProvisioningError("The identity could not be created. Check your administrator session and whether this email already has an identity before retrying.");
      }
    }
    try {
      await db.insert(user).values({ id: remote.id, email: normalized, name: name.trim(), role: "user", mustChangePassword: true, emailVerified: remote.emailVerified });
    } catch {
      // A dropped connection can hide a committed INSERT. Confirm its outcome before
      // compensation so we cannot remove the identity of an already-created AC account.
      let persisted;
      try { [persisted] = await db.select({ id: user.id, email: user.email }).from(user).where(eq(user.id, remote.id)).limit(1); }
      catch { throw new ProvisioningError("The identity was created, but AC account setup could not be verified. Check the existing identity and account before attempting provisioning again."); }
      if (persisted?.email === normalized) return { userId: remote.id, password };
      if (persisted) throw new ProvisioningError("The identity was created, but an account conflict requires review before provisioning can continue.");
      if (!createdIdentity) throw new ProvisioningError("AC account setup failed. The existing managed identity was preserved; resolve the account conflict before retrying provisioning.");
      // Compensate only our newly created identity; never remove an existing buyer's account.
      try {
        const cleanup = await admin.removeUser({ userId: remote.id });
        if (cleanup.error || !cleanup.data?.success) throw new Error("Cleanup was not confirmed.");
      } catch {
        throw new ProvisioningError("The identity was created, but AC account setup failed and cleanup could not be confirmed. Resolve the existing identity before attempting to create this account again.");
      }
      throw new ProvisioningError("AC account setup failed. The newly created identity was removed; it is safe to retry provisioning.");
    }
    return { userId: remote.id, password };
  }
  const passwordHash = await hashPassword(password);
  const userId = crypto.randomUUID();
  await db.transaction(async tx => {
    await tx.insert(user).values({ id: userId, email: normalized, name: name.trim(), role: "user", mustChangePassword: true, emailVerified: false });
    await tx.insert(account).values({ userId, accountId: userId, providerId: "credential", password: passwordHash });
  });
  return { userId, password };
}
export async function resetMemberPassword(userId: string): Promise<string> {
  const actor = await requireAdmin();
  if (actor.user.id === userId) throw new Error("Change your own password from your account page.");
  const [exists] = await db.select({ id: user.id }).from(user).where(eq(user.id, userId)).limit(1);
  if (!exists) throw new Error("Member not found.");
  const password = generateTemporaryPassword();
  if (isManagedAuth()) {
    const admin = getManagedAuth().admin as AdminApi;
    requireRemoteMember(await findRemoteIdentity({ id: userId }));
    try {
      const changed = await admin.setUserPassword({ userId, newPassword: password });
      if (changed.error || !changed.data?.status) throw new Error("Password change was not confirmed.");
    } catch {
      throw new ProvisioningError("The member's password could not be reset. Check your administrator session and try again.");
    }
    let revoked = false;
    try {
      const result = await admin.revokeUserSessions({ userId });
      revoked = !result.error && result.data?.success === true;
    } catch { /* Keep partial remote failures separate from a completed reset. */ }
    // Invalidate AC's login records even if the remote revocation could not be confirmed.
    try {
      await db.transaction(async tx => {
        await tx.update(user).set({ mustChangePassword: true }).where(eq(user.id, userId));
        await tx.delete(loginSession).where(eq(loginSession.userId, userId));
      });
    } catch {
      throw new ProvisioningError("The password changed, but AC's account state could not be updated. Retry the reset before sharing credentials.");
    }
    if (!revoked) throw new ProvisioningError("The password changed, but session revocation could not be confirmed. Retry the reset before sharing credentials.");
    return password;
  }
  const passwordHash = await hashPassword(password);
  await db.transaction(async tx => {
    // Every provisioned AC account has one credential identity. Google links are preserved.
    const credentials = await tx.select().from(account).where(eq(account.userId, userId));
    const passwordAccount = credentials.find(a => a.providerId === "credential");
    if (passwordAccount) await tx.update(account).set({ password: passwordHash, updatedAt: new Date() }).where(eq(account.id, passwordAccount.id));
    else await tx.insert(account).values({ userId, accountId: userId, providerId: "credential", password: passwordHash });
    await tx.update(user).set({ mustChangePassword: true }).where(eq(user.id, userId));
    await tx.delete(session).where(eq(session.userId, userId));
  });
  return password;
}
