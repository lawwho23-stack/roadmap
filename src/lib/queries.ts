import "server-only";
import { and, asc, count, desc, eq, exists, ilike, inArray, or, sql } from "drizzle-orm";
import { db, isDatabaseConfigured } from "@/db";
import { bookmark, completion, resource, roadmap, section, sectionResource, settings } from "@/db/schema";
import { requireMember } from "./access";
import { calculateProgress } from "./membership";
import type { PublicSettings, ResourceDetailView, ResourceRoadmapUsage, ResourceView, RoadmapView } from "./types";

const defaultSettings: PublicSettings = {
  configured: false,
  currency: "USD",
  monthlyPrice: null,
  annualPrice: null,
  paymentInstructions: "",
  contactUrl: "",
  contactLabel: "",
};

export async function getPublicSettings(): Promise<PublicSettings> {
  if (!isDatabaseConfigured()) return defaultSettings;
  const [value] = await db.select().from(settings).where(eq(settings.id, "site")).limit(1);
  if (!value) return defaultSettings;
  return {
    ...value,
    configured: value.monthlyPrice !== null && value.annualPrice !== null && Boolean(value.paymentInstructions && value.contactUrl),
  };
}

function view(r: typeof resource.$inferSelect, bookmarked: boolean, completed: boolean): ResourceView {
  return {
    ...r,
    format: r.format as ResourceView["format"],
    level: r.level as ResourceView["level"],
    externalAccess: r.externalAccess as ResourceView["externalAccess"],
    bookmarked,
    completed,
  };
}

export async function getRoadmaps(): Promise<RoadmapView[]> {
  const { user } = await requireMember();
  const [maps, links] = await Promise.all([
    db.select().from(roadmap).where(eq(roadmap.status, "published")).orderBy(asc(roadmap.position), asc(roadmap.title)),
    db
      .select({
        roadmapId: section.roadmapId,
        sectionId: section.id,
        resourceId: resource.id,
        source: resource.source,
        required: sectionResource.required,
        completed: completion.resourceId,
      })
      .from(section)
      .leftJoin(sectionResource, eq(sectionResource.sectionId, section.id))
      .leftJoin(resource, and(eq(resource.id, sectionResource.resourceId), eq(resource.status, "published")))
      .leftJoin(completion, and(eq(completion.resourceId, resource.id), eq(completion.userId, user.id))),
  ]);

  return maps.map(map => {
    const entries = links.filter(link => link.roadmapId === map.id);
    const required = entries.filter(e => e.resourceId && e.required).map(e => e.resourceId!);
    const sourceNames = [...new Set(entries.flatMap(e => (e.resourceId && e.source ? [e.source] : [])))].sort();
    return {
      id: map.id,
      slug: map.slug,
      title: map.title,
      description: map.description,
      authorIntro: map.authorIntro,
      sectionCount: new Set(entries.map(e => e.sectionId)).size,
      resourceCount: new Set(entries.flatMap(e => (e.resourceId ? [e.resourceId] : []))).size,
      sourceNames,
      ...calculateProgress(
        required,
        entries.flatMap(e => (e.completed ? [e.completed] : [])),
      ),
    };
  });
}

