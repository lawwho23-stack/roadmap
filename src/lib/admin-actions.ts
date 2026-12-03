"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { user, roadmap, section, resource, sectionResource, membership, payment, auditEvent, settings } from "@/db/schema";
import { requireAdmin } from "@/lib/access";
import { provisionAccount, resetMemberPassword, ProvisioningError } from "@/lib/provisioning";
import { addMembershipPeriod, renewalBase } from "@/lib/membership";
import type { ActionResult } from "@/lib/types";

type AdminResult = ActionResult & { password?: string };
const idSchema = z.string().min(1).max(100);
const statusSchema = z.enum(["draft", "published", "archived"]);
const planSchema = z.enum(["monthly", "annual"]);
const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
class InputError extends Error {}
function check(condition: unknown, message: string): asserts condition { if (!condition) throw new InputError(message); }
function money(value: string, optional = false) {
  if (!value && optional) return null;
  check(/^\d{1,9}(\.\d{1,2})?$/.test(value), "Enter a valid amount with up to two decimal places.");
  const [whole, fraction = ""] = value.split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  check(amount <= 2147483647, "The amount is too large.");
  return amount;
}
function date(value: string, label: string) {
  check(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{3})?)?Z?)?$/.test(value), `Enter a valid ${label}.`);
  const result = new Date(value.includes("T") ? (value.endsWith("Z") ? value : `${value}Z`) : `${value}T00:00:00Z`);
  check(Number.isFinite(result.getTime()), `Enter a valid ${label}.`);
  return result;
}
function safeUrl(value: string, optional = false) {
  if (optional && !value) return "";
  const parsed = z.url().max(2000).parse(value);
  check(["https:", "http:"].includes(new URL(parsed).protocol), "Use an http or https URL.");
  return parsed;
}
function refresh() { revalidatePath("/admin", "layout"); revalidatePath("/(member)", "layout"); revalidatePath("/membership"); }
async function perform(work: () => Promise<AdminResult>): Promise<AdminResult> {
  try { const result = await work(); refresh(); return result; }
  catch (error) {
    if (error instanceof z.ZodError) return { error: error.issues[0]?.message ?? "Check the form fields." };
    if (error instanceof InputError) return { error: error.message };
    if (error instanceof ProvisioningError) return { error: error.message };
    if (error instanceof Error && /Account already exists/.test(error.message)) return { error: "This account already exists. Open the member to record a payment or reset their password." };
    if (error && typeof error === "object" && "code" in error && error.code === "23505") return { error: "This entry already exists. Use a different slug or open the existing record." };
    return { error: "The changes could not be saved. Check the details and try again." };
  }
}
async function audit(actorId: string, action: string, details: Record<string, unknown>, targetUserId?: string) {
  await db.insert(auditEvent).values({ id: randomUUID(), actorId, action, details, targetUserId: targetUserId ?? null });
}

export async function saveRoadmap(_state: AdminResult, form: FormData): Promise<AdminResult> {
  const { user: actor } = await requireAdmin();
  return perform(async () => {
    const id = text(form, "id");
    const values = z
      .object({
        title: z.string().min(2).max(160),
        slug: z.string().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens for the slug."),
        description: z.string().max(5000),
        authorIntro: z.string().max(5000),
        status: statusSchema,
      })
      .parse({
        title: text(form, "title"),
        slug: text(form, "slug"),
        description: text(form, "description"),
        authorIntro: text(form, "authorIntro"),
        status: text(form, "status"),
      });
    if (id) { const rows = await db.update(roadmap).set({ ...values, updatedAt: new Date() }).where(eq(roadmap.id, idSchema.parse(id))).returning({ id: roadmap.id }); check(rows.length, "Roadmap not found."); }
    else { const [max] = await db.select({ position: sql<number>`coalesce(max(${roadmap.position}), -10)::int` }).from(roadmap); await db.insert(roadmap).values({ id: randomUUID(), ...values, position: max.position + 10 }); }
    await audit(actor.id, id ? "roadmap.updated" : "roadmap.created", { title: values.title, slug: values.slug });
    return { success: id ? "Roadmap updated." : "Roadmap created. Open it below to add sections." };
  });
}

