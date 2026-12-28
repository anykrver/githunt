import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  FEATURED_COLLECTION_IDS,
  resolveFeaturedCollections,
  summarizeCollectionCard,
} from "../lib/collections.js";
import {
  buildAlternativesCatalog,
  computeBrowseCounts,
  computeContextualFacets,
  computeSearchRelevance,
  computeWorthRankScore,
  EMPTY_FILTERS,
  filterRepos,
  getAvailableSortOptions,
  getHeroHeadline,
  getSearchSuggestions,
  getSetupWorkflows,
  sortRepos,
} from "../lib/catalogEngine.js";
import {
  calculateHeat,
  calculateTrendingScore,
  computeSimilarRepos,
  computeVitalSigns,
  getAlternativePath,
  getInstallCommands,
  getLatestRepoDate,
  getRepoPath,
  getStarsToday,
  isAiRepo,
  isCreatedWithinDays,
  normalizeRepo,
  safeDecodeURIComponent,
  slugify,
} from "../lib/repos.js";
import {
  buildCatalogSearchParams,
  parseCatalogUrlState,
} from "../lib/urlState.js";

const NOW_MS = Date.parse("2026-12-22T12:00:00Z");

const FIXTURE_REPOS = [
  normalizeRepo({
    repo: "acme/agent-cli",
    line: "Terminal coding agent for developers",
    description: "CLI agent written in Python",
    area: "ai",
    subarea: "agents",
    forms: ["cli"],
    platforms: ["linux", "macos"],
    worksWith: ["openai"],
    tags: ["terminal", "agents"],
    topics: ["python", "cli"],
    alternativeTo: ["Cursor"],
    stars: 400,
    forks: 40,
    language: "Python",
    license: "MIT",
    firstSeen: "2026-12-21",
    createdAt: "2026-10-01T00:00:00Z",
    pushedAt: "2026-12-22T08:00:00Z",
    picks: 3,
    starsThisWeek: 700,
  }),
  normalizeRepo({
    repo: "mega/viral-spike",
    line: "Viral web app with massive stars",
    description: "Hosted web dashboard",
    area: "ai",
    subarea: "llm-tooling",
    forms: ["web-app", "self-hosted"],
    platforms: ["browser", "docker"],
    worksWith: ["postgres"],
    tags: ["dashboard"],
    topics: ["typescript"],
    alternativeTo: ["Notion", "Linear"],
    stars: 20000,
    forks: 120,
    language: "TypeScript",
    license: "Apache-2.0",
    homepage: "https://example.com",
    firstSeen: "2026-06-01",
    createdAt: "2025-01-01T00:00:00Z",
    pushedAt: "2026-12-10T00:00:00Z",
    picks: 1,
    starsThisWeek: 3500,
  }),
  normalizeRepo({
    repo: "indie/tiny-gem",
    line: "Lightweight Rust desktop tool",
    description: "Fast local app",
    area: "dev",
    subarea: "editors",
    forms: ["desktop-app", "library"],
    platforms: ["windows", "macos"],
    worksWith: ["git"],
    tags: ["editor"],
    topics: ["rust"],
    alternativeTo: ["Notion"],
    stars: 250,
    forks: 25,
    language: "Rust",
    license: "Other",
    firstSeen: "2026-12-18",
    createdAt: "2026-11-15T00:00:00Z",
    pushedAt: "2026-12-20T00:00:00Z",
    picks: 5,
    starsThisWeek: 140,
  }),
  normalizeRepo({
    repo: "old/classic-tool",
    line: "Mature open-source powerhouse",
    description: "Widely starred classic",
    area: "infra",
    subarea: "containers",
    forms: ["self-hosted"],
    platforms: ["linux", "docker"],
    worksWith: [],
    tags: ["containers"],
    topics: ["go"],
    alternativeTo: [],
    stars: 120000,
    forks: 18000,
    language: "Go",
    license: "BSL-1.1",
    firstSeen: "2024-01-01",
    createdAt: "2022-01-01T00:00:00Z",
    pushedAt: "2026-12-21T12:00:00Z",
    picks: 2,
    starsThisWeek: 70,
  }),
];

