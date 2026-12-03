import "server-only";
import { desc, eq, asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { user, roadmap, section, resource, sectionResource, membership, payment, auditEvent, settings } from "@/db/schema";
import { requireAdmin } from "@/lib/access";

export async function getAdminOverview() {
  await requireAdmin();
  const [users, roadmaps, resources, memberships, events] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(user),
    db.select({ count: sql<number>`count(*)::int` }).from(roadmap),
    db.select({ count: sql<number>`count(*)::int` }).from(resource),
    db.select().from(membership),
    db.select({ id: auditEvent.id, action: auditEvent.action, createdAt: auditEvent.createdAt, actorEmail: user.email }).from(auditEvent).leftJoin(user, eq(auditEvent.actorId, user.id)).orderBy(desc(auditEvent.createdAt)).limit(10),
  ]);
  const now = new Date();
  return { users: users[0].count, roadmaps: roadmaps[0].count, resources: resources[0].count, activeMemberships: memberships.filter(m => !m.revokedAt && m.startsAt <= now && m.expiresAt > now).length, events };
}

export async function getAdminRoadmaps() {
  await requireAdmin();
  return db.select().from(roadmap).orderBy(asc(roadmap.position), asc(roadmap.title));
}

export async function getAdminRoadmap(id: string) {
  await requireAdmin();
  const [item] = await db.select().from(roadmap).where(eq(roadmap.id, id));
  if (!item) return null;
  const [sections, resources, links] = await Promise.all([
    db.select().from(section).where(eq(section.roadmapId, id)).orderBy(asc(section.position), asc(section.id)),
    db.select().from(resource).orderBy(asc(resource.title)),
    db.select({ link: sectionResource, resource }).from(sectionResource).innerJoin(resource, eq(sectionResource.resourceId, resource.id)).innerJoin(section, eq(sectionResource.sectionId, section.id)).where(eq(section.roadmapId, id)).orderBy(asc(sectionResource.position), asc(resource.title)),
  ]);
  return {
    ...item,
    resources,
    sections: sections.map(s => ({
      ...s,
      resources: links
        .filter(l => l.link.sectionId === s.id)
        .map(l => ({
          ...l.resource,
          required: l.link.required,
          position: l.link.position,
          learnedPart: l.link.learnedPart,
          whyThisSource: l.link.whyThisSource,
        })),
    })),
  };
}

export async function getAdminResources(q = "") {
  await requireAdmin();
  const clean = q.trim().slice(0, 160);
  return db.select().from(resource).where(clean ? sql`(${resource.title} ilike ${`%${clean}%`} or ${resource.source} ilike ${`%${clean}%`})` : undefined).orderBy(desc(resource.updatedAt)).limit(250);
}

export async function getAdminResource(id: string) {
  await requireAdmin();
  const [item] = await db.select().from(resource).where(eq(resource.id, id));
  return item ?? null;
}

export async function getAdminMembers(q = "") {
  await requireAdmin();
  const clean = q.trim().slice(0, 160);
  return db.select({ user, membership }).from(user).leftJoin(membership, eq(user.id, membership.userId)).where(clean ? sql`(${user.email} ilike ${`%${clean}%`} or ${user.name} ilike ${`%${clean}%`})` : undefined).orderBy(desc(user.createdAt)).limit(250);
}

export async function getAdminMember(id: string) {
  await requireAdmin();
  const [member] = await db.select({ user, membership }).from(user).leftJoin(membership, eq(user.id, membership.userId)).where(eq(user.id, id));
  if (!member) return null;
  const [payments, events] = await Promise.all([
    db.select().from(payment).where(eq(payment.userId, id)).orderBy(desc(payment.createdAt)),
    db.select().from(auditEvent).where(eq(auditEvent.targetUserId, id)).orderBy(desc(auditEvent.createdAt)).limit(100),
  ]);
  return { ...member, payments, events };
}

export async function getAdminSettings() {
  await requireAdmin();
  const [item] = await db.select().from(settings).where(eq(settings.id, "site"));
  return item ?? { id: "site", currency: "USD", monthlyPrice: null, annualPrice: null, paymentInstructions: "", contactUrl: "", contactLabel: "", updatedAt: new Date() };
}
