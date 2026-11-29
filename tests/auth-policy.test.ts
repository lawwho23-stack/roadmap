import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as schema from "../src/db/schema";

type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;
const context = vi.hoisted(() => ({ database: null as TestDatabase | null }));
vi.mock("@/db", () => ({
  db: new Proxy({}, {
    get(_target, key) {
      const value = Reflect.get(context.database!, key);
      return typeof value === "function" ? value.bind(context.database) : value;
    },
  }),
}));

import { validateIncomingIdentity } from "../src/lib/auth-policy";

let client: PGlite;
const database = () => context.database!;
const purchasedEmail = "first-buyer@example.com";
const secondPurchasedEmail = "second-buyer@example.com";
const googleSource = (action: "link-account" | "sign-in" | "create-user" = "link-account", subject = "first-google-subject") => ({
  action,
  method: "oauth",
  oauth: { providerId: "google", profile: { sub: subject } },
});
const identity = (email: unknown = purchasedEmail, emailVerified: unknown = true) => ({ email, emailVerified });
const expectDenied = (result: unknown) => expect(result).toMatchObject({ error: "account_not_available" });

beforeAll(async () => {
  client = new PGlite();
  const migrations = readdirSync(join(process.cwd(), "drizzle")).filter(file => file.endsWith(".sql")).sort();
  if (!migrations.length) throw new Error("Generate database migrations before running integration tests.");
  for (const file of migrations) await client.exec(readFileSync(join(process.cwd(), "drizzle", file), "utf8"));
  context.database = drizzle(client, { schema });
});

beforeEach(async () => {
  await client.exec('TRUNCATE ac.account, ac."user" CASCADE');
  await database().insert(schema.user).values([
    { id: "first-buyer", name: "First buyer", email: purchasedEmail, emailVerified: false, mustChangePassword: true },
    { id: "second-buyer", name: "Second buyer", email: secondPurchasedEmail, emailVerified: false, mustChangePassword: true },
  ]);
  await database().insert(schema.account).values([
    { id: "first-credential", userId: "first-buyer", accountId: "first-buyer", providerId: "credential", password: "existing-password-hash" },
    { id: "second-credential", userId: "second-buyer", accountId: "second-buyer", providerId: "credential", password: "other-password-hash" },
  ]);
});

afterAll(async () => { await client?.close(); });

describe("purchase-email Google identity policy", () => {
  it("allows Google-first linking for the verified purchased email without replacing its password account", async () => {
    const result = await validateIncomingIdentity(identity(), googleSource("link-account"));
    expect(result).toBeUndefined();
    const accounts = await database().select().from(schema.account);
    expect(accounts).toHaveLength(2);
    expect(accounts.find(account => account.id === "first-credential")).toMatchObject({ userId: "first-buyer", providerId: "credential", password: "existing-password-hash" });
    expect(await database().select().from(schema.user)).toHaveLength(2);
  });

  it("allows a returning Google subject linked to the same provisioned account", async () => {
    await database().insert(schema.account).values({ id: "first-google", userId: "first-buyer", accountId: "first-google-subject", providerId: "google" });
    expect(await validateIncomingIdentity(identity(), googleSource("sign-in"))).toBeUndefined();
  });

  it("matches purchased email without case or surrounding-whitespace differences", async () => {
    expect(await validateIncomingIdentity(identity("  FIRST-BUYER@EXAMPLE.COM  "), googleSource())).toBeUndefined();
  });

  it.each(["link-account", "sign-in"] as const)("rejects an unknown email during %s", async action => {
    expectDenied(await validateIncomingIdentity(identity("not-purchased@example.com"), googleSource(action)));
    expect(await database().select().from(schema.user)).toHaveLength(2);
  });

  it.each([false, undefined, null, "true", 1])("rejects a Google profile whose verified flag is %s", async emailVerified => {
    expectDenied(await validateIncomingIdentity({ email: purchasedEmail, emailVerified }, googleSource()));
  });

  it.each([undefined, null, 42, {}, ""])("rejects an absent or invalid incoming email (%s)", async email => {
    expectDenied(await validateIncomingIdentity({ email, emailVerified: true }, googleSource()));
  });

  it.each(["github", "microsoft", "custom-google"])("does not trust another OAuth provider named %s", async providerId => {
    expectDenied(await validateIncomingIdentity(identity(), { ...googleSource(), oauth: { providerId, profile: { sub: "first-google-subject" } } }));
  });

  it("rejects non-OAuth identities and a missing provider even for a purchased email", async () => {
    expectDenied(await validateIncomingIdentity(identity(), { action: "sign-in", method: "email-password" }));
    expectDenied(await validateIncomingIdentity(identity(), { action: "link-account", method: "oauth" }));
  });

  it("rejects user creation even when the incoming Google email is already provisioned", async () => {
    expectDenied(await validateIncomingIdentity(identity(), googleSource("create-user")));
    expect(await database().select().from(schema.user)).toHaveLength(2);
  });

  it.each(["link-account", "sign-in"] as const)("prevents a linked Google subject from moving to another purchased email during %s", async action => {
    await database().insert(schema.account).values({ id: "first-google", userId: "first-buyer", accountId: "first-google-subject", providerId: "google" });
    expectDenied(await validateIncomingIdentity(identity(secondPurchasedEmail), googleSource(action)));
    const linked = (await database().select().from(schema.account)).find(account => account.id === "first-google");
    expect(linked).toMatchObject({ userId: "first-buyer", accountId: "first-google-subject" });
  });

  it("allows the second buyer to link their own distinct Google subject", async () => {
    await database().insert(schema.account).values({ id: "first-google", userId: "first-buyer", accountId: "first-google-subject", providerId: "google" });
    expect(await validateIncomingIdentity(identity(secondPurchasedEmail), googleSource("link-account", "second-google-subject"))).toBeUndefined();
  });

  it("allows an expired member to authenticate so their account and renewal page remain reachable", async () => {
    await database().insert(schema.membership).values({ id: "expired-membership", userId: "first-buyer", plan: "monthly", startsAt: new Date("2020-01-01T00:00:00Z"), expiresAt: new Date("2020-02-01T00:00:00Z") });
    expect(await validateIncomingIdentity(identity(), googleSource("sign-in"))).toBeUndefined();
  });
});