export async function getRoadmap(slug: string) {
  const { user } = await requireMember();
  const [map] = await db.select().from(roadmap).where(and(eq(roadmap.slug, slug), eq(roadmap.status, "published"))).limit(1);
  if (!map) return null;

  const [sections, rows] = await Promise.all([
    db.select().from(section).where(eq(section.roadmapId, map.id)).orderBy(asc(section.position), asc(section.id)),
    db
      .select({
        sectionId: sectionResource.sectionId,
        required: sectionResource.required,
        learnedPart: sectionResource.learnedPart,
        whyThisSource: sectionResource.whyThisSource,
        resource,
        bookmarked: bookmark.resourceId,
        completed: completion.resourceId,
      })
      .from(sectionResource)
      .innerJoin(section, eq(section.id, sectionResource.sectionId))
      .innerJoin(resource, and(eq(resource.id, sectionResource.resourceId), eq(resource.status, "published")))
      .leftJoin(bookmark, and(eq(bookmark.resourceId, resource.id), eq(bookmark.userId, user.id)))
      .leftJoin(completion, and(eq(completion.resourceId, resource.id), eq(completion.userId, user.id)))
      .where(eq(section.roadmapId, map.id))
      .orderBy(asc(sectionResource.position), asc(resource.title)),
  ]);

  const allRequired = rows.filter(r => r.required).map(r => r.resource.id);
  const allCompleted = rows.flatMap(r => (r.completed ? [r.completed] : []));
  const uniqueSources = [...new Set(rows.map(r => r.resource.source).filter(Boolean))].sort();
  const uniqueResourceCount = new Set(rows.map(r => r.resource.id)).size;

  return {
    ...map,
    ...calculateProgress(allRequired, allCompleted),
    uniqueSources,
    uniqueResourceCount,
    sections: sections.map(s => {
      const entries = rows.filter(row => row.sectionId === s.id);
      return {
        ...s,
        resources: entries.map(row => ({
          ...view(row.resource, Boolean(row.bookmarked), Boolean(row.completed)),
          required: row.required,
          learnedPart: row.learnedPart,
          whyThisSource: row.whyThisSource,
        })),
        ...calculateProgress(
          entries.filter(e => e.required).map(e => e.resource.id),
          entries.flatMap(e => (e.completed ? [e.completed] : [])),
        ),
      };
    }),
  };
}

export type ResourceFilters = {
  q?: string;
  roadmap?: string;
  source?: string;
  format?: string;
  level?: string;
  tag?: string;
  access?: string;
  page?: number;
  bookmarked?: boolean;
};