test("every sort option ranks fixtures accurately", () => {
  const byTrending = sortRepos(FIXTURE_REPOS, "trending", {
    referenceNowMs: NOW_MS,
  });
  assert.equal(byTrending[0].repo, "acme/agent-cli");
  assert.ok(
    calculateHeat(byTrending[0].starsThisWeek, byTrending[0].stars) >=
      calculateHeat(byTrending[1].starsThisWeek, byTrending[1].stars)
  );

  const byToday = sortRepos(FIXTURE_REPOS, "stars_today", {
    referenceNowMs: NOW_MS,
  });
  assert.equal(byToday[0].repo, "mega/viral-spike");
  assert.ok(getStarsToday(byToday[0]) >= getStarsToday(byToday[1]));

  const byPicked = sortRepos(FIXTURE_REPOS, "most_picked", {
    referenceNowMs: NOW_MS,
  });
  assert.equal(byPicked[0].repo, "indie/tiny-gem");
  assert.equal(byPicked[0].picks, 5);

  const byStars = sortRepos(FIXTURE_REPOS, "most_stars", {
    referenceNowMs: NOW_MS,
  });
  assert.equal(byStars[0].repo, "old/classic-tool");

  const byNewest = sortRepos(FIXTURE_REPOS, "newest_picks", {
    referenceNowMs: NOW_MS,
  });
  assert.equal(byNewest[0].repo, "acme/agent-cli");
  assert.equal(byNewest[1].repo, "indie/tiny-gem");

  const byUpdated = sortRepos(FIXTURE_REPOS, "recently_updated", {
    referenceNowMs: NOW_MS,
  });
  assert.equal(byUpdated[0].repo, "acme/agent-cli");
  assert.equal(byUpdated[1].repo, "old/classic-tool");

  const byWorth = sortRepos(FIXTURE_REPOS, "worth", {
    referenceNowMs: NOW_MS,
  });
  assert.ok(
    computeWorthRankScore(byWorth[0], NOW_MS) >=
      computeWorthRankScore(byWorth[1], NOW_MS)
  );

  // Recently saved with 0 saves sorts deterministically alphabetically
  const bySavedEmpty = sortRepos(FIXTURE_REPOS, "recently_saved", {
    savedMap: {},
  });
  assert.deepEqual(
    bySavedEmpty.map((r) => r.repo),
    [
      "acme/agent-cli",
      "indie/tiny-gem",
      "mega/viral-spike",
      "old/classic-tool",
    ]
  );

  // Recently saved with saved timestamps puts newest saved first
  const bySavedPopulated = sortRepos(FIXTURE_REPOS, "recently_saved", {
    savedMap: {
      "old/classic-tool": 2000,
      "indie/tiny-gem": 1000,
    },
  });
  assert.equal(bySavedPopulated[0].repo, "old/classic-tool");
  assert.equal(bySavedPopulated[1].repo, "indie/tiny-gem");
});

test("best_match sort activates on search and ranks relevance", () => {
  assert.equal(
    getAvailableSortOptions("").some((o) => o.value === "best_match"),
    false
  );
  assert.equal(
    getAvailableSortOptions("agent").some((o) => o.value === "best_match"),
    true
  );

  const matched = filterRepos(FIXTURE_REPOS, { searchQuery: "agent" });
  const ranked = sortRepos(matched, "best_match", { searchQuery: "agent" });
  assert.equal(ranked[0].repo, "acme/agent-cli");
  assert.ok(
    computeSearchRelevance(ranked[0], "agent") > 0
  );
});

test("subarea, workflow setup, license, and hideAi filters work together", () => {
  const aiAgents = filterRepos(FIXTURE_REPOS, {
    effectiveArea: "ai",
    filters: { ...EMPTY_FILTERS, subarea: "agents" },
  });
  assert.deepEqual(
    aiAgents.map((r) => r.repo),
    ["acme/agent-cli"]
  );

  const noAi = filterRepos(FIXTURE_REPOS, { hideAi: true });
  assert.equal(
    noAi.some((r) => r.area === "ai"),
    false
  );

  assert.ok(getSetupWorkflows(FIXTURE_REPOS[0]).includes("Uses the terminal"));
  assert.ok(getSetupWorkflows(FIXTURE_REPOS[1]).includes("Hosted version"));
  assert.ok(getSetupWorkflows(FIXTURE_REPOS[1]).includes("Runs in a browser"));
  assert.ok(getSetupWorkflows(FIXTURE_REPOS[2]).includes("Install like an app"));
  assert.ok(getSetupWorkflows(FIXTURE_REPOS[3]).includes("Needs a server"));

  const terminalRepos = filterRepos(FIXTURE_REPOS, {
    filters: { ...EMPTY_FILTERS, setup: "Uses the terminal" },
  });
  assert.deepEqual(
    terminalRepos.map((r) => r.repo),
    ["acme/agent-cli"]
  );

  const sourceAvail = filterRepos(FIXTURE_REPOS, {
    filters: { ...EMPTY_FILTERS, license: "Source available" },
  });
  assert.deepEqual(
    sourceAvail.map((r) => r.repo),
    ["old/classic-tool"]
  );
});

