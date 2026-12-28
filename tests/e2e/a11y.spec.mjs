import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const ROUTES = [
  "/",
  "/trending",
  "/alternatives",
  "/alternatives/Notion",
  "/collections",
  "/areas",
  "/how",
  "/privacy",
  "/sitemap",
  "/repo/anomalyco/blood",
];

function formatViolations(violations) {
  return violations
    .map((v) => {
      const sample = v.nodes[0]?.target?.join(" ") || "";
      return `${v.id} (${v.impact}, ${v.nodes.length} nodes): ${v.description} [${sample}]`;
    })
    .join("\n");
}

for (const theme of ["light", "dark"]) {
  test.describe(`WCAG 2.2 AA accessibility (${theme} theme)`, () => {
    for (const route of ROUTES) {
      test(`${route} has zero axe violations and valid landmarks`, async ({ page }) => {
        await page.addInitScript((selectedTheme) => {
          localStorage.setItem("githunt:theme:v1", selectedTheme);
        }, theme);

        const response = await page.goto(route, { waitUntil: "domcontentloaded" });
        expect(response?.status(), `Unexpected status on ${route}`).toBe(200);
        await expect(page.locator("main#main-content")).toBeVisible();

        await page.evaluate((isDark) => {
          document.documentElement.classList.toggle("dark", isDark);
        }, theme === "dark");

        // Structural accessibility checks
        const structure = await page.evaluate(() => {
          const hasSkipLink = Boolean(document.querySelector('a[href="#main-content"]'));
          const hasMainId = Boolean(document.querySelector("main#main-content"));
          const hasFooter = Boolean(document.querySelector("footer"));
          const headings = [
            ...document.querySelectorAll("h1,h2,h3,h4,h5,h6"),
          ].map((h) => Number(h.tagName[1]));
          let skippedHeading = false;
          for (let i = 1; i < headings.length; i += 1) {
            if (headings[i] - headings[i - 1] > 1) skippedHeading = true;
          }
          const imgsWithoutAlt = [...document.querySelectorAll("img")].filter(
            (img) => !img.hasAttribute("alt")
          ).length;
          return {
            hasSkipLink,
            hasMainId,
            hasFooter,
            skippedHeading,
            headings,
            imgsWithoutAlt,
          };
        });

        expect(structure.hasSkipLink, `Missing skip link on ${route}`).toBe(true);
        expect(structure.hasMainId, `Missing #main-content on ${route}`).toBe(true);
        expect(structure.hasFooter, `Missing <footer> on ${route}`).toBe(true);
        expect(
          structure.skippedHeading,
          `Skipped heading level on ${route}: ${structure.headings.join(" -> ")}`
        ).toBe(false);
        expect(
          structure.imgsWithoutAlt,
          `Found <img> without alt attribute on ${route}`
        ).toBe(0);

        const results = await new AxeBuilder({ page })
          .withTags(AXE_TAGS)
          .analyze();

        expect(
          results.violations,
          `WCAG 2.2 AA violations on ${route} (${theme}):\n${formatViolations(
            results.violations
          )}`
        ).toEqual([]);
      });
    }
  });
}
