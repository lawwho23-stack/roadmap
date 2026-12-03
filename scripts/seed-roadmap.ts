import { config } from "dotenv";
config({ path: ".env.local", quiet: true });
config({ quiet: true });

import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { and, eq, notInArray } from "drizzle-orm";
import { db } from "../src/db";
import { resource, roadmap, section, sectionResource } from "../src/db/schema";
import { SEED_RESOURCES, SEED_ROADMAP, type SeedResource, type SeedRoadmap } from "../src/db/seed-data";

export async function seedAgenticRoadmap(
  database: typeof db = db,
  roadmapData: SeedRoadmap = SEED_ROADMAP,
  resourcesData: SeedResource[] = SEED_RESOURCES,
  options: { pruneUnlistedResources?: boolean } = {},
) {
  const now = new Date();
  const resourceIdByKey = new Map<string, string>();
  const keptResourceIds: string[] = [];
  let createdResources = 0;
  let updatedResources = 0;

  for (const item of resourcesData) {
    const [existing] = await database.select({ id: resource.id }).from(resource).where(eq(resource.url, item.url)).limit(1);
    const values = {
      title: item.title,
      url: item.url,
      source: item.source,
      format: item.format,
      level: item.level,
      externalAccess: item.externalAccess,
      durationMinutes: item.durationMinutes,
      description: item.description,
      personalNote: item.personalNote,
      tags: item.tags,
      status: "published" as const,
      lastCheckedAt: now,
      updatedAt: now,
    };

    if (existing) {
      await database.update(resource).set(values).where(eq(resource.id, existing.id));
      resourceIdByKey.set(item.key, existing.id);
      keptResourceIds.push(existing.id);
      updatedResources++;
    } else {
      const id = randomUUID();
      await database.insert(resource).values({ id, ...values });
      resourceIdByKey.set(item.key, id);
      keptResourceIds.push(id);
      createdResources++;
    }
  }

  let roadmapId: string;
  const [existingMap] = await database.select({ id: roadmap.id }).from(roadmap).where(eq(roadmap.slug, roadmapData.slug)).limit(1);
  if (existingMap) {
    roadmapId = existingMap.id;
    await database
      .update(roadmap)
      .set({
        title: roadmapData.title,
        description: roadmapData.description,
        authorIntro: roadmapData.authorIntro,
        status: "published",
        updatedAt: now,
      })
      .where(eq(roadmap.id, roadmapId));
  } else {
    roadmapId = randomUUID();
    await database.insert(roadmap).values({
      id: roadmapId,
      slug: roadmapData.slug,
      title: roadmapData.title,
      description: roadmapData.description,
      authorIntro: roadmapData.authorIntro,
      status: "published",
      position: 0,
    });
  }

  const keptSectionIds: string[] = [];
  let mappingsSaved = 0;

  for (const [sectionIndex, part] of roadmapData.sections.entries()) {
    const [existingSection] = await database
      .select({ id: section.id })
      .from(section)
      .where(and(eq(section.roadmapId, roadmapId), eq(section.title, part.title)))
      .limit(1);

    let sectionId: string;
    const sectionValues = {
      title: part.title,
      description: part.description,
      experienceNote: part.experienceNote,
      whatIBuilt: part.whatIBuilt,
      estimatedTime: part.estimatedTime,
      position: sectionIndex * 10,
    };

    if (existingSection) {
      sectionId = existingSection.id;
      await database.update(section).set(sectionValues).where(eq(section.id, sectionId));
    } else {
      sectionId = randomUUID();
      await database.insert(section).values({ id: sectionId, roadmapId, ...sectionValues });
    }
    keptSectionIds.push(sectionId);

    const mappedResourceIds: string[] = [];
    for (const [mappingIndex, mapping] of part.mappings.entries()) {
      const resourceId = resourceIdByKey.get(mapping.resourceKey);
      if (!resourceId) throw new Error(`Unknown seed resourceKey: ${mapping.resourceKey}`);
      mappedResourceIds.push(resourceId);
      await database
        .insert(sectionResource)
        .values({
          sectionId,
          resourceId,
          position: mappingIndex * 10,
          required: mapping.required,
          learnedPart: mapping.learnedPart,
          whyThisSource: mapping.whyThisSource,
        })
        .onConflictDoUpdate({
          target: [sectionResource.sectionId, sectionResource.resourceId],
          set: {
            position: mappingIndex * 10,
            required: mapping.required,
            learnedPart: mapping.learnedPart,
            whyThisSource: mapping.whyThisSource,
          },
        });
      mappingsSaved++;
    }

    if (mappedResourceIds.length > 0) {
      await database
        .delete(sectionResource)
        .where(and(eq(sectionResource.sectionId, sectionId), notInArray(sectionResource.resourceId, mappedResourceIds)));
    }
  }

  // Remove stale sections from this seeded roadmap that are no longer in SEED_ROADMAP
  if (keptSectionIds.length > 0) {
    await database
      .delete(section)
      .where(and(eq(section.roadmapId, roadmapId), notInArray(section.id, keptSectionIds)));
  }

  // Optionally prune unlisted placeholder resources (when invoked with --clean)
  if (options.pruneUnlistedResources && keptResourceIds.length > 0) {
    await database.delete(resource).where(notInArray(resource.id, keptResourceIds));
  }

  return {
    roadmapId,
    slug: roadmapData.slug,
    sectionsCount: roadmapData.sections.length,
    createdResources,
    updatedResources,
    mappingsSaved,
  };
}

async function main() {
  const clean = process.argv.includes("--clean");
  const result = await seedAgenticRoadmap(db, SEED_ROADMAP, SEED_RESOURCES, { pruneUnlistedResources: clean });
  console.log(
    `Seeded "${result.slug}" (${result.sectionsCount} parts, ${result.createdResources} new / ${result.updatedResources} updated sources, ${result.mappingsSaved} part-to-source mappings${clean ? ", pruned unlisted resources" : ""}).`,
  );
  process.exit(0);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