test("contextual facets reflect scoped counts accurately", () => {
  const facetsAi = computeContextualFacets(FIXTURE_REPOS, {
    effectiveArea: "ai",
    browseMode: "all",
    filters: EMPTY_FILTERS,
    searchQuery: "",
    referenceNowMs: NOW_MS,
    savedMap: {},
  });

  const pyOption = facetsAi.languages.find((l) => l.value === "Python");
  const rustOption = facetsAi.languages.find((l) => l.value === "Rust");
  assert.equal(pyOption?.count, 1);
  assert.equal(rustOption, undefined);
  assert.equal(facetsAi.subareas.length, 2);

  const browseCounts = computeBrowseCounts(FIXTURE_REPOS, {
    referenceNowMs: NOW_MS,
    savedMap: { "indie/tiny-gem": 100 },
  });
  assert.equal(browseCounts.all, 4);
  assert.equal(browseCounts.hidden_gems, 2);
  assert.equal(browseCounts.saved, 1);
});

test("alternatives catalog groups all commercial products", () => {
  const catalog = buildAlternativesCatalog(FIXTURE_REPOS);
  const notion = catalog.find((p) => p.name === "Notion");
  assert.equal(notion?.count, 2);
  assert.equal(catalog.length, 3);
});

test("hero headline adapts dynamically to active sort", () => {
  assert.match(
    getHeroHeadline({ sortBy: "most_stars", referenceNowMs: NOW_MS }),
    /Most starred/i
  );
  assert.match(
    getHeroHeadline({ sortBy: "trending", referenceNowMs: NOW_MS }),
    /Trending hardest/i
  );
  assert.match(
    getHeroHeadline({
      sortBy: "best_match",
      searchQuery: "vulkan",
      referenceNowMs: NOW_MS,
    }),
    /Best match for "vulkan"/
  );
});

test("URL state round-trips filters, subarea, search, and sort without ?page= and parses legacy ?page= redirects", () => {
  const searchStr = buildCatalogSearchParams({
    pathname: "/area/ai",
    browseMode: "all",
    sortOverride: "most_stars",
    searchQuery: "agent",
    filters: {
      ...EMPTY_FILTERS,
      area: "ai",
      subarea: "agents",
      language: "Python",
      setup: "Uses the terminal",
      alternativeTo: "Cursor",
    },
    activePageSlug: "acme/agent-cli",
  });

  assert.equal(searchStr.includes("page="), false);
  const parsed = parseCatalogUrlState(`?${searchStr}`, "/area/ai");
  assert.equal(parsed.filters.area, "ai");
  assert.equal(parsed.filters.subarea, "agents");
  assert.equal(parsed.filters.language, "Python");
  assert.equal(parsed.filters.setup, "Uses the terminal");
  assert.equal(parsed.filters.alternativeTo, "Cursor");
  assert.equal(parsed.sortOverride, "most_stars");
  assert.equal(parsed.searchQuery, "agent");
  assert.equal(parsed.activePageSlug, null);

  const altSearchStr = buildCatalogSearchParams({
    pathname: "/alternatives/Notion",
    browseMode: "alternatives",
    sortOverride: null,
    searchQuery: "",
    filters: { ...EMPTY_FILTERS, alternativeTo: "Notion" },
    activePageSlug: "",
  });
  assert.equal(altSearchStr, "");

  const legacyParsed = parseCatalogUrlState("?page=acme%2Fagent-cli&alt=Cursor", "/");
  assert.equal(legacyParsed.activePageSlug, "acme/agent-cli");
  assert.equal(legacyParsed.filters.alternativeTo, "Cursor");
});