export async function saveSection(_state: AdminResult, form: FormData): Promise<AdminResult> {
  const { user: actor } = await requireAdmin();
  return perform(async () => {
    const id = text(form, "id"), roadmapId = idSchema.parse(text(form, "roadmapId"));
    const values = z
      .object({
        title: z.string().min(2).max(160),
        description: z.string().max(5000),
        experienceNote: z.string().max(8000),
        whatIBuilt: z.string().max(2000),
        estimatedTime: z.string().max(80),
      })
      .parse({
        title: text(form, "title"),
        description: text(form, "description"),
        experienceNote: text(form, "experienceNote"),
        whatIBuilt: text(form, "whatIBuilt"),
        estimatedTime: text(form, "estimatedTime"),
      });
    const [parent] = await db.select({ id: roadmap.id }).from(roadmap).where(eq(roadmap.id, roadmapId)); check(parent, "Roadmap not found.");
    if (id) { const rows = await db.update(section).set(values).where(and(eq(section.id, idSchema.parse(id)), eq(section.roadmapId, roadmapId))).returning({ id: section.id }); check(rows.length, "Section not found."); }
    else { const [max] = await db.select({ position: sql<number>`coalesce(max(${section.position}), -10)::int` }).from(section).where(eq(section.roadmapId, roadmapId)); await db.insert(section).values({ id: randomUUID(), roadmapId, ...values, position: max.position + 10 }); }
    await audit(actor.id, id ? "section.updated" : "section.created", { roadmapId, title: values.title });
    return { success: "Section saved." };
  });
}

export async function saveResource(_state: AdminResult, form: FormData): Promise<AdminResult> {
  const { user: actor } = await requireAdmin();
  return perform(async () => {
    const id = text(form, "id");
    const duration = text(form, "durationMinutes");
    const checked = text(form, "lastCheckedAt");
    const values = z
      .object({
        title: z.string().min(2).max(240),
        description: z.string().max(10000),
        personalNote: z.string().max(8000),
        source: z.string().min(1).max(160),
        format: z.enum(["video", "article", "documentation", "course", "website"]),
        level: z.enum(["beginner", "intermediate", "advanced"]),
        externalAccess: z.enum(["free", "paid"]),
        status: statusSchema,
        durationMinutes: z.number().int().min(1).max(100000).nullable(),
        tags: z.array(z.string().min(1).max(60)).max(20),
      })
      .parse({
        title: text(form, "title"),
        description: text(form, "description"),
        personalNote: text(form, "personalNote"),
        source: text(form, "source"),
        format: text(form, "format"),
        level: text(form, "level"),
        externalAccess: text(form, "externalAccess"),
        status: text(form, "status"),
        durationMinutes: duration ? Number(duration) : null,
        tags: [...new Set(text(form, "tags").split(",").map(t => t.trim().toLowerCase()).filter(Boolean))],
      });
    const record = { ...values, url: safeUrl(text(form, "url")), lastCheckedAt: checked ? date(checked, "last checked date") : null, updatedAt: new Date() };
    if (id) { const rows = await db.update(resource).set(record).where(eq(resource.id, idSchema.parse(id))).returning({ id: resource.id }); check(rows.length, "Resource not found."); }
    else await db.insert(resource).values({ id: randomUUID(), ...record });
    await audit(actor.id, id ? "resource.updated" : "resource.created", { title: values.title, status: values.status });
    return { success: id ? "Resource updated." : "Resource created. Attach it to a roadmap section when ready." };
  });
}

