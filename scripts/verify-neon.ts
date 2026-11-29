import { config } from "dotenv";
import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { chromium } from "@playwright/test";
config({ path: ".env.local", quiet: true });

// Opt-in live verification. Only the generated temporary fixture is ever mutated.
// Credentials remain in this gitignored, mode-0600 file and are never printed.
const fixturePath = process.env.NEON_VERIFICATION_FILE || ".env.neon-verification";
const fixture = JSON.parse(readFileSync(fixturePath, "utf8")) as {
  projectId: string; member: { id: string; email: string; password: string; nextPassword?: string };
  resourceId: string; roadmapId: string; sectionId: string; membershipId: string;
};
const linked = JSON.parse(readFileSync(".neon", "utf8"));
assert.equal(fixture.projectId, linked.projectId, "Verification fixture must belong to the linked project.");
assert.match(fixture.member.email, /^ac-verify-[a-f0-9-]+@example\.invalid$/);
assert.ok(process.env.DATABASE_URL && process.env.NEON_AUTH_BASE_URL);
const appUrl = process.env.NEON_VERIFY_APP_URL || "http://localhost:3000";
assert.ok(["localhost", "127.0.0.1"].includes(new URL(appUrl).hostname), "Live verification targets a local app server.");
let stage = "starting";

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
  try {
    const context = await browser.newContext({ baseURL: appUrl });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    stage = "anonymous protection";
    await page.goto("/library");
    assert.equal(new URL(page.url()).pathname, "/sign-in");
    console.log("PASS anonymous access: protected library redirects to sign-in");

    stage = "managed password sign-in";
    async function signIn() {
      await page.goto("/sign-in");
      await page.getByLabel("Email address", { exact: true }).fill(fixture.member.email);
      await page.getByLabel("Password", { exact: true }).fill(fixture.member.password);
      const completed = page.waitForResponse(response => response.url().endsWith("/api/auth/sign-in/email") && response.request().method() === "POST");
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      assert.equal((await completed).status(), 200, "Managed sign-in must succeed.");
      await page.waitForURL(url => ["/dashboard", "/change-password"].includes(url.pathname));
    }
    await signIn();
    console.log("PASS Neon Auth: real password sign-in through AC's proxy");

    if (new URL(page.url()).pathname === "/change-password") {
      stage = "temporary password replacement";
      const replacement = randomBytes(30).toString("base64url");
      fixture.member.nextPassword = replacement;
      writeFileSync(fixturePath, JSON.stringify(fixture), { mode: 0o600 });
      await page.getByLabel("Temporary password", { exact: true }).fill(fixture.member.password);
      await page.getByLabel("New password", { exact: true }).fill(replacement);
      await page.getByLabel("Confirm new password", { exact: true }).fill(replacement);
      await page.getByRole("button", { name: "Save new password", exact: true }).click();
      await page.waitForURL("**/dashboard");
      fixture.member.password = replacement;
      delete fixture.member.nextPassword;
      writeFileSync(fixturePath, JSON.stringify(fixture), { mode: 0o600 });
      console.log("PASS Neon Auth: temporary password replaced using the managed service");
    }

    stage = "Postgres application persistence";
    await page.goto("/library");
    await page.getByRole("link", { name: "AC live Neon verification resource", exact: true }).waitFor();
    const bookmark = page.getByRole("button", { name: "Bookmark resource", exact: true });
    if (await bookmark.count()) await bookmark.click();
    await page.getByRole("button", { name: "Remove bookmark", exact: true }).waitFor();
    const complete = page.getByRole("button", { name: "Mark as complete", exact: true });
    if (await complete.count()) await complete.click();
    await page.getByRole("button", { name: "Mark as incomplete", exact: true }).waitFor();
    await page.reload();
    await page.getByRole("button", { name: "Remove bookmark", exact: true }).waitFor();
    await page.getByRole("button", { name: "Mark as incomplete", exact: true }).waitFor();
    const saved = await pool.query('SELECT (SELECT count(*)::int FROM ac.bookmark WHERE user_id=$1 AND resource_id=$2) AS bookmarks, (SELECT count(*)::int FROM ac.completion WHERE user_id=$1 AND resource_id=$2) AS completions, (SELECT count(*)::int FROM ac.account WHERE user_id=$1) AS local_credentials', [fixture.member.id, fixture.resourceId]);
    assert.deepEqual(saved.rows[0], { bookmarks: 1, completions: 1, local_credentials: 0 });
    console.log("PASS Postgres: resource read, bookmark and completion persisted across reload; no local credential row");

    stage = "authorization";
    await page.goto("/admin");
    await page.waitForURL("**/dashboard");
    const signup = await context.request.post("/api/auth/sign-up/email", { data: { email: fixture.member.email, password: fixture.member.password, name: "Verification" } });
    assert.equal(signup.status(), 403);
    const identities = await pool.query('SELECT id::text FROM neon_auth."user" WHERE id=$1::uuid AND role=\'user\'', [fixture.member.id]);
    assert.equal(identities.rowCount, 1);
    console.log("PASS authorization: ordinary member cannot access admin; public signup rejected");

    stage = "membership expiry";
    await pool.query("UPDATE ac.membership SET starts_at=now()-interval '2 days', expires_at=now()-interval '1 day' WHERE id=$1 AND user_id=$2", [fixture.membershipId, fixture.member.id]);
    await page.goto("/library");
    await page.waitForURL("**/account?notice=membership");
    await pool.query("UPDATE ac.membership SET starts_at=now()-interval '1 minute', expires_at=now()+interval '1 day' WHERE id=$1 AND user_id=$2", [fixture.membershipId, fixture.member.id]);
    console.log("PASS live membership: expiry blocks content while account remains reachable");

    stage = "managed sign-out and session restoration";
    const active = await context.request.get("/api/auth/get-session");
    assert.equal(active.status(), 200);
    const activeSession = await active.json();
    assert.equal(activeSession.user.id, fixture.member.id);
    const managedSessionId = activeSession.session.id;
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await page.waitForURL("**/sign-in");
    const removed = await pool.query('SELECT count(*)::int AS sessions FROM neon_auth.session WHERE id=$1::uuid', [managedSessionId]);
    assert.equal(removed.rows[0].sessions, 0);
    await signIn();
    await page.waitForURL("**/dashboard");
    await page.reload();
    assert.equal(new URL(page.url()).pathname, "/dashboard");
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await page.waitForURL("**/sign-in");
    console.log("PASS Neon Auth: sign-out deletes the managed session; new-password sign-in and reload restore access");
    console.log("NEON LIVE VERIFICATION PASSED — Postgres and managed Auth exercised through the running app.");
  } finally { await browser.close(); await pool.end(); }
}
main().catch(() => { console.error(`NEON LIVE VERIFICATION FAILED at: ${stage}. Credentials and tokens withheld.`); process.exitCode = 1; });