export async function getResources(filters: ResourceFilters = {}) {
  const { user } = await requireMember();
  const q = filters.q?.trim().slice(0, 200);
  const escaped = q?.replace(/[\\%_]/g, "\\$&");
  const conditions = and(
    eq(resource.status, "published"),
    q
      ? or(
          sql`to_tsvector('english', ${resource.title} || ' ' || ${resource.description} || ' ' || ${resource.source}) @@ plainto_tsquery('english', ${q})`,
          ilike(resource.title, `%${escaped}%`),
          ilike(resource.source, `%${escaped}%`),
          ilike(resource.personalNote, `%${escaped}%`),
          ilike(sql`array_to_string(${resource.tags}, ' ')`, `%${escaped}%`),
        )
      : undefined,
    filters.source ? eq(resource.source, filters.source) : undefined,
    filters.format ? eq(resource.format, filters.format) : undefined,
    filters.level ? eq(resource.level, filters.level) : undefined,
    filters.access ? eq(resource.externalAccess, filters.access) : undefined,
    filters.tag ? sql`${filters.tag} = ANY(${resource.tags})` : undefined,
    filters.roadmap
      ? exists(
          db
            .select({ id: section.id })
            .from(sectionResource)
            .innerJoin(section, eq(section.id, sectionResource.sectionId))
            .innerJoin(roadmap, eq(roadmap.id, section.roadmapId))
            .where(and(eq(sectionResource.resourceId, resource.id), eq(roadmap.slug, filters.roadmap), eq(roadmap.status, "published"))),
        )
      : undefined,
    filters.bookmarked
      ? exists(db.select({ id: bookmark.resourceId }).from(bookmark).where(and(eq(bookmark.resourceId, resource.id), eq(bookmark.userId, user.id))))
      : undefined,
  );

  const [totals, availableMeta, availableMaps] = await Promise.all([
    db.select({ value: count() }).from(resource).where(conditions),
    db.select({ tags: resource.tags, source: resource.source }).from(resource).where(eq(resource.status, "published")),
    db.select({ slug: roadmap.slug, title: roadmap.title }).from(roadmap).where(eq(roadmap.status, "published")).orderBy(asc(roadmap.position), asc(roadmap.title)),
  ]);

  const total = Number(totals[0]?.value ?? 0);
  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const requested = Number.isFinite(filters.page) ? Math.floor(filters.page!) : 1;
  const page = Math.min(totalPages, Math.max(1, requested));

  const rows = await db
    .select({ resource, bookmarked: bookmark.resourceId, completed: completion.resourceId })
    .from(resource)
    .leftJoin(bookmark, and(eq(bookmark.resourceId, resource.id), eq(bookmark.userId, user.id)))
    .leftJoin(completion, and(eq(completion.resourceId, resource.id), eq(completion.userId, user.id)))
    .where(conditions)
    .orderBy(desc(resource.createdAt), asc(resource.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return {
    resources: rows.map(row => view(row.resource, Boolean(row.bookmarked), Boolean(row.completed))),
    total,
    page,
    totalPages,
    tags: [...new Set(availableMeta.flatMap(row => row.tags))].sort(),
    sources: [...new Set(availableMeta.map(row => row.source).filter(Boolean))].sort(),
    roadmaps: availableMaps,
  };
}

export async function getResource(id: string): Promise<ResourceDetailView | null> {
  const { user } = await requireMember();
  const [[row], usageRows] = await Promise.all([
    db
      .select({ resource, bookmarked: bookmark.resourceId, completed: completion.resourceId })
      .from(resource)
      .leftJoin(bookmark, and(eq(bookmark.resourceId, resource.id), eq(bookmark.userId, user.id)))
      .leftJoin(completion, and(eq(completion.resourceId, resource.id), eq(completion.userId, user.id)))
      .where(and(eq(resource.id, id), eq(resource.status, "published")))
      .limit(1),
    db
      .select({
        roadmapId: roadmap.id,
        roadmapSlug: roadmap.slug,
        roadmapTitle: roadmap.title,
        sectionId: section.id,
        sectionTitle: section.title,
        learnedPart: sectionResource.learnedPart,
        whyThisSource: sectionResource.whyThisSource,
        required: sectionResource.required,
      })
      .from(sectionResource)
      .innerJoin(section, eq(section.id, sectionResource.sectionId))
      .innerJoin(roadmap, and(eq(roadmap.id, section.roadmapId), eq(roadmap.status, "published")))
      .where(eq(sectionResource.resourceId, id))
      .orderBy(asc(roadmap.position), asc(section.position), asc(section.id)),
  ]);

  if (!row) return null;

  const roadmapIds = [...new Set(usageRows.map(u => u.roadmapId))];
  const sectionNumberById = new Map<string, number>();
  if (roadmapIds.length > 0) {
    const allSections = await db
      .select({ id: section.id, roadmapId: section.roadmapId })
      .from(section)
      .where(inArray(section.roadmapId, roadmapIds))
      .orderBy(asc(section.position), asc(section.id));
    const counts = new Map<string, number>();
    for (const s of allSections) {
      const next = (counts.get(s.roadmapId) ?? 0) + 1;
      counts.set(s.roadmapId, next);
      sectionNumberById.set(s.id, next);
    }
  }

  const roadmapUsages: ResourceRoadmapUsage[] = usageRows.map(u => ({
    ...u,
    sectionNumber: sectionNumberById.get(u.sectionId) ?? 1,
  }));

  return {
    ...view(row.resource, Boolean(row.bookmarked), Boolean(row.completed)),
    roadmapUsages,
  };
}

export async function getDashboard() {
  const { user } = await requireMember();
  const [maps, recent, bookmarks, completed] = await Promise.all([
    getRoadmaps(),
    getResources(),
    db
      .select({ value: count() })
      .from(bookmark)
      .innerJoin(resource, eq(resource.id, bookmark.resourceId))
      .where(and(eq(bookmark.userId, user.id), eq(resource.status, "published"))),
    db
      .select({ value: count() })
      .from(completion)
      .innerJoin(resource, eq(resource.id, completion.resourceId))
      .where(and(eq(completion.userId, user.id), eq(resource.status, "published"))),
  ]);
  return {
    roadmaps: maps,
    recentResources: recent.resources.slice(0, 4),
    bookmarkCount: Number(bookmarks[0]?.value ?? 0),
    completedCount: Number(completed[0]?.value ?? 0),
  };
}
