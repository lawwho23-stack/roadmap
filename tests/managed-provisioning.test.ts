import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as schema from "../src/db/schema";

type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;
const context = vi.hoisted(() => ({
  database: null as TestDatabase | null,
  authorized: true,
  createUser: vi.fn(),
  removeUser: vi.fn(),
  setUserPassword: vi.fn(),
  revokeUserSessions: vi.fn(),
}));

vi.mock("@/db", () => ({ db: new Proxy({}, { get(_target, key) { const value = Reflect.get(context.database!, key); return typeof value === "function" ? value.bind(context.database) : value; } }) }));
vi.mock("@/lib/access", () => ({ requireAdmin: async () => {
  if (!context.authorized) throw new Error("Forbidden");
  return { user: { id: "managed-admin", role: "admin" }, session: { id: "admin-session" } };
} }));
vi.mock("@/lib/managed-auth", () => ({
  isManagedAuth: () => true,
  getManagedAuth: () => ({ admin: {
    createUser: context.createUser,
    removeUser: context.removeUser,
    setUserPassword: context.setUserPassword,
    revokeUserSessions: context.revokeUserSessions,
  } }),
}));

import { provisionAccount, ProvisioningError, resetMemberPassword } from "../src/lib/provisioning";

let client: PGlite;
const database = () => context.database!;
const remoteUser = (id: string, email = "new@example.test") => ({ id, email, name: "New Member", role: "user", emailVerified: false, createdAt: new Date(), updatedAt: new Date() });

beforeAll(async () => {
  client = new PGlite();
  const migrations = readdirSync(join(process.cwd(), "drizzle")).filter(file => file.endsWith(".sql")).sort();
  if (!migrations.length) throw new Error("Generate database migrations before running integration tests.");
  for (const file of migrations) await client.exec(readFileSync(join(process.cwd(), "drizzle", file), "utf8"));
  // Minimal managed-identity fixture; application migrations never own this schema.
  await client.exec('CREATE SCHEMA neon_auth; CREATE TABLE neon_auth."user" (id text PRIMARY KEY, email text NOT NULL UNIQUE, role text, "emailVerified" boolean NOT NULL DEFAULT false)');
  context.database = drizzle(client, { schema });
});

beforeEach(async () => {
  context.authorized = true;
  vi.resetAllMocks();
  context.createUser.mockResolvedValue({ data: { user: remoteUser("remote-created") }, error: null });
  context.removeUser.mockResolvedValue({ data: { success: true }, error: null });
  context.setUserPassword.mockResolvedValue({ data: { status: true }, error: null });
  context.revokeUserSessions.mockResolvedValue({ data: { success: true }, error: null });
  await client.exec('TRUNCATE ac."user" CASCADE');
  await client.exec('TRUNCATE neon_auth."user"');
  await database().insert(schema.user).values([
    { id: "managed-admin", name: "Admin", email: "admin@example.test", role: "admin", mustChangePassword: false },
    { id: "remote-existing", name: "Existing Member", email: "existing@example.test", mustChangePassword: false },
  ]);
  await seedRemoteIdentity("managed-admin", "admin@example.test", "admin");
  await seedRemoteIdentity("remote-existing", "existing@example.test");
});

afterAll(async () => { await client?.close(); });

async function seedRemoteIdentity(id: string, email: string, role = "user", verified = true) {
  await client.query('INSERT INTO neon_auth."user" (id, email, role, "emailVerified") VALUES ($1, $2, $3, $4)', [id, email, role, verified]);
}

async function seedExistingSessions() {
  const expiresAt = new Date(Date.now() + 60_000);
  await database().insert(schema.loginSession).values([
    { sessionId: "password-marker", userId: "remote-existing", method: "password", expiresAt },
    { sessionId: "oauth-marker", userId: "remote-existing", method: "oauth", expiresAt },
  ]);
  await database().insert(schema.account).values({ id: "local-credential", userId: "remote-existing", accountId: "remote-existing", providerId: "credential", password: "untouched-local-test-hash" });
  await database().insert(schema.session).values({ id: "local-session", userId: "remote-existing", token: "local-session-test-token", expiresAt });
}