export async function attachResource(_state: AdminResult, form: FormData): Promise<AdminResult> {
  const { user: actor } = await requireAdmin();
  return perform(async () => {
    const sectionId = idSchema.parse(text(form, "sectionId")), resourceId = idSchema.parse(text(form, "resourceId"));
    const required = form.get("required") === "on";
    const hasMappingFields = form.has("learnedPart") || form.has("whyThisSource");
    const mapping = z
      .object({
        learnedPart: z.string().max(400),
        whyThisSource: z.string().max(4000),
      })
      .parse({
        learnedPart: text(form, "learnedPart"),
        whyThisSource: text(form, "whyThisSource"),
      });
    const [max] = await db.select({ position: sql<number>`coalesce(max(${sectionResource.position}), -10)::int` }).from(sectionResource).where(eq(sectionResource.sectionId, sectionId));
    await db
      .insert(sectionResource)
      .values({ sectionId, resourceId, required, learnedPart: mapping.learnedPart, whyThisSource: mapping.whyThisSource, position: max.position + 10 })
      .onConflictDoUpdate({
        target: [sectionResource.sectionId, sectionResource.resourceId],
        set: hasMappingFields ? { required, learnedPart: mapping.learnedPart, whyThisSource: mapping.whyThisSource } : { required },
      });
    await audit(actor.id, "section.resource-attached", { sectionId, resourceId, required, learnedPart: mapping.learnedPart });
    return { success: "Resource assignment saved." };
  });
}

export async function unlinkResource(_state: AdminResult, form: FormData): Promise<AdminResult> {
  const { user: actor } = await requireAdmin();
  return perform(async () => {
    const sectionId = idSchema.parse(text(form, "sectionId")), resourceId = idSchema.parse(text(form, "resourceId"));
    await db.delete(sectionResource).where(and(eq(sectionResource.sectionId, sectionId), eq(sectionResource.resourceId, resourceId)));
    await audit(actor.id, "section.resource-unlinked", { sectionId, resourceId });
    return { success: "Resource removed from this section. It remains in the library." };
  });
}

export async function moveItem(_state: AdminResult, form: FormData): Promise<AdminResult> {
  await requireAdmin();
  return perform(async () => {
    const kind = z.enum(["roadmap", "section", "resource"]).parse(text(form, "kind"));
    const id = idSchema.parse(text(form, "id"));
    const parentId = text(form, "parentId");
    const direction = z.enum(["up", "down"]).parse(text(form, "direction"));
    await db.transaction(async tx => {
      let rows: { id: string; position: number }[];
      if (kind === "roadmap") rows = await tx.select({ id: roadmap.id, position: roadmap.position }).from(roadmap).orderBy(asc(roadmap.position), asc(roadmap.id));
      else if (kind === "section") rows = await tx.select({ id: section.id, position: section.position }).from(section).where(eq(section.roadmapId, idSchema.parse(parentId))).orderBy(asc(section.position), asc(section.id));
      else rows = await tx.select({ id: sectionResource.resourceId, position: sectionResource.position }).from(sectionResource).where(eq(sectionResource.sectionId, idSchema.parse(parentId))).orderBy(asc(sectionResource.position), asc(sectionResource.resourceId));
      const index = rows.findIndex(r => r.id === id), target = index + (direction === "up" ? -1 : 1);
      check(index >= 0, "Item not found.");
      if (target < 0 || target >= rows.length) return;
      [rows[index], rows[target]] = [rows[target], rows[index]];
      for (const [i, row] of rows.entries()) {
        if (kind === "roadmap") await tx.update(roadmap).set({ position: i * 10 }).where(eq(roadmap.id, row.id));
        else if (kind === "section") await tx.update(section).set({ position: i * 10 }).where(eq(section.id, row.id));
        else await tx.update(sectionResource).set({ position: i * 10 }).where(and(eq(sectionResource.sectionId, parentId), eq(sectionResource.resourceId, row.id)));
      }
    });
    return { success: "Order updated." };
  });
}

