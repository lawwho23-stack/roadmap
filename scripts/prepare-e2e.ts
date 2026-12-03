/**
 * Isolated, disposable fixtures for Playwright only. This script never reads a
 * Neon URL and never imports the application's environment-dependent database.
 */
import { readFile, readdir, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { hashPassword } from "better-auth/crypto";
import * as schema from "../src/db/schema";

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("The E2E fixture script cannot run in production.");
  const root = process.cwd();
  const manifest = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"));
  if (manifest.name !== "ac-learning") throw new Error("Run prepare-e2e from the AC project root.");
  const fixturePath = resolve(root, ".local-db-e2e");
  // The path is deliberately hardcoded. DATABASE_URL and AC_LOCAL_DB_PATH cannot
  // redirect destructive fixture preparation to a real or alternate database.
  await rm(fixturePath, { recursive: true, force: true });
  const client = new PGlite(fixturePath);
  try {
    const migrationDirectory = resolve(root, "drizzle");
    const migrations = (await readdir(migrationDirectory)).filter(file => file.endsWith(".sql")).sort();
    if (!migrations.length) throw new Error("Generate and commit the AC SQL migration before running browser tests.");
    for (const filename of migrations) {
      const sql = await readFile(resolve(migrationDirectory, filename), "utf8");
      for (const statement of sql.split("--> statement-breakpoint").map(statement => statement.trim()).filter(Boolean)) await client.exec(statement);
    }
    const db = drizzle(client, { schema });
    const passwordHash = await hashPassword("Ac-Test-Only-Password!2026");
    const now = new Date();
    const day = 86_400_000;
    const fixtures = [
      { id: "e2e-admin", name: "Test Admin", email: "admin@example.test", role: "admin", mustChangePassword: false },
      { id: "e2e-member", name: "Test Member", email: "member@example.test", role: "user", mustChangePassword: false },
      { id: "e2e-expired", name: "Expired Member", email: "expired@example.test", role: "user", mustChangePassword: false },
      { id: "e2e-firstpassword", name: "First Password", email: "firstpassword@example.test", role: "user", mustChangePassword: true },
    ];
    await db.insert(schema.user).values(fixtures.map(member => ({ ...member, emailVerified: true })));
    await db.insert(schema.account).values(fixtures.map(member => ({ id: `${member.id}-credential`, accountId: member.id, providerId: "credential", userId: member.id, password: passwordHash })));
    await db.insert(schema.membership).values(fixtures.filter(member => member.role !== "admin").map(member => ({
      id: `${member.id}-membership`, userId: member.id, plan: "monthly",
      startsAt: new Date(now.getTime() - 40 * day),
      expiresAt: new Date(now.getTime() + (member.id === "e2e-expired" ? -2 : 90) * day),
    })));
    await db.insert(schema.roadmap).values({
      id: "e2e-roadmap",
      title: "E2E Web Development",
      slug: "e2e-web-development",
      description: "TEST FIXTURE: an isolated browser-test learning path.",
      authorIntro: "TEST FIXTURE: how I walked this roadmap step by step.",
      status: "published",
      position: 0,
    });
    await db.insert(schema.section).values({
      id: "e2e-section",
      roadmapId: "e2e-roadmap",
      title: "Frontend foundations",
      description: "TEST FIXTURE: build an understanding of web interfaces.",
      experienceNote: "TEST FIXTURE: stopping one-shot prompts and reviewing diffs changed my workflow.",
      whatIBuilt: "TEST FIXTURE: built a small typed component library.",
      estimatedTime: "2–3 days",
      position: 0,
    });
    await db.insert(schema.resource).values([
      {
        id: "10000000-0000-4000-8000-000000000001",
        title: "E2E Frontend Reference",
        url: "https://example.test/frontend",
        source: "Browser-test fixture",
        description: "TEST FIXTURE: a published frontend resource for search and progress checks.",
        personalNote: "TEST FIXTURE: my go-to reference when learning this topic.",
        format: "documentation",
        level: "beginner",
        externalAccess: "free",
        status: "published",
        tags: ["frontend", "testing"],
        durationMinutes: 15,
      },
      {
        id: "10000000-0000-4000-8000-000000000002",
        title: "E2E Secret Draft Reference",
        url: "https://example.test/secret-draft",
        source: "Browser-test fixture",
        description: "TEST FIXTURE: must never be visible to members.",
        format: "article",
        level: "beginner",
        externalAccess: "free",
        status: "draft",
        tags: ["frontend"],
      },
    ]);
    await db.insert(schema.sectionResource).values({
      sectionId: "e2e-section",
      resourceId: "10000000-0000-4000-8000-000000000001",
      required: true,
      learnedPart: "TEST FIXTURE: Chapter 2 — Semantic HTML and accessibility",
      whyThisSource: "TEST FIXTURE: Clearest examples without filler.",
      position: 0,
    });
    await db.insert(schema.settings).values({ id: "site", currency: "USD", monthlyPrice: 1200, annualPrice: 10000, paymentInstructions: "TEST FIXTURE: no real payment method. Do not send money.", contactUrl: "https://example.test/contact", contactLabel: "Test contact" });
    console.log("Prepared isolated E2E fixtures in ./.local-db-e2e. No Neon connection was used.");
  } finally {
    await client.close();
  }
}
main().catch(error => { console.error(error instanceof Error ? error.message : "Could not prepare isolated browser-test fixtures."); process.exitCode = 1; });
