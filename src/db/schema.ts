import { sql } from "drizzle-orm";
import { bigint, boolean, check, index, integer, jsonb, pgSchema, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export const ac = pgSchema("ac");
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date());
const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());

export const user = ac.table("user", {
  id: id(), name: text("name").notNull(), email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false), image: text("image"),
  role: text("role").notNull().default("user"), mustChangePassword: boolean("must_change_password").notNull().default(true),
  createdAt: createdAt(), updatedAt: updatedAt(),
}, t => [uniqueIndex("user_email_lower_idx").on(sql`lower(${t.email})`), check("user_role_check", sql`${t.role} in ('admin','user')`)]);
export const session = ac.table("session", {
  id: id(), expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), token: text("token").notNull().unique(),
  createdAt: createdAt(), updatedAt: updatedAt(), ipAddress: text("ip_address"), userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  authMethod: text("auth_method").notNull().default("password"),
}, t => [index("session_user_idx").on(t.userId)]);
export const account = ac.table("account", {
  id: id(), accountId: text("account_id").notNull(), providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"), refreshToken: text("refresh_token"), idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }), refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"), password: text("password"), createdAt: createdAt(), updatedAt: updatedAt(),
}, t => [uniqueIndex("account_provider_idx").on(t.providerId, t.accountId), index("account_user_idx").on(t.userId)]);
export const verification = ac.table("verification", {
  id: id(), identifier: text("identifier").notNull(), value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), createdAt: createdAt(), updatedAt: updatedAt(),
}, t => [index("verification_identifier_idx").on(t.identifier)]);
export const rateLimit = ac.table("rate_limit", {
  id: id(), key: text("key").notNull().unique(), count: integer("count").notNull(), lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});
export const loginSession = ac.table("login_session", {
  sessionId: text("session_id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  method: text("method").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, t => [index("login_session_user_idx").on(t.userId), check("login_session_method_check", sql`${t.method} in ('password','oauth')`)]);
export const roadmap = ac.table("roadmap", {
  id: id(), title: text("title").notNull(), slug: text("slug").notNull().unique(), description: text("description").notNull().default(""),
  authorIntro: text("author_intro").notNull().default(""),
  status: text("status").notNull().default("draft"), position: integer("position").notNull().default(0), createdAt: createdAt(), updatedAt: updatedAt(),
}, t => [check("roadmap_status_check", sql`${t.status} in ('draft','published','archived')`)]);
export const section = ac.table("section", {
  id: id(), roadmapId: text("roadmap_id").notNull().references(() => roadmap.id, { onDelete: "cascade" }),
  title: text("title").notNull(), description: text("description").notNull().default(""),
  experienceNote: text("experience_note").notNull().default(""),
  whatIBuilt: text("what_i_built").notNull().default(""),
  estimatedTime: text("estimated_time").notNull().default(""),
  position: integer("position").notNull().default(0),
}, t => [index("section_roadmap_idx").on(t.roadmapId)]);
export const resource = ac.table("resource", {
  id: id(), title: text("title").notNull(), url: text("url").notNull(), description: text("description").notNull().default(""),
  personalNote: text("personal_note").notNull().default(""),
  source: text("source").notNull().default(""), format: text("format").notNull().default("article"), level: text("level").notNull().default("beginner"),
  externalAccess: text("external_access").notNull().default("free"), durationMinutes: integer("duration_minutes"),
  lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }), tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  status: text("status").notNull().default("draft"), createdAt: createdAt(), updatedAt: updatedAt(),
}, t => [
  check("resource_status_check", sql`${t.status} in ('draft','published','archived')`),
  check("resource_format_check", sql`${t.format} in ('video','article','documentation','course','website')`),
  check("resource_level_check", sql`${t.level} in ('beginner','intermediate','advanced')`),
  check("resource_access_check", sql`${t.externalAccess} in ('free','paid')`),
  check("resource_duration_check", sql`${t.durationMinutes} is null or ${t.durationMinutes} > 0`),
  index("resource_search_idx").using("gin", sql`to_tsvector('english', ${t.title} || ' ' || ${t.description} || ' ' || ${t.source})`),
]);
export const sectionResource = ac.table("section_resource", {
  sectionId: text("section_id").notNull().references(() => section.id, { onDelete: "cascade" }),
  resourceId: text("resource_id").notNull().references(() => resource.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0), required: boolean("required").notNull().default(true),
  learnedPart: text("learned_part").notNull().default(""),
  whyThisSource: text("why_this_source").notNull().default(""),
}, t => [primaryKey({ columns: [t.sectionId, t.resourceId] }), index("section_resource_resource_idx").on(t.resourceId)]);
export const bookmark = ac.table("bookmark", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), resourceId: text("resource_id").notNull().references(() => resource.id, { onDelete: "cascade" }), createdAt: createdAt(),
}, t => [primaryKey({ columns: [t.userId, t.resourceId] })]);
export const completion = ac.table("completion", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }), resourceId: text("resource_id").notNull().references(() => resource.id, { onDelete: "cascade" }), createdAt: createdAt(),
}, t => [primaryKey({ columns: [t.userId, t.resourceId] })]);
export const membership = ac.table("membership", {
  id: id(), userId: text("user_id").notNull().unique().references(() => user.id, { onDelete: "cascade" }),
  plan: text("plan").notNull(), startsAt: timestamp("starts_at", { withTimezone: true }).notNull(), expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }), updatedAt: updatedAt(),
}, t => [check("membership_plan_check", sql`${t.plan} in ('monthly','annual')`), check("membership_dates_check", sql`${t.expiresAt} > ${t.startsAt}`)]);
export const payment = ac.table("payment", {
  id: id(), userId: text("user_id").notNull().references(() => user.id), plan: text("plan").notNull(), amount: integer("amount").notNull(), currency: text("currency").notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }).notNull(), reference: text("reference"),
  accessStartsAt: timestamp("access_starts_at", { withTimezone: true }).notNull(), accessExpiresAt: timestamp("access_expires_at", { withTimezone: true }).notNull(),
  requestId: text("request_id").notNull().unique(), createdBy: text("created_by").notNull().references(() => user.id), createdAt: createdAt(),
}, t => [check("payment_amount_check", sql`${t.amount} >= 0`), check("payment_plan_check", sql`${t.plan} in ('monthly','annual')`)]);
export const auditEvent = ac.table("audit_event", {
  id: id(), actorId: text("actor_id").notNull().references(() => user.id), targetUserId: text("target_user_id").references(() => user.id),
  action: text("action").notNull(), details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}), createdAt: createdAt(),
});
export const settings = ac.table("settings", {
  id: text("id").primaryKey().default("site"), currency: text("currency").notNull().default("USD"), monthlyPrice: integer("monthly_price"), annualPrice: integer("annual_price"),
  paymentInstructions: text("payment_instructions").notNull().default(""), contactUrl: text("contact_url").notNull().default(""), contactLabel: text("contact_label").notNull().default(""), updatedAt: updatedAt(),
}, t => [check("settings_price_check", sql`(${t.monthlyPrice} is null or ${t.monthlyPrice} >= 0) and (${t.annualPrice} is null or ${t.annualPrice} >= 0)`)]);