export async function saveSettings(_state: AdminResult, form: FormData): Promise<AdminResult> {
  const { user: actor } = await requireAdmin();
  return perform(async () => {
    const values = z.object({ currency: z.string().regex(/^[A-Z]{3}$/, "Use a three-letter currency code such as USD or MMK."), paymentInstructions: z.string().max(10000), contactLabel: z.string().max(100) }).parse({ currency: text(form, "currency").toUpperCase(), paymentInstructions: text(form, "paymentInstructions"), contactLabel: text(form, "contactLabel") });
    const record = { ...values, monthlyPrice: money(text(form, "monthlyPrice"), true), annualPrice: money(text(form, "annualPrice"), true), contactUrl: safeUrl(text(form, "contactUrl"), true), updatedAt: new Date() };
    await db.insert(settings).values({ id: "site", ...record }).onConflictDoUpdate({ target: settings.id, set: record });
    await audit(actor.id, "settings.updated", { currency: values.currency, monthlyPrice: record.monthlyPrice, annualPrice: record.annualPrice });
    return { success: "Membership settings saved. Previous payment records are unchanged." };
  });
}

function paymentFields(form: FormData) {
  const plan = planSchema.parse(text(form, "plan"));
  const amount = money(text(form, "amount"))!;
  const currency = z.string().regex(/^[A-Z]{3}$/, "Enter a three-letter currency code.").parse(text(form, "currency").toUpperCase());
  const paidAt = date(text(form, "paidAt"), "payment date");
  const reference = z.string().max(240).parse(text(form, "reference")) || null;
  const expiresAt = text(form, "expiresAt") ? date(text(form, "expiresAt"), "expiry date") : null;
  const requestId = z.uuid().parse(text(form, "requestId"));
  return { plan, amount, currency, paidAt, reference, expiresAt, requestId };
}

async function applyPayment(actorId: string, userId: string, input: ReturnType<typeof paymentFields>) {
  return db.transaction(async tx => {
    // Serialize renewals for this member so independent confirmations cannot lose an extension.
    const locked = await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("update");
    check(locked.length, "Member not found.");
    const [already] = await tx.select({ userId: payment.userId }).from(payment).where(eq(payment.requestId, input.requestId));
    if (already) { check(already.userId === userId, "This confirmation was already used for another member."); return; }
    const [current] = await tx.select().from(membership).where(eq(membership.userId, userId));
    const base = renewalBase(current && !current.revokedAt ? current.expiresAt : null, input.paidAt);
    const expiry = input.expiresAt ?? addMembershipPeriod(base, input.plan);
    check(expiry > base, "The expiry must be later than the renewal start. Use access adjustment to shorten an existing membership.");
    const startsAt = current && !current.revokedAt && current.expiresAt > input.paidAt ? current.startsAt : input.paidAt;
    await tx.insert(payment).values({ id: randomUUID(), userId, plan: input.plan, amount: input.amount, currency: input.currency, paidAt: input.paidAt, reference: input.reference, accessStartsAt: base, accessExpiresAt: expiry, requestId: input.requestId, createdBy: actorId });
    await tx.insert(membership).values({ id: randomUUID(), userId, plan: input.plan, startsAt, expiresAt: expiry, revokedAt: null, updatedAt: new Date() }).onConflictDoUpdate({ target: membership.userId, set: { plan: input.plan, startsAt, expiresAt: expiry, revokedAt: null, updatedAt: new Date() } });
    await tx.insert(auditEvent).values({ id: randomUUID(), actorId, targetUserId: userId, action: "membership.payment-recorded", details: { plan: input.plan, amount: input.amount, currency: input.currency, previousExpiry: current?.expiresAt.toISOString() ?? null, expiresAt: expiry.toISOString(), requestId: input.requestId } });
  });
}