describe("managed member provisioning", () => {
  it("creates an AC profile with the remote identity ID and no local credentials", async () => {
    const result = await provisionAccount(" New@Example.Test ", " New Member ");
    expect(result.userId).toBe("remote-created");
    expect(result.password).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(context.createUser).toHaveBeenCalledWith({ email: "new@example.test", name: "New Member", password: result.password, role: "user" });
    const [profile] = await database().select().from(schema.user).where(eq(schema.user.id, "remote-created"));
    expect(profile.email).toBe("new@example.test");
    expect(profile.role).toBe("user");
    expect(profile.mustChangePassword).toBe(true);
    expect(await database().select().from(schema.account)).toHaveLength(0);
    expect(await database().select().from(schema.session)).toHaveLength(0);
    expect(context.removeUser).not.toHaveBeenCalled();
  });

  it("rejects unauthorized callers without contacting the managed service", async () => {
    context.authorized = false;
    await expect(provisionAccount("new@example.test", "Member")).rejects.toThrow("Forbidden");
    expect(context.createUser).not.toHaveBeenCalled();
  });

  it("adopts a prepayment Google identity and keeps both sign-in methods on its existing ID", async () => {
    await seedRemoteIdentity("prepayment-google-user", "New@Example.Test");
    const result = await provisionAccount(" NEW@example.test ", "Member");
    expect(result.userId).toBe("prepayment-google-user");
    expect(context.createUser).not.toHaveBeenCalled();
    expect(context.setUserPassword).toHaveBeenCalledExactlyOnceWith({ userId: "prepayment-google-user", newPassword: result.password });
    expect(context.revokeUserSessions).toHaveBeenCalledExactlyOnceWith({ userId: "prepayment-google-user" });
    expect(context.removeUser).not.toHaveBeenCalled();
    const [profile] = await database().select().from(schema.user).where(eq(schema.user.id, "prepayment-google-user"));
    expect(profile.email).toBe("new@example.test");
    expect(profile.emailVerified).toBe(true);
    expect(profile.mustChangePassword).toBe(true);
    expect(await database().select().from(schema.account)).toHaveLength(0);
  });

  it("rejects an existing remote administrator without resetting or adopting it", async () => {
    await seedRemoteIdentity("unprovisioned-remote-admin", "new@example.test", "admin");
    await expect(provisionAccount("new@example.test", "Member")).rejects.toThrow("administrator or unsupported role");
    expect(context.createUser).not.toHaveBeenCalled();
    expect(context.setUserPassword).not.toHaveBeenCalled();
    expect(context.revokeUserSessions).not.toHaveBeenCalled();
    expect(context.removeUser).not.toHaveBeenCalled();
    expect(await database().select().from(schema.user).where(eq(schema.user.id, "unprovisioned-remote-admin"))).toHaveLength(0);
  });

  it("preserves an adopted identity when a concurrent local profile prevents its insertion", async () => {
    await seedRemoteIdentity("prepayment-google-user", "new@example.test");
    context.revokeUserSessions.mockImplementationOnce(async () => {
      await database().insert(schema.user).values({ id: "existing-paid-identity", name: "Existing buyer", email: "new@example.test" });
      return { data: { success: true }, error: null };
    });
    await expect(provisionAccount("new@example.test", "Member")).rejects.toThrow("existing managed identity was preserved");
    expect(context.createUser).not.toHaveBeenCalled();
    expect(context.removeUser).not.toHaveBeenCalled();
    expect((await client.query('SELECT id FROM neon_auth."user" WHERE id = $1', ["prepayment-google-user"])).rows).toHaveLength(1);
    expect(await database().select().from(schema.user).where(eq(schema.user.id, "existing-paid-identity"))).toHaveLength(1);
  });

  it("does not create a local profile if an adopted identity's sessions cannot be revoked", async () => {
    await seedRemoteIdentity("prepayment-google-user", "new@example.test");
    context.revokeUserSessions.mockResolvedValueOnce({ data: null, error: { message: "private upstream detail" } });
    await expect(provisionAccount("new@example.test", "Member")).rejects.toThrow("Retry provisioning before sharing credentials");
    expect(context.removeUser).not.toHaveBeenCalled();
    expect(await database().select().from(schema.user).where(eq(schema.user.id, "prepayment-google-user"))).toHaveLength(0);
  });

  it("keeps the existing local-member duplicate check separate from adoption", async () => {
    await expect(provisionAccount("existing@example.test", "Member")).rejects.toThrow("account already exists");
    expect(context.createUser).not.toHaveBeenCalled();
    expect(context.setUserPassword).not.toHaveBeenCalled();
    expect(context.revokeUserSessions).not.toHaveBeenCalled();
  });

  it("does not insert an AC profile when the service returns a creation error", async () => {
    context.createUser.mockResolvedValueOnce({ data: null, error: { message: "private upstream credential detail", status: 500 } });
    await expect(provisionAccount("new@example.test", "Member")).rejects.toThrow(ProvisioningError);
    expect(await database().select().from(schema.user).where(eq(schema.user.email, "new@example.test"))).toHaveLength(0);
    expect(context.removeUser).not.toHaveBeenCalled();
  });

  it("removes only the newly created identity after a local uniqueness failure", async () => {
    context.createUser.mockImplementationOnce(async () => {
      // Simulate a concurrent provision after the preflight email lookup.
      await database().insert(schema.user).values({ id: "existing-paid-identity", name: "Existing buyer", email: "new@example.test" });
      return { data: { user: remoteUser("just-created-identity") }, error: null };
    });
    await expect(provisionAccount("new@example.test", "Member")).rejects.toThrow("newly created identity was removed");
    expect(context.removeUser).toHaveBeenCalledExactlyOnceWith({ userId: "just-created-identity" });
    expect(await database().select().from(schema.user).where(eq(schema.user.id, "existing-paid-identity"))).toHaveLength(1);
    expect(await database().select().from(schema.user).where(eq(schema.user.id, "just-created-identity"))).toHaveLength(0);
  });

  it("does not claim successful cleanup when the removal API returns an error", async () => {
    context.createUser.mockImplementationOnce(async () => {
      await database().insert(schema.user).values({ id: "existing-paid-identity", name: "Existing buyer", email: "new@example.test" });
      return { data: { user: remoteUser("just-created-identity") }, error: null };
    });
    context.removeUser.mockResolvedValueOnce({ data: null, error: { message: "private upstream cleanup detail" } });
    let error: unknown;
    try { await provisionAccount("new@example.test", "Member"); } catch (caught) { error = caught; }
    expect(error).toBeInstanceOf(ProvisioningError);
    expect((error as Error).message).toContain("cleanup could not be confirmed");
    expect((error as Error).message).not.toContain("private upstream");
    expect(context.removeUser).toHaveBeenCalledExactlyOnceWith({ userId: "just-created-identity" });
  });
});

