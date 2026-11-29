import "server-only";
import { and, asc, count, desc, eq, exists, ilike, or, sql } from "drizzle-orm";
import { db, isDatabaseConfigured } from "@/db";
import { bookmark, completion, resource, roadmap, section, sectionResource, settings } from "@/db/schema";
import { requireMember } from "./access";
import { calculateProgress } from "./membership";
import type { PublicSettings, ResourceView, RoadmapView } from "./types";

const defaultSettings: PublicSettings = { configured: false, currency: "USD", monthlyPrice: null, annualPrice: null, paymentInstructions: "", contactUrl: "", contactLabel: "" };
export async function getPublicSettings(): Promise<PublicSettings> {
  if (!isDatabaseConfigured()) return defaultSettings;
  const [value] = await db.select().from(settings).where(eq(settings.id, "site")).limit(1);
  if (!value) return defaultSettings;
  return { ...value, configured: value.monthlyPrice !== null && value.annualPrice !== null && Boolean(value.paymentInstructions && value.contactUrl) };
}

function view(r: typeof resource.$inferSelect, bookmarked: boolean, completed: boolean): ResourceView {
  return { ...r, format: r.format as ResourceView["format"], level: r.level as ResourceView["level"], externalAccess: r.externalAccess as ResourceView["externalAccess"], bookmarked, completed };
}
export async function getRoadmaps(): Promise<RoadmapView[]> {
  const { user } = await requireMember();
  const [maps, links] = await Promise.all([
    db.select().from(roadmap).where(eq(roadmap.status, "published")).orderBy(asc(roadmap.position), asc(roadmap.title)),
    db.select({ roadmapId: section.roadmapId, sectionId: section.id, resourceId: resource.id, required: sectionResource.required, completed: completion.resourceId })
      .from(section).leftJoin(sectionResource, eq(sectionResource.sectionId, section.id))
      .leftJoin(resource, and(eq(resource.id, sectionResource.resourceId), eq(resource.status, "published")))
      .leftJoin(completion, and(eq(completion.resourceId, resource.id), eq(completion.userId, user.id))),
  ]);
  return maps.map(map => {
    const entries = links.filter(link => link.roadmapId === map.id);
    const required = entries.filter(e => e.resourceId && e.required).map(e => e.resourceId!);
    return { id: map.id, slug: map.slug, title: map.title, description: map.description,
      sectionCount: new Set(entries.map(e => e.sectionId)).size, resourceCount: new Set(entries.flatMap(e => e.resourceId ? [e.resourceId] : [])).size,
      ...calculateProgress(required, entries.flatMap(e => e.completed ? [e.completed] : [])) };
  });
}
export async function getRoadmap(slug: string) {
  const { user } = await requireMember();
  const [map] = await db.select().from(roadmap).where(and(eq(roadmap.slug, slug), eq(roadmap.status, "published"))).limit(1);
  if (!map) return null;
  const sections = await db.select().from(section).where(eq(section.roadmapId, map.id)).orderBy(asc(section.position), asc(section.id));
  const rows = await db.select({ sectionId: sectionResource.sectionId, required: sectionResource.required, resource, bookmarked: bookmark.resourceId, completed: completion.resourceId })
    .from(sectionResource).innerJoin(section, eq(section.id, sectionResource.sectionId))
    .innerJoin(resource, and(eq(resource.id, sectionResource.resourceId), eq(resource.status, "published")))
    .leftJoin(bookmark, and(eq(bookmark.resourceId, resource.id), eq(bookmark.userId, user.id)))
    .leftJoin(completion, and(eq(completion.resourceId, resource.id), eq(completion.userId, user.id)))
    .where(eq(section.roadmapId, map.id)).orderBy(asc(sectionResource.position), asc(resource.title));
  return { ...map, sections: sections.map(s => {
    const entries = rows.filter(row => row.sectionId === s.id);
    return { ...s, resources: entries.map(row => ({ ...view(row.resource, Boolean(row.bookmarked), Boolean(row.completed)), required: row.required })),
      ...calculateProgress(entries.filter(e => e.required).map(e => e.resource.id), entries.flatMap(e => e.completed ? [e.completed] : [])) };
  }) };
}
export type ResourceFilters = { q?: string; roadmap?: string; format?: string; level?: string; tag?: string; access?: string; page?: number; bookmarked?: boolean };
export async function getResources(filters: ResourceFilters = {}) {
  const { user } = await requireMember();
  const q = filters.q?.trim().slice(0, 200);
  const escaped = q?.replace(/[\\%_]/g, "\\$&");
  const conditions = and(
    eq(resource.status, "published"),
    q ? or(sql`to_tsvector('english', ${resource.title} || ' ' || ${resource.description} || ' ' || ${resource.source}) @@ plainto_tsquery('english', ${q})`, ilike(resource.title, `%${escaped}%`), ilike(resource.source, `%${escaped}%`), ilike(sql`array_to_string(${resource.tags}, ' ')`, `%${escaped}%`)) : undefined,
    filters.format ? eq(resource.format, filters.format) : undefined, filters.level ? eq(resource.level, filters.level) : undefined,
    filters.access ? eq(resource.externalAccess, filters.access) : undefined,
    filters.tag ? sql`${filters.tag} = ANY(${resource.tags})` : undefined,
    filters.roadmap ? exists(db.select({ id: section.id }).from(sectionResource).innerJoin(section, eq(section.id, sectionResource.sectionId)).innerJoin(roadmap, eq(roadmap.id, section.roadmapId)).where(and(eq(sectionResource.resourceId, resource.id), eq(roadmap.slug, filters.roadmap), eq(roadmap.status, "published")))) : undefined,
    filters.bookmarked ? exists(db.select({ id: bookmark.resourceId }).from(bookmark).where(and(eq(bookmark.resourceId, resource.id), eq(bookmark.userId, user.id)))) : undefined,
  );
  const [totals, availableTags, availableMaps] = await Promise.all([
    db.select({ value: count() }).from(resource).where(conditions),
    db.select({ tags: resource.tags }).from(resource).where(eq(resource.status, "published")),
    db.select({ slug: roadmap.slug, title: roadmap.title }).from(roadmap).where(eq(roadmap.status, "published")).orderBy(asc(roadmap.position), asc(roadmap.title)),
  ]);
  const total = Number(totals[0]?.value ?? 0), pageSize = 12, totalPages = Math.max(1, Math.ceil(total / pageSize));
  const requested = Number.isFinite(filters.page) ? Math.floor(filters.page!) : 1;
  const page = Math.min(totalPages, Math.max(1, requested));
  const rows = await db.select({ resource, bookmarked: bookmark.resourceId, completed: completion.resourceId }).from(resource)
    .leftJoin(bookmark, and(eq(bookmark.resourceId, resource.id), eq(bookmark.userId, user.id)))
    .leftJoin(completion, and(eq(completion.resourceId, resource.id), eq(completion.userId, user.id)))
    .where(conditions).orderBy(desc(resource.createdAt), asc(resource.id)).limit(pageSize).offset((page - 1) * pageSize);
  return { resources: rows.map(row => view(row.resource, Boolean(row.bookmarked), Boolean(row.completed))), total, page, totalPages,
    tags: [...new Set(availableTags.flatMap(row => row.tags))].sort(), roadmaps: availableMaps };
}
export async function getResource(id: string): Promise<ResourceView | null> {
  const { user } = await requireMember();
  const [row] = await db.select({ resource, bookmarked: bookmark.resourceId, completed: completion.resourceId }).from(resource)
    .leftJoin(bookmark, and(eq(bookmark.resourceId, resource.id), eq(bookmark.userId, user.id)))
    .leftJoin(completion, and(eq(completion.resourceId, resource.id), eq(completion.userId, user.id)))
    .where(and(eq(resource.id, id), eq(resource.status, "published"))).limit(1);
  return row ? view(row.resource, Boolean(row.bookmarked), Boolean(row.completed)) : null;
}
export async function getDashboard() {
  const { user } = await requireMember();
  const [maps, recent, bookmarks, completed] = await Promise.all([
    getRoadmaps(), getResources(),
    db.select({ value: count() }).from(bookmark).innerJoin(resource, eq(resource.id, bookmark.resourceId)).where(and(eq(bookmark.userId, user.id), eq(resource.status, "published"))),
    db.select({ value: count() }).from(completion).innerJoin(resource, eq(resource.id, completion.resourceId)).where(and(eq(completion.userId, user.id), eq(resource.status, "published"))),
  ]);
  return { roadmaps: maps, recentResources: recent.resources.slice(0, 4), bookmarkCount: Number(bookmarks[0]?.value ?? 0), completedCount: Number(completed[0]?.value ?? 0) };
}
