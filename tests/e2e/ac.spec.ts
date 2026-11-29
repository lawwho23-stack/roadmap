import { test, expect, type Page } from "@playwright/test";

const password = "Ac-Test-Only-Password!2026";
async function signIn(page: Page, email: string, secret = password) {
  await page.goto("/sign-in");
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("public landing is responsive and private resources stay gated", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Less searching.More building.");
  await expect(page.getByRole("link", { name: "Explore membership", exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("landing-desktop.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("link", { name: "Member sign in" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("landing-mobile.png"), fullPage: true });
  await page.goto("/library/10000000-0000-4000-8000-000000000001");
  await expect(page).toHaveURL(/\/sign-in(?:\?|$)/);
  await expect(page.getByText("E2E Frontend Reference", { exact: true })).toHaveCount(0);
  await page.goto("/membership");
  await expect(page.getByRole("heading", { name: "Monthly", exact: true })).toBeVisible();
  await expect(page.getByText("TEST FIXTURE: no real payment method. Do not send money.", { exact: true })).toBeVisible();
});

test("paid member can search, bookmark, complete, and retain progress", async ({ page }, testInfo) => {
  await signIn(page, "member@example.test");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Welcome back, Test.", exact: true })).toBeVisible();
  await page.goto("/library");
  await expect(page.getByRole("link", { name: "E2E Frontend Reference", exact: true })).toBeVisible();
  await expect(page.getByText("E2E Secret Draft Reference", { exact: true })).toHaveCount(0);
  await page.getByLabel("Search resources", { exact: true }).fill("Secret Draft");
  await page.getByRole("button", { name: "Apply filters", exact: true }).click();
  await expect(page.getByRole("heading", { name: "No resources match yet", exact: true })).toBeVisible();
  await page.goto("/library?q=Frontend");
  await expect(page.getByRole("link", { name: "E2E Frontend Reference", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Bookmark resource", exact: true }).click();
  await expect(page.getByRole("button", { name: "Remove bookmark", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Mark as complete", exact: true }).click();
  await expect(page.getByRole("button", { name: "Mark as incomplete", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Remove bookmark", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mark as incomplete", exact: true })).toBeVisible();
  await page.goto("/bookmarks");
  await expect(page.getByRole("link", { name: "E2E Frontend Reference", exact: true })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByText("1 of 1 required complete", { exact: true })).toBeVisible();
  await page.goto("/library/10000000-0000-4000-8000-000000000002");
  await expect(page.getByRole("heading", { name: "This path doesn’t lead anywhere.", exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Open navigation", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("link", { name: "Bookmarks", exact: true }).click();
  await expect(page).toHaveURL(/\/bookmarks$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("member-mobile.png"), fullPage: true });
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("expired member can inspect their account but cannot read the library", async ({ page }) => {
  await signIn(page, "expired@example.test");
  await expect(page).toHaveURL(/\/account\?notice=membership$/);
  await expect(page.getByText("Expired", { exact: true })).toBeVisible();
  await expect(page.getByText("expired@example.test", { exact: true }).last()).toBeVisible();
  await page.goto("/library/10000000-0000-4000-8000-000000000001");
  await expect(page).toHaveURL(/\/account\?notice=membership$/);
  await expect(page.getByText("E2E Frontend Reference", { exact: true })).toHaveCount(0);
});

test("temporary password requires a change before paid content is accessible", async ({ page }) => {
  await signIn(page, "firstpassword@example.test");
  await expect(page).toHaveURL(/\/change-password$/);
  await page.goto("/library");
  await expect(page).toHaveURL(/\/change-password$/);
  await page.getByLabel("Temporary password", { exact: true }).fill(password);
  await page.getByLabel("New password", { exact: true }).fill("A-New-Test-Password!2026");
  await page.getByLabel("Confirm new password", { exact: true }).fill("A-New-Test-Password!2026");
  await page.getByRole("button", { name: "Save new password", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/library");
  await expect(page.getByRole("link", { name: "E2E Frontend Reference", exact: true })).toBeVisible();
});

test("admin creates content, provisions paid account, and resets credentials", async ({ page, browser }, testInfo) => {
  await signIn(page, "admin@example.test");
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("admin-dashboard.png"), fullPage: true });
  await page.goto("/admin/roadmaps");
  await page.getByLabel("Title", { exact: true }).fill("E2E Newly Curated Path");
  await page.getByLabel("URL slug", { exact: true }).fill("e2e-newly-curated-path");
  await page.getByLabel("Description", { exact: true }).fill("An admin-created draft used only for browser verification.");
  await page.getByRole("button", { name: "Create roadmap", exact: true }).click();
  await expect(page.getByRole("link", { name: "E2E Newly Curated Path", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name: "E2E Newly Curated Path", exact: true })).toBeVisible();
  await page.goto("/admin/members");
  await page.getByLabel("Member name", { exact: true }).fill("Paid Browser Buyer");
  await page.getByLabel("Payment-confirmed email", { exact: true }).fill("paidbuyer@example.test");
  await page.getByLabel("Actual amount received", { exact: true }).fill("12.00");
  await page.getByLabel("Payment reference (optional)", { exact: true }).fill("E2E-PAID-ONLY");
  await page.getByRole("button", { name: "Create account and activate membership", exact: true }).click();
  const passwordPanel = page.getByRole("status").filter({ hasText: "Temporary password · shown once" });
  await expect(passwordPanel).toBeVisible();
  const temporaryPassword = (await passwordPanel.locator("code").innerText()).trim();
  expect(temporaryPassword.length).toBeGreaterThanOrEqual(12);
  await page.getByRole("button", { name: "Dismiss temporary password", exact: true }).click();
  await expect(passwordPanel).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(temporaryPassword, { exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Paid Browser Buyer", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Payment history", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "E2E-PAID-ONLY", exact: true })).toBeVisible();
  const buyerContext = await browser.newContext();
  const buyerPage = await buyerContext.newPage();
  try {
    await signIn(buyerPage, "paidbuyer@example.test", temporaryPassword);
    await expect(buyerPage).toHaveURL(/\/change-password$/);
    const resetForm = page.locator("form").filter({ has: page.getByRole("button", { name: "Generate temporary password", exact: true }) });
    await resetForm.getByRole("checkbox").check();
    await resetForm.getByRole("button", { name: "Generate temporary password", exact: true }).click();
    const resetPanel = resetForm.getByRole("status").filter({ hasText: "Temporary password · shown once" });
    await expect(resetPanel).toBeVisible();
    const newTemporaryPassword = (await resetPanel.locator("code").innerText()).trim();
    expect(newTemporaryPassword).not.toBe(temporaryPassword);
    await buyerPage.goto("/library");
    await expect(buyerPage).toHaveURL(/\/sign-in(?:\?|$)/);
    await signIn(buyerPage, "paidbuyer@example.test", temporaryPassword);
    await expect(buyerPage.getByRole("alert")).toBeVisible();
    await signIn(buyerPage, "paidbuyer@example.test", newTemporaryPassword);
    await expect(buyerPage).toHaveURL(/\/change-password$/);
  } finally { await buyerContext.close(); }
});
