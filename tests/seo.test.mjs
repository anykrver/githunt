import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_OG_IMAGE_PATH,
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  buildRepoOgViewModel,
  getRepoNameFontSize,
  getRepoOgImagePath,
  serializeJsonLd,
  truncateText,
} from "../lib/seo.js";

test("getRepoOgImagePath builds encoded repo opengraph-image paths", () => {
  assert.equal(
    getRepoOgImagePath("anomalyco/blood"),
    "/repo/anomalyco/blood/opengraph-image"
  );
  assert.equal(
    getRepoOgImagePath("vercel/next.js"),
    "/repo/vercel/next.js/opengraph-image"
  );
  assert.equal(getRepoOgImagePath(""), DEFAULT_OG_IMAGE_PATH);
});

test("truncateText trims cleanly on word and hyphen boundaries with ellipsis", () => {
  assert.equal(truncateText("short text", 30), "short text");
  assert.equal(
    truncateText("Compresses tool outputs and RAG chunks before they reach the LLM", 36),
    "Compresses tool outputs and RAG…"
  );
  assert.equal(
    truncateText(
      "500-AI-Machine-learning-Deep-learning-Computer-vision-NLP-Projects-with-code",
      64
    ),
    "500-AI-Machine-learning-Deep-learning-Computer-vision-NLP…"
  );
});

test("getRepoNameFontSize scales down for longer repository names", () => {
  assert.equal(getRepoNameFontSize("blood"), 76);
  assert.equal(getRepoNameFontSize("reverse-api-engineer"), 64);
  assert.equal(getRepoNameFontSize("very-long-repository-name-example"), 52);
  assert.equal(
    getRepoNameFontSize("500-AI-Machine-learning-Deep-learning-Computer-vision-NLP"),
    34
  );
});

test("buildRepoOgViewModel formats indexed repos and unknown fallbacks", () => {
  const vm = buildRepoOgViewModel({
    owner: "HuhDept",
    name: "WinRust",
    repo: {
      repo: "HuhDept/WinRust",
      ownerId: 371480720,
      line: "Windows shell replacement with taskbar, file manager and search in Rust",
      stars: 16490,
      starsThisWeek: 6505,
      starsToday: 367,
      language: "Rust",
      license: "Apache-2.0",
      area: "system",
      rank: 2,
      alternativeTo: ["Windows Explorer"],
    },
  });

  assert.equal(vm.owner, "HuhDept");
  assert.equal(vm.name, "WinRust");
  assert.equal(vm.starsLabel, "16.5k stars");
  assert.equal(vm.momentumLabel, "+6.5k this week");
  assert.equal(vm.alternativeLabel, "Alt to Windows Explorer");
  assert.equal(vm.rank, 2);
  assert.equal(vm.areaLabel, "System & desktop");
  assert.equal(vm.isIndexed, true);

  const fallback = buildRepoOgViewModel({
    owner: "octocat",
    name: "hello-world",
    repo: null,
  });
  assert.equal(fallback.owner, "octocat");
  assert.equal(fallback.name, "hello-world");
  assert.equal(fallback.starsLabel, null);
  assert.equal(fallback.momentumLabel, null);
  assert.equal(fallback.isIndexed, false);
});

test("buildPageMetadata supports custom repo OG imageUrl and preserves default", () => {
  const defaultMeta = buildPageMetadata({
    title: "Home",
    description: "Home page",
    path: "/",
  });
  assert.equal(defaultMeta.openGraph.images[0].url, DEFAULT_OG_IMAGE_PATH);
  assert.equal(defaultMeta.twitter.images[0], DEFAULT_OG_IMAGE_PATH);

  const repoMeta = buildPageMetadata({
    title: "anomalyco/blood",
    description: "Systems language",
    path: "/repo/anomalyco/blood",
    imageUrl: "/repo/anomalyco/blood/opengraph-image",
    imageAlt: "anomalyco/blood on Githunt",
  });
  assert.equal(
    repoMeta.openGraph.url,
    `${SITE_URL}/repo/anomalyco/blood`
  );
  assert.equal(
    repoMeta.openGraph.images[0].url,
    "/repo/anomalyco/blood/opengraph-image"
  );
  assert.equal(repoMeta.openGraph.images[0].width, 1200);
  assert.equal(repoMeta.openGraph.images[0].height, 630);
  assert.equal(repoMeta.openGraph.images[0].alt, "anomalyco/blood on Githunt");
  assert.equal(
    repoMeta.twitter.images[0],
    "/repo/anomalyco/blood/opengraph-image"
  );
});

test("buildPageMetadata supports robots noindex and truncates long descriptions", () => {
  const longDesc = "A ".repeat(120).trim();
  const meta = buildPageMetadata({
    title: "Missing",
    description: longDesc,
    path: "/repo/foo/bar",
    robots: { index: false, follow: true },
  });
  assert.deepEqual(meta.robots, { index: false, follow: true });
  assert.ok(meta.description.length <= 160);
});

test("serializeJsonLd escapes angle brackets and buildBreadcrumbJsonLd builds absolute URLs", () => {
  const raw = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
  assert.ok(!raw.includes("<"));
  assert.ok(raw.includes("\\u003c/script>"));

  const crumbs = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "Areas", url: "/areas" },
  ]);
  assert.equal(crumbs["@type"], "BreadcrumbList");
  assert.equal(crumbs.itemListElement[0].position, 1);
  assert.equal(crumbs.itemListElement[0].item, `${SITE_URL}/`);
  assert.equal(crumbs.itemListElement[1].position, 2);
  assert.equal(crumbs.itemListElement[1].item, `${SITE_URL}/areas`);
});