export async function provisionMember(_state: AdminResult, form: FormData): Promise<AdminResult> {
  const { user: actor } = await requireAdmin();
  return perform(async () => {
    const email = z.email().max(254).parse(text(form, "email").toLowerCase());
    const name = z.string().min(1).max(120).parse(text(form, "name"));
    const input = paymentFields(form);
    const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
    if (existing) {
      const [already] = await db.select().from(payment).where(and(eq(payment.userId, existing.id), eq(payment.requestId, input.requestId)));
      if (already) return { success: "This account and payment were already created. Open the member if you need a password reset." };
      throw new InputError("This account already exists. Open the member to record a payment or reset their password.");
    }
    const result = await provisionAccount(email, name);
    try { await applyPayment(actor.id, result.userId, input); }
    catch { throw new InputError("The account was created, but membership could not be activated. Open the member to record the payment and reset their temporary password."); }
    return { success: `Account created for ${email}. Share the temporary password privately. Google sign-in uses this same account.`, password: result.password };
  });
}

export async function recordPayment(_state: AdminResult, form: FormData): Promise<AdminResult> {
  const { user: actor } = await requireAdmin();
  return perform(async () => { await applyPayment(actor.id, idSchema.parse(text(form, "userId")), paymentFields(form)); return { success: "Payment recorded and membership updated." }; });
}

export async function updateMembership(_state: AdminResult, form: FormData): Promise<AdminResult> {
  const { user: actor } = await requireAdmin();
  return perform(async () => {
    const userId = idSchema.parse(text(form, "userId")), plan = planSchema.parse(text(form, "plan"));
    const startsAt = date(text(form, "startsAt"), "start date"), expiresAt = date(text(form, "expiresAt"), "expiry date");
    check(expiresAt > startsAt, "Expiry must be after the start date.");
    const reason = z.string().min(3, "Explain this manual adjustment.").max(1000).parse(text(form, "reason"));
    await db.transaction(async tx => {
      await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("update");
      const [previous] = await tx.select().from(membership).where(eq(membership.userId, userId));
      await tx.insert(membership).values({ id: randomUUID(), userId, plan, startsAt, expiresAt, revokedAt: null, updatedAt: new Date() }).onConflictDoUpdate({ target: membership.userId, set: { plan, startsAt, expiresAt, revokedAt: null, updatedAt: new Date() } });
      await tx.insert(auditEvent).values({ id: randomUUID(), actorId: actor.id, targetUserId: userId, action: "membership.adjusted", details: { previous: previous ? { plan: previous.plan, startsAt: previous.startsAt.toISOString(), expiresAt: previous.expiresAt.toISOString(), revokedAt: previous.revokedAt?.toISOString() ?? null } : null, plan, startsAt: startsAt.toISOString(), expiresAt: expiresAt.toISOString(), reason } });
    });
    return { success: "Access updated. Historical payment records are unchanged." };
  });
}

export async function revokeMembership(_state: AdminResult, form: FormData): Promise<AdminResult> {
  const { user: actor } = await requireAdmin();
  return perform(async () => {
    check(form.get("confirm") === "on", "Confirm that access should be revoked.");
    const userId = idSchema.parse(text(form, "userId"));
    const reason = z.string().min(3, "Provide a reason for revocation.").max(1000).parse(text(form, "reason"));
    await db.transaction(async tx => {
      const rows = await tx.update(membership).set({ revokedAt: new Date(), updatedAt: new Date() }).where(eq(membership.userId, userId)).returning({ id: membership.id });
      check(rows.length, "This member has no membership to revoke.");
      await tx.insert(auditEvent).values({ id: randomUUID(), actorId: actor.id, targetUserId: userId, action: "membership.revoked", details: { reason } });
    });
    return { success: "Membership revoked. Both sign-in methods now have no content access." };
  });
}

export async function resetPassword(_state: AdminResult, form: FormData): Promise<AdminResult> {
  const { user: actor } = await requireAdmin();
  return perform(async () => {
    check(form.get("confirm") === "on", "Confirm that the password should be reset and sessions ended.");
    const userId = idSchema.parse(text(form, "userId"));
    check(userId !== actor.id, "Use your account settings to change your own password.");
    const password = await resetMemberPassword(userId);
    await audit(actor.id, "account.password-reset", {}, userId);
    return { success: "Temporary password generated and existing sessions ended. Google sign-in remains available.", password };
  });
}
