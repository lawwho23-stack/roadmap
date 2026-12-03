import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as schema from "../src/db/schema";

type TestDatabase = ReturnType<typeof drizzle<typeof schema>>;
const context = vi.hoisted(() => ({ database: null as TestDatabase | null }));

vi.mock("@/db", () => ({
  db: new Proxy(
    {},
    {
      get(_target, key) {
        const value = Reflect.get(context.database!, key);
        return typeof value === "function" ? value.bind(context.database) : value;
      },
    },
  ),
}));
vi.mock("@/lib/access", () => ({
  requireAdmin: async () => ({ user: { id: "admin-test", role: "admin" }, session: { id: "session-test" } }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/provisioning", () => ({ provisionAccount: vi.fn(), resetMemberPassword: vi.fn() }));

import { attachResource, saveResource, saveRoadmap, saveSection } from "../src/lib/admin-actions";
import { seedAgenticRoadmap } from "../scripts/seed-roadmap";

let client: PGlite;
const database = () => context.database!;

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

beforeAll(async () => {
  client = new PGlite();
  const migrations = readdirSync(join(process.cwd(), "drizzle"))
    .filter(f => f.endsWith(".sql"))
    .sort();
  for (const file of migrations) {
    const sql = readFileSync(join(process.cwd(), "drizzle", file), "utf8");
    for (const statement of sql
      .split("--> statement-breakpoint")
      .map(s => s.trim())
      .filter(Boolean)) {
      await client.exec(statement);
    }
  }
  context.database = drizzle(client, { schema });
  await database().insert(schema.user).values({
    id: "admin-test",
    name: "Admin",
    email: "admin-experience@example.com",
    role: "admin",
    mustChangePassword: false,
  });
});

beforeEach(async () => {
  await client.exec("TRUNCATE ac.audit_event, ac.section_resource, ac.section, ac.roadmap, ac.resource CASCADE");
});

afterAll(async () => {
  await client?.close();
});

describe("roadmap personal experience & part-to-source mapping", () => {
  it("saves author intro, per-part experience notes, personal resource notes, and exact source mappings", async () => {
    const mapRes = await saveRoadmap(
      {},
      form({
        title: "Agentic Coding Journey",
        slug: "agentic-coding-journey",
        description: "End-to-end roadmap.",
        authorIntro: "How I actually learned to work with coding agents.",
        status: "published",
      }),
    );
    expect(mapRes.success).toBeTruthy();
    const [createdMap] = await database().select().from(schema.roadmap);
    expect(createdMap.authorIntro).toBe("How I actually learned to work with coding agents.");

    const secRes = await saveSection(
      {},
      form({
        roadmapId: createdMap.id,
        title: "Context Engineering",
        description: "Keep context tight and scoped.",
        experienceNote: "Trimming bloated rules doubled reliability.",
        whatIBuilt: "A 120-line layered AGENTS.md setup.",
        estimatedTime: "3–5 days",
      }),
    );
    expect(secRes.success).toBeTruthy();
    const [createdSection] = await database().select().from(schema.section);
    expect(createdSection.experienceNote).toBe("Trimming bloated rules doubled reliability.");
    expect(createdSection.whatIBuilt).toBe("A 120-line layered AGENTS.md setup.");
    expect(createdSection.estimatedTime).toBe("3–5 days");

    const resRes = await saveResource(
      {},
      form({
        title: "Effective Context Engineering",
        url: "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents",
        source: "Anthropic Engineering",
        description: "Deep dive on context budgets.",
        personalNote: "Explained why long chats degraded for me.",
        format: "article",
        level: "intermediate",
        externalAccess: "free",
        durationMinutes: "20",
        status: "published",
        tags: "context-engineering, agents",
      }),
    );
    expect(resRes.success).toBeTruthy();
    const [createdResource] = await database().select().from(schema.resource);
    expect(createdResource.personalNote).toBe("Explained why long chats degraded for me.");

    const attachRes = await attachResource(
      {},
      form({
        sectionId: createdSection.id,
        resourceId: createdResource.id,
        required: "on",
        learnedPart: "Section 2: Context rot and compaction",
        whyThisSource: "Clearest explanation of attention budgets I found.",
      }),
    );
    expect(attachRes.success).toBeTruthy();
    const [link] = await database().select().from(schema.sectionResource);
    expect(link.learnedPart).toBe("Section 2: Context rot and compaction");
    expect(link.whyThisSource).toBe("Clearest explanation of attention budgets I found.");
    expect(link.required).toBe(true);

    // Updating only required without mapping fields preserves learnedPart & whyThisSource
    const toggleRes = await attachResource(
      {},
      form({
        sectionId: createdSection.id,
        resourceId: createdResource.id,
      }),
    );
    expect(toggleRes.success).toBeTruthy();
    const [updatedLink] = await database().select().from(schema.sectionResource);
    expect(updatedLink.required).toBe(false);
    expect(updatedLink.learnedPart).toBe("Section 2: Context rot and compaction");
    expect(updatedLink.whyThisSource).toBe("Clearest explanation of attention budgets I found.");
  });

  it("seeds the customizable Agentic Coding Roadmap idempotently", async () => {
    const first = await seedAgenticRoadmap(database() as never);
    expect(first.sectionsCount).toBe(3);
    expect(first.createdResources).toBe(13);
    expect(first.mappingsSaved).toBe(13);

    const second = await seedAgenticRoadmap(database() as never);
    expect(second.createdResources).toBe(0);
    expect(second.updatedResources).toBe(13);

    expect(await database().select().from(schema.roadmap)).toHaveLength(1);
    expect(await database().select().from(schema.section)).toHaveLength(3);
    expect(await database().select().from(schema.resource)).toHaveLength(13);
    expect(await database().select().from(schema.sectionResource)).toHaveLength(13);
  });
});
