import { expect, test } from "@playwright/test";

test.describe("Core user flows", () => {
  test("home page renders without runtime or console errors", async ({ page }) => {
    const pageErrors = [];
    const consoleErrors = [];

    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("main#main-content")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    expect(pageErrors, `Unexpected page errors: ${pageErrors.join("; ")}`).toEqual([]);
    expect(consoleErrors, `Unexpected console errors: ${consoleErrors.join("; ")}`).toEqual([]);
  });

  test("primary navigation routes load and expose main landmark", async ({ page }) => {
    const routes = [
      "/trending",
      "/alternatives",
      "/collections",
      "/areas",
      "/how",
      "/privacy",
    ];

    for (const route of routes) {
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.status(), `Unexpected HTTP status on ${route}`).toBe(200);
      await expect(page.locator("main#main-content")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  });

  test("search modal opens, supports keyboard navigation, and restores focus", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const searchTrigger = page.locator('button[aria-label^="Search ("]');
    await expect(searchTrigger).toBeVisible();
    await searchTrigger.click();

    const input = page.locator("#modal-search-q");
    await expect(input).toBeVisible();
    await expect(input).toBeFocused();

    await input.fill("notion");
    await page.keyboard.press("ArrowDown");
    await expect(input).toHaveAttribute("aria-activedescendant", /.+/);

    await page.keyboard.press("Escape");
    await expect(input).toBeHidden();
    await expect(searchTrigger).toBeFocused();
  });

  test("settings modal toggles theme class and restores focus on Escape", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const settingsTrigger = page.locator('button[aria-label="Settings"]');
    await expect(settingsTrigger).toBeVisible();
    await settingsTrigger.click();

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();

    const darkBtn = dialog.getByRole("button", { name: /^Dark$/i });
    await expect(darkBtn).toBeVisible();
    await darkBtn.click();
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(settingsTrigger).toBeFocused();
  });

  test("repo detail page loads and expands Full Breakdown section", async ({ page }) => {
    const response = await page.goto("/repo/anomalyco/blood", {
      waitUntil: "domcontentloaded",
    });
    expect(response?.status()).toBe(200);
    await expect(page.locator("main#main-content")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const toggle = page.getByRole("button", { name: /full breakdown/i });
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(
      page.locator('section[aria-label="Full breakdown"]')
    ).toBeVisible();
  });
});