test("route path helpers, install commands, and real vital signs compute without synthetic data", () => {
  assert.equal(getRepoPath("walidboulanouar/freefall"), "/repo/walidboulanouar/freefall");
  assert.equal(getRepoPath("invalid"), "/");
  assert.equal(getAlternativePath("Obsidian"), "/alternatives/Obsidian");
  assert.equal(getAlternativePath("A/B Tool"), "/alternatives/A%2FB%20Tool");
  assert.equal(getAlternativePath(""), "/alternatives");

  const pyInstall = getInstallCommands("acme/agent-cli", "Python");
  assert.equal(pyInstall.recommended, "pip");
  assert.match(pyInstall.commands.pip.command, /^pip install git\+/);

  const tsInstall = getInstallCommands("acme/web-app", "TypeScript");
  assert.equal(tsInstall.recommended, "npx");

  const rustInstall = getInstallCommands("acme/fast-cli", "Rust");
  assert.equal(rustInstall.recommended, "cargo");

  const goInstall = getInstallCommands("acme/go-srv", "Go");
  assert.equal(goInstall.recommended, "git");

  const vitals = computeVitalSigns(FIXTURE_REPOS[0], FIXTURE_REPOS);
  assert.equal(typeof vitals.subareaRank, "number");
  assert.equal(typeof vitals.subareaTotal, "number");
  assert.ok(vitals.momentumPct >= 4 && vitals.momentumPct <= 100);
  assert.ok(Array.isArray(vitals.topPeers) && vitals.topPeers.length >= 1);
  assert.equal("bars" in vitals, false);
  assert.equal("commits12w" in vitals, false);
  assert.equal("issueHealthPct" in vitals, false);
});

test("daily momentum fields, trending_score ordering, and 90-day new_week filter work accurately", () => {
  const sample = normalizeRepo({
    repo: "demo/fast-mover",
    stars: 900,
    stars_today: 45,
    stars_week: 210,
    created_at: "2026-11-10T00:00:00Z",
    trending_score: 10.9109,
    rank: 2,
    prev_rank: 6,
    rank_delta: 4,
  });
  assert.equal(getStarsToday(sample), 45);
  assert.equal(sample.starsThisWeek, 210);
  assert.equal(sample.createdAt, "2026-11-10T00:00:00Z");
  assert.equal(calculateTrendingScore(sample), 10.9109);
  assert.equal(sample.rank, 2);
  assert.equal(sample.prevRank, 6);
  assert.equal(sample.rankDelta, 4);
  assert.equal(isCreatedWithinDays(sample, 90, NOW_MS), true);

  const newWeekRepos = filterRepos(FIXTURE_REPOS, {
    browseMode: "new_week",
    referenceNowMs: NOW_MS,
  });
  assert.deepEqual(
    newWeekRepos.map((r) => r.repo),
    ["acme/agent-cli", "indie/tiny-gem"]
  );
});

test("real public/data/repos.json sorts and contextual facets stay consistent", () => {
  const dataPath = path.join(process.cwd(), "public", "data", "repos.json");
  const raw = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
  const rawList = Array.isArray(raw) ? raw : raw.repos;
  assert.ok(rawList.length > 0);
  assert.ok("trending_score" in rawList[0]);
  assert.ok("rank" in rawList[0]);
  assert.ok("rank_delta" in rawList[0]);
  assert.ok("stars_today" in rawList[0]);
  assert.ok("stars_week" in rawList[0]);

  const list = rawList.map(normalizeRepo);

  const aiPython = filterRepos(list, {
    effectiveArea: "ai",
    browseMode: "all",
    filters: { ...EMPTY_FILTERS, language: "Python" },
    searchQuery: "",
    referenceNowMs: NOW_MS,
    savedMap: {},
  });
  assert.ok(aiPython.length > 0 && aiPython.length < list.length);

  const aiFacets = computeContextualFacets(list, {
    effectiveArea: "ai",
    browseMode: "all",
    filters: EMPTY_FILTERS,
    searchQuery: "",
    referenceNowMs: NOW_MS,
    savedMap: {},
  });
  const pyInAi = aiFacets.languages.find((l) => l.value === "Python");
  assert.equal(pyInAi?.count, aiPython.length);

  const worthSorted = sortRepos(aiPython, "worth", { referenceNowMs: NOW_MS });
  const trendSorted = sortRepos(aiPython, "trending", {
    referenceNowMs: NOW_MS,
  });
  assert.equal(worthSorted.length, trendSorted.length);
  assert.ok(
    calculateTrendingScore(trendSorted[0]) >=
      calculateTrendingScore(trendSorted[1])
  );
});

