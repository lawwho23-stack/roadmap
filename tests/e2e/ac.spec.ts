import { expect, test } from "@playwright/test";
import { ALL_RESOURCES } from "../../src/data/roadmap";

test.describe("Agentic Coding Roadmap open-access experience", () => {
  test("renders hero, 3D canvas or fallback, all 3 levels, and all 13 resources with zero auth/membership links", async ({
    page,
  }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    // Zero sign-in, sign-up, or membership links anywhere on the page
    await expect(
      page.locator('a[href*="sign-in"], a[href*="sign-up"], a[href*="membership"]'),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: /sign[- ]?in|sign[- ]?up|log[- ]?in|membership/i }),
    ).toHaveCount(0);

    // 3D canvas or WebGL fallback background is mounted
    await expect(page.locator(".pointer-events-none.fixed.inset-0.z-0").first()).toBeAttached();

    // Hero headline and primary CTA
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Less searching.");
    await expect(
      page.getByRole("button", { name: "Enter Learning Dimension" }),
    ).toBeVisible();

    // All 3 roadmap levels are rendered
    await expect(
      page.getByRole("heading", { level: 2, name: "Basic and Foundations" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Software, Web and Stacks" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Deep Technical and Agentic AI" }),
    ).toBeVisible();

    // All 13 curated resources are rendered in the explorer
    const explorer = page.locator("#resource-explorer");
    await expect(explorer.getByText("Showing 13 of 13")).toBeVisible();
    for (const resource of ALL_RESOURCES) {
      await expect(
        explorer.getByRole("heading", { level: 3, name: resource.title }),
      ).toBeVisible();
    }
  });

  test("persists step completion in localStorage across reloads and supports searching/filtering in All Resources", async ({
    page,
  }) => {
    await page.goto("/");

    // Initial progress is 0 / 13
    const headerProgress = page.getByRole("button", { name: /Learning progress:/ });
    await expect(headerProgress).toContainText("0 / 13 steps");

    // Toggle step 1.1 complete
    const stepOneToggle = page.getByRole("button", {
      name: /Mark step 1\.1 \(Claude Code — Best Practices\) as complete/i,
    });
    await stepOneToggle.click();

    await expect(headerProgress).toContainText("1 / 13 steps");
    await expect(page.getByText("8% complete")).toBeVisible();

    const storedAfterToggle = await page.evaluate(() =>
      window.localStorage.getItem("ac-roadmap-progress-v1"),
    );
    expect(storedAfterToggle).not.toBeNull();
    expect(JSON.parse(storedAfterToggle!).completedIds).toContain("claude-code-best-practices");

    // Reload and verify localStorage persistence
    await page.reload();
    await expect(page.getByRole("button", { name: /Learning progress:/ })).toContainText(
      "1 / 13 steps",
    );
    await expect(page.getByText("8% complete")).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: /Mark step 1\.1 \(Claude Code — Best Practices\) as incomplete/i,
      }),
    ).toHaveAttribute("aria-pressed", "true");

    // Search and filter in the All Resources explorer
    const explorer = page.locator("#resource-explorer");
    const searchInput = explorer.getByLabel("Search titles, tags, topics, or sources...");

    await searchInput.fill("Andrew Ng");
    await expect(explorer.getByText("Showing 1 of 13")).toBeVisible();
    await expect(
      explorer.getByRole("heading", { level: 3, name: "Agentic AI Course" }),
    ).toBeVisible();
    await expect(
      explorer.getByRole("heading", { level: 3, name: "Claude Code — Best Practices" }),
    ).toHaveCount(0);

    // Clear search and test format + status filters
    await explorer.getByRole("button", { name: "Clear search query" }).click();
    await expect(explorer.getByText("Showing 13 of 13")).toBeVisible();

    await explorer
      .getByRole("group", { name: "Status", exact: true })
      .getByRole("button", { name: "Completed" })
      .click();
    await expect(explorer.getByText("Showing 1 of 13")).toBeVisible();
    await expect(
      explorer.getByRole("heading", { level: 3, name: "Claude Code — Best Practices" }),
    ).toBeVisible();

    // Empty-state check for unmatched query
    await searchInput.fill("nonexistent-query-xyz");
    await expect(explorer.getByText("No resources match your filters")).toBeVisible();
  });
});
