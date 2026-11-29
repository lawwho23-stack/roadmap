import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import * as schema from "../src/db/schema";

type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;
const context = vi.hoisted(() => ({ database: null as TestDatabase | null, authorized: true }));
vi.mock("@/db", () => ({ db: new Proxy({}, { get(_target, key) { const value = Reflect.get(context.database!, key); return typeof value === "function" ? value.bind(context.database) : value; } }) }));
vi.mock("@/lib/access", () => ({ requireAdmin: async () => { if (!context.authorized) throw new Error("Forbidden"); return { user: { id: "admin-test", role: "admin" }, session: { id: "session-test" } }; } }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/provisioning", () => ({ provisionAccount: vi.fn(), resetMemberPassword: vi.fn() }));

import { recordPayment, saveSettings, updateMembership, revokeMembership } from "../src/lib/admin-actions";

let client: PGlite;
function form(values: Record<string, string>) { const data = new FormData(); for (const [key, value] of Object.entries(values)) data.set(key, value); return data; }
function paidForm(overrides: Record<string, string> = {}) { return form({ userId: "member-test", plan: "monthly", amount: "12.50", currency: "USD", paidAt: "2026-01-31", reference: "external-payment", requestId: crypto.randomUUID(), ...overrides }); }
const database = () => context.database!;

beforeAll(async () => {
  client = new PGlite();
  const migrations = readdirSync(join(process.cwd(), "drizzle")).filter(f => f.endsWith(".sql")).sort();
  if (!migrations.length) throw new Error("Generate database migrations before running integration tests.");
  for (const file of migrations) await client.exec(readFileSync(join(process.cwd(), "drizzle", file), "utf8"));
  context.database = drizzle(client, { schema });
  await database().insert(schema.user).values([
    { id: "admin-test", name: "Admin", email: "admin-test@example.com", role: "admin", mustChangePassword: false },
    { id: "member-test", name: "Member", email: "member-test@example.com" },
  ]);
});
beforeEach(async () => {
  context.authorized = true;
  await client.exec("TRUNCATE ac.audit_event, ac.payment, ac.membership, ac.settings");
});
afterAll(async () => { await client?.close(); });

describe("manual membership administration", () => {
  it("rejects non-admin callers before performing mutations", async () => {
    context.authorized = false;
    await expect(recordPayment({}, paidForm())).rejects.toThrow("Forbidden");
    expect(await database().select().from(schema.payment)).toHaveLength(0);
  });

  it("records a payment once and clamps calendar month ends", async () => {
    const input = paidForm();
    expect((await recordPayment({}, input)).success).toBeTruthy();
    expect((await recordPayment({}, input)).success).toBeTruthy();
    const payments = await database().select().from(schema.payment);
    const [membership] = await database().select().from(schema.membership);
    expect(payments).toHaveLength(1);
    expect(payments[0].amount).toBe(1250);
    expect(membership.expiresAt.toISOString()).toBe("2026-02-28T00:00:00.000Z");
  });

  it("extends active access from its existing expiry", async () => {
    await recordPayment({}, paidForm());
    await recordPayment({}, paidForm({ paidAt: "2026-02-01", amount: "20.00" }));
    const [membership] = await database().select().from(schema.membership);
    expect(membership.startsAt.toISOString()).toBe("2026-01-31T00:00:00.000Z");
    expect(membership.expiresAt.toISOString()).toBe("2026-03-28T00:00:00.000Z");
    expect(await database().select().from(schema.payment)).toHaveLength(2);
  });

  it("starts expired access again from the payment date", async () => {
    await database().insert(schema.membership).values({ id: "old-membership", userId: "member-test", plan: "monthly", startsAt: new Date("2025-12-01Z"), expiresAt: new Date("2026-01-01Z") });
    await recordPayment({}, paidForm({ paidAt: "2026-02-15" }));
    const [membership] = await database().select().from(schema.membership);
    expect(membership.startsAt.toISOString()).toBe("2026-02-15T00:00:00.000Z");
    expect(membership.expiresAt.toISOString()).toBe("2026-03-15T00:00:00.000Z");
  });

  it("preserves payment snapshots after public plan prices change", async () => {
    await recordPayment({}, paidForm());
    const result = await saveSettings({}, form({ currency: "MMK", monthlyPrice: "25000", annualPrice: "250000", paymentInstructions: "Pay through the configured channel.", contactLabel: "Confirm payment", contactUrl: "https://example.com/contact" }));
    expect(result.success).toBeTruthy();
    const [payment] = await database().select().from(schema.payment);
    const [settings] = await database().select().from(schema.settings);
    expect(payment.amount).toBe(1250);
    expect(payment.currency).toBe("USD");
    expect(settings.monthlyPrice).toBe(2500000);
    expect(settings.currency).toBe("MMK");
  });

  it("audits custom access changes and revokes access without changing payments", async () => {
    await recordPayment({}, paidForm());
    const changed = await updateMembership({}, form({ userId: "member-test", plan: "annual", startsAt: "2026-01-31T00:00", expiresAt: "2026-06-15T12:00", reason: "Agreed custom access period" }));
    expect(changed.success).toBeTruthy();
    const revoked = await revokeMembership({}, form({ userId: "member-test", confirm: "on", reason: "Confirmed cancellation" }));
    expect(revoked.success).toBeTruthy();
    const [membership] = await database().select().from(schema.membership);
    const [payment] = await database().select().from(schema.payment);
    expect(membership.plan).toBe("annual");
    expect(membership.revokedAt).toBeInstanceOf(Date);
    expect(payment.accessExpiresAt.toISOString()).toBe("2026-02-28T00:00:00.000Z");
    const events = await database().select().from(schema.auditEvent).where(eq(schema.auditEvent.targetUserId, "member-test"));
    expect(events.map(e => e.action)).toEqual(expect.arrayContaining(["membership.payment-recorded", "membership.adjusted", "membership.revoked"]));
  });

  it("rejects invalid amounts and unsafe public contact links", async () => {
    expect((await recordPayment({}, paidForm({ amount: "-1" }))).error).toBeTruthy();
    expect(await database().select().from(schema.payment)).toHaveLength(0);
    const result = await saveSettings({}, form({ currency: "USD", monthlyPrice: "10", annualPrice: "100", paymentInstructions: "Pay outside AC.", contactLabel: "Contact", contactUrl: "javascript:alert(1)" }));
    expect(result.error).toBeTruthy();
    expect(await database().select().from(schema.settings)).toHaveLength(0);
  });
});