test("computeSimilarRepos aligns with Starwire similarity ranking", () => {
  const dataPath = path.join(process.cwd(), "public", "data", "repos.json");
  const raw = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
  const rawList = Array.isArray(raw) ? raw : raw.repos;
  const list = rawList.map(normalizeRepo);

  const target = list.find(
    (r) => r.repo.toLowerCase() === "kalil0321/reverse-api-engineer"
  );
  assert.ok(target);

  const similar = computeSimilarRepos(target, list, { limit: 6 });
  assert.deepEqual(
    similar.map((r) => r.repo),
    [
      "hoppscotch/hoppscotch",
      "strapi/strapi",
      "iii-hq/iii",
      "scalar/scalar",
      "hotheadhacker/no-as-a-service",
      "tt-a1i/archify",
    ]
  );

  // Excludes unrelated top-level areas and respects hideAi
  const aiTarget = normalizeRepo({
    repo: "demo/ai-target",
    area: "ai",
    subarea: "agents",
    tags: ["agents"],
    stars: 500,
  });
  const aiPeer = normalizeRepo({
    repo: "demo/ai-peer",
    area: "ai",
    subarea: "agents",
    tags: ["agents"],
    stars: 1000,
  });
  const devPeer = normalizeRepo({
    repo: "demo/dev-peer",
    area: "dev",
    subarea: "apis",
    tags: ["agents"],
    stars: 10000,
  });
  assert.deepEqual(
    computeSimilarRepos(aiTarget, [aiTarget, aiPeer, devPeer]).map((r) => r.repo),
    ["demo/ai-peer"]
  );
  assert.deepEqual(
    computeSimilarRepos(aiTarget, [aiTarget, aiPeer, devPeer], {
      hideAi: true,
    }),
    []
  );
});

test("resolveFeaturedCollections resolves For solopreneurs and For designers stacks cleanly", () => {
  const realPath = path.join(process.cwd(), "public", "data", "repos.json");
  const raw = JSON.parse(fs.readFileSync(realPath, "utf-8"));
  const repos = (Array.isArray(raw) ? raw : raw.repos).map(normalizeRepo);

  const featured = resolveFeaturedCollections(repos);
  assert.equal(featured.length, FEATURED_COLLECTION_IDS.length);
  assert.equal(featured[0].id, "solopreneurs");
  assert.equal(featured[0].title, "For solopreneurs");
  assert.equal(featured[1].id, "designers");
  assert.equal(featured[1].title, "For designers");

  for (const col of featured) {
    assert.ok(col.picks.length > 0, `${col.id} should resolve picks`);
    const seen = new Set();
    for (const pick of col.picks) {
      const slug = pick.repo.repo.toLowerCase();
      assert.equal(seen.has(slug), false, `duplicate repo ${slug} in ${col.id}`);
      seen.add(slug);
    }

    const summary = summarizeCollectionCard(col);
    assert.equal(summary.id, col.id);
    assert.equal(summary.toolsCount, col.picks.length);
    assert.ok(summary.replacedTotal > 0);
    assert.ok(summary.replacedPreview.length > 0);
    assert.ok(summary.previewRepos.length > 0 && summary.previewRepos.length <= 4);
  }
});

test("shared helpers handle malformed URI encoding, slugs, AI checks, latest date, and search suggestions", () => {
  assert.equal(safeDecodeURIComponent("hello%20world"), "hello world");
  assert.equal(safeDecodeURIComponent("%E0%A4%A"), "%E0%A4%A");
  assert.equal(slugify("Claude Code / Pro!"), "claude-code-pro");
  assert.equal(isAiRepo({ area: "AI" }), true);
  assert.equal(isAiRepo({ area: "dev" }), false);
  assert.equal(getLatestRepoDate(FIXTURE_REPOS), "2026-12-22");
  assert.equal(getLatestRepoDate([]), null);

  const alternativesCatalog = buildAlternativesCatalog(FIXTURE_REPOS);
  const defaultResults = getSearchSuggestions({
    query: "",
    repos: FIXTURE_REPOS,
    alternativesCatalog,
    idPrefix: "modal",
    includeDefaultAlts: true,
    defaultAltLimit: 2,
  });
  assert.equal(defaultResults.isEmpty, true);
  assert.equal(defaultResults.alternatives.length, 2);
  assert.equal(defaultResults.repos.length, 0);

  const matched = getSearchSuggestions({
    query: "notion",
    repos: FIXTURE_REPOS,
    alternativesCatalog,
    idPrefix: "home",
  });
  assert.equal(matched.isEmpty, false);
  assert.equal(matched.alternatives[0].label, "Notion");
  assert.equal(matched.alternatives[0].id, "home-alt-notion");
  assert.ok(matched.repos.length >= 1);
  assert.equal(matched.flat.length, matched.alternatives.length + matched.repos.length);
});