describe("managed password resets", () => {
  it("rejects a remotely elevated administrator even if its AC profile is still a member", async () => {
    await client.query('UPDATE neon_auth."user" SET role = $1 WHERE id = $2', ["admin", "remote-existing"]);
    await expect(resetMemberPassword("remote-existing")).rejects.toThrow("administrator or unsupported role");
    expect(context.setUserPassword).not.toHaveBeenCalled();
    expect(context.revokeUserSessions).not.toHaveBeenCalled();
  });

  it("returns a temporary password only after password change and session revocation succeed", async () => {
    await seedExistingSessions();
    const password = await resetMemberPassword("remote-existing");
    expect(password).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(context.setUserPassword).toHaveBeenCalledExactlyOnceWith({ userId: "remote-existing", newPassword: password });
    expect(context.revokeUserSessions).toHaveBeenCalledExactlyOnceWith({ userId: "remote-existing" });
    const [profile] = await database().select().from(schema.user).where(eq(schema.user.id, "remote-existing"));
    expect(profile.mustChangePassword).toBe(true);
    expect(await database().select().from(schema.loginSession)).toHaveLength(0);
    const [credential] = await database().select().from(schema.account);
    expect(credential.password).toBe("untouched-local-test-hash");
    expect(await database().select().from(schema.session)).toHaveLength(1);
  });

  it("does not proceed when the remote password operation fails", async () => {
    await seedExistingSessions();
    context.setUserPassword.mockResolvedValueOnce({ data: null, error: { message: "private upstream credential detail" } });
    let error: unknown;
    try { await resetMemberPassword("remote-existing"); } catch (caught) { error = caught; }
    expect(error).toBeInstanceOf(ProvisioningError);
    expect((error as Error).message).toContain("could not be reset");
    expect((error as Error).message).not.toContain("private upstream");
    expect(context.revokeUserSessions).not.toHaveBeenCalled();
    const [profile] = await database().select().from(schema.user).where(eq(schema.user.id, "remote-existing"));
    expect(profile.mustChangePassword).toBe(false);
    expect(await database().select().from(schema.loginSession)).toHaveLength(2);
  });

  it("invalidates local markers but returns sanitized failure guidance if revocation fails", async () => {
    await seedExistingSessions();
    context.revokeUserSessions.mockResolvedValueOnce({ data: null, error: { message: "private upstream session detail" } });
    let error: unknown;
    try { await resetMemberPassword("remote-existing"); } catch (caught) { error = caught; }
    expect(error).toBeInstanceOf(ProvisioningError);
    expect((error as Error).message).toContain("session revocation could not be confirmed");
    expect((error as Error).message).not.toContain("private upstream");
    const [profile] = await database().select().from(schema.user).where(eq(schema.user.id, "remote-existing"));
    expect(profile.mustChangePassword).toBe(true);
    expect(await database().select().from(schema.loginSession)).toHaveLength(0);
    const newPassword = context.setUserPassword.mock.calls[0][0].newPassword as string;
    expect((error as Error).message).not.toContain(newPassword);
  });

  it("rejects unsuccessful status responses rather than treating them as a completed reset", async () => {
    context.setUserPassword.mockResolvedValueOnce({ data: { status: false }, error: null });
    await expect(resetMemberPassword("remote-existing")).rejects.toThrow(ProvisioningError);
    expect(context.revokeUserSessions).not.toHaveBeenCalled();
  });
});
