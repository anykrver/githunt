import {
  calculateHeat,
  calculateTrendingScore,
  evaluateSignals,
  formatAreaLabel,
  getAlternativePath,
  getAreaMeta,
  getLicenseBucket,
  getRepoPath,
  getStarsToday,
  isAiRepo,
  isCreatedWithinDays,
  slugify,
  SORT_OPTIONS,
  splitRepoName,
} from "./repos.js";

export const BEST_MATCH_OPTION = { value: "best_match", label: "Best match" };

export const SETUP_WORKFLOW_OPTIONS = [
  "Install like an app",
  "Hosted version",
  "Runs in a browser",
  "Uses the terminal",
  "Needs a server",
  "For developers",
];

const DEVELOPER_FORMS = new Set([
  "library",
  "mcp-server",
  "agent-skill",
  "template",
  "model",
  "reference",
  "sdk",
  "framework",
  "api",
]);

export const EMPTY_FILTERS = {
  form: "",
  platform: "",
  worksWith: "",
  theme: "",
  license: "",
  setup: "",
  language: "",
  area: "",
  subarea: "",
  alternativeTo: "",
};

export function getAvailableSortOptions(searchQuery = "") {
  return String(searchQuery || "").trim()
    ? [...SORT_OPTIONS, BEST_MATCH_OPTION]
    : SORT_OPTIONS;
}

export function getSetupWorkflows(repo) {
  const forms = repo?.forms || [];
  const platforms = repo?.platforms || [];
  const tags = repo?.tags || [];
  const matches = [];

  if (forms.includes("desktop-app") || forms.includes("mobile-app")) {
    matches.push("Install like an app");
  }
  if (Boolean(repo?.homepage) || forms.includes("web-app")) {
    matches.push("Hosted version");
  }
  if (
    forms.includes("web-app") ||
    forms.includes("extension") ||
    platforms.includes("browser")
  ) {
    matches.push("Runs in a browser");
  }
  if (
    forms.includes("cli") ||
    tags.includes("terminal") ||
    tags.includes("cli")
  ) {
    matches.push("Uses the terminal");
  }
  if (forms.includes("self-hosted") || platforms.includes("docker")) {
    matches.push("Needs a server");
  }
  if (
    forms.some((f) => DEVELOPER_FORMS.has(f)) ||
    (repo?.area || "").toLowerCase() === "dev"
  ) {
    matches.push("For developers");
  }

  return matches;
}

const BROWSE_MODE_PREDICATES = {
  trending: (repo) =>
    calculateTrendingScore(repo) > 0 ||
    repo.starsThisWeek >= 50 ||
    Boolean(repo.trending),
  hidden_gems: (repo) => repo.stars < 1000 && repo.starsThisWeek > 0,
  new_week: (repo, { referenceNowMs }) =>
    isCreatedWithinDays(repo, 90, referenceNowMs),
  multi_picked: (repo) => repo.picks > 1,
  alternatives: (repo) => (repo.alternativeTo || []).length > 0,
  collections: (repo) => repo.stars >= 100 && repo.picks > 1,
  saved: (repo, { savedMap }) => Boolean(savedMap[repo.repo]),
};

export function matchesBrowseMode(
  repo,
  browseMode,
  { referenceNowMs = Date.now(), savedMap = {} } = {}
) {
  if (!browseMode || browseMode === "all") return true;
  const predicate = BROWSE_MODE_PREDICATES[browseMode];
  return predicate ? predicate(repo, { referenceNowMs, savedMap }) : true;
}

export function matchesSearchQuery(repo, rawQuery) {
  const query = String(rawQuery || "").trim().toLowerCase();
  if (!query) return true;

  return (
    repo.repo.toLowerCase().includes(query) ||
    (repo.line || "").toLowerCase().includes(query) ||
    (repo.description || "").toLowerCase().includes(query) ||
    (repo.language || "").toLowerCase().includes(query) ||
    (repo.area || "").toLowerCase().includes(query) ||
    (repo.subarea || "").toLowerCase().includes(query) ||
    (repo.forms || []).some((f) => f.toLowerCase().includes(query)) ||
    (repo.platforms || []).some((p) => p.toLowerCase().includes(query)) ||
    (repo.worksWith || []).some((w) => w.toLowerCase().includes(query)) ||
    (repo.tags || []).some((t) => t.toLowerCase().includes(query)) ||
    (repo.topics || []).some((t) => t.toLowerCase().includes(query)) ||
    (repo.alternativeTo || []).some((a) => a.toLowerCase().includes(query))
  );
}

export function matchesFacetFilters(
  repo,
  filters = EMPTY_FILTERS,
  omitKey = null
) {
  if (omitKey !== "subarea" && filters.subarea) {
    if ((repo.subarea || "").toLowerCase() !== filters.subarea.toLowerCase()) {
      return false;
    }
  }
  if (omitKey !== "form" && filters.form) {
    if (!(repo.forms || []).includes(filters.form)) return false;
  }
  if (omitKey !== "platform" && filters.platform) {
    if (!(repo.platforms || []).includes(filters.platform)) return false;
  }
  if (omitKey !== "worksWith" && filters.worksWith) {
    if (!(repo.worksWith || []).includes(filters.worksWith)) return false;
  }
  if (omitKey !== "theme" && filters.theme) {
    const hasTheme =
      (repo.tags || []).includes(filters.theme) ||
      (repo.topics || []).includes(filters.theme);
    if (!hasTheme) return false;
  }
  if (omitKey !== "license" && filters.license) {
    if (getLicenseBucket(repo.license) !== filters.license) return false;
  }
  if (omitKey !== "setup" && filters.setup) {
    if (!getSetupWorkflows(repo).includes(filters.setup)) return false;
  }
  if (omitKey !== "language" && filters.language) {
    if (repo.language !== filters.language) return false;
  }
  if (omitKey !== "alternativeTo" && filters.alternativeTo) {
    const target = filters.alternativeTo.toLowerCase();
    const matchesAlt = (repo.alternativeTo || []).some(
      (a) => a.toLowerCase() === target
    );
    if (!matchesAlt) return false;
  }
  return true;
}

export function filterRepos(
  repos,
  {
    hideAi = false,
    effectiveArea = null,
    browseMode = "all",
    filters = EMPTY_FILTERS,
    searchQuery = "",
    referenceNowMs = Date.now(),
    savedMap = {},
  } = {},
  omitFacetKey = null
) {
  const areaLower = effectiveArea ? effectiveArea.toLowerCase() : null;

  return repos.filter((item) => {
    if (hideAi && isAiRepo(item)) return false;
    if (areaLower && (item.area || "").toLowerCase() !== areaLower) {
      return false;
    }
    if (!matchesBrowseMode(item, browseMode, { referenceNowMs, savedMap })) {
      return false;
    }
    if (!matchesFacetFilters(item, filters, omitFacetKey)) return false;
    if (!matchesSearchQuery(item, searchQuery)) return false;
    return true;
  });
}

export function computeWorthRankScore(repo, nowMs = Date.now()) {
  const stars = Math.max(0, Number(repo?.stars) || 0);
  const starsThisWeek = Number(repo?.starsThisWeek) || 0;
  const dailyPace = starsThisWeek / 7 / Math.sqrt(stars + 100);
  const { multiplier } = evaluateSignals(repo, nowMs);

  if (dailyPace <= 0) return dailyPace;

  // Freshness boost differentiates "Worth a look" from raw weekly "Trending"
  const MS_PER_DAY = 1000 * 60 * 60 * 24;
  const seenTs = repo?.firstSeen ? Date.parse(repo.firstSeen) : NaN;
  const daysSinceSeen = Number.isNaN(seenTs)
    ? 45
    : Math.max(0, (nowMs - seenTs) / MS_PER_DAY);
  const recencyLift = 1 / Math.pow(daysSinceSeen + 4, 0.32);
  const picksBonus = 1 + Math.min(0.6, Math.max(0, (repo?.picks || 1) - 1) * 0.15);

  return dailyPace * multiplier * recencyLift * picksBonus;
}

export function computeSearchRelevance(repo, rawQuery) {
  const q = String(rawQuery || "").trim().toLowerCase();
  if (!q) return 0;

  const full = repo.repo.toLowerCase();
  const name = full.includes("/") ? full.split("/")[1] : full;
  let score = 0;

  if (full === q || name === q) score += 120;
  else if (name.startsWith(q) || full.startsWith(q)) score += 75;
  else if (full.includes(q)) score += 45;

  const tagsAndTopics = [...(repo.tags || []), ...(repo.topics || [])];
  if (tagsAndTopics.some((t) => t.toLowerCase() === q)) score += 40;
  else if (tagsAndTopics.some((t) => t.toLowerCase().includes(q))) score += 22;

  if (repo.language && repo.language.toLowerCase() === q) score += 30;
  else if (repo.language && repo.language.toLowerCase().includes(q)) score += 14;

  if ((repo.line || "").toLowerCase().includes(q)) score += 20;
  if ((repo.description || "").toLowerCase().includes(q)) score += 14;
  if ((repo.area || "").toLowerCase() === q) score += 16;
  if ((repo.subarea || "").toLowerCase().includes(q)) score += 12;
  if (
    (repo.alternativeTo || []).some((a) => a.toLowerCase().includes(q))
  ) {
    score += 24;
  }

  return score;
}

export function sortRepos(
  repos,
  sortBy = "trending",
  { searchQuery = "", referenceNowMs = Date.now(), savedMap = {} } = {}
) {
  const sorted = [...repos];

  if (sortBy === "best_match" && searchQuery.trim()) {
    sorted.sort((a, b) => {
      const scoreDiff =
        computeSearchRelevance(b, searchQuery) -
        computeSearchRelevance(a, searchQuery);
      if (scoreDiff !== 0) return scoreDiff;
      const heatDiff =
        calculateHeat(b.starsThisWeek, b.stars) -
        calculateHeat(a.starsThisWeek, a.stars);
      if (heatDiff !== 0) return heatDiff;
      return b.stars - a.stars;
    });
    return sorted;
  }

  if (sortBy === "stars_today") {
    sorted.sort(
      (a, b) =>
        getStarsToday(b) - getStarsToday(a) ||
        b.starsThisWeek - a.starsThisWeek ||
        calculateHeat(b.starsThisWeek, b.stars) -
          calculateHeat(a.starsThisWeek, a.stars) ||
        b.stars - a.stars
    );
    return sorted;
  }

  if (sortBy === "most_picked") {
    sorted.sort(
      (a, b) =>
        b.picks - a.picks ||
        b.stars - a.stars ||
        calculateHeat(b.starsThisWeek, b.stars) -
          calculateHeat(a.starsThisWeek, a.stars)
    );
    return sorted;
  }

  if (sortBy === "trending") {
    sorted.sort(
      (a, b) =>
        calculateTrendingScore(b) - calculateTrendingScore(a) ||
        (a.rank ?? Infinity) - (b.rank ?? Infinity) ||
        getStarsToday(b) - getStarsToday(a) ||
        b.starsThisWeek - a.starsThisWeek ||
        b.stars - a.stars
    );
    return sorted;
  }

  if (sortBy === "most_stars") {
    sorted.sort(
      (a, b) =>
        b.stars - a.stars ||
        b.starsThisWeek - a.starsThisWeek ||
        a.repo.localeCompare(b.repo)
    );
    return sorted;
  }

  if (sortBy === "newest_picks") {
    sorted.sort((a, b) => {
      const seenB = b.firstSeen || "";
      const seenA = a.firstSeen || "";
      if (seenB !== seenA) return seenB.localeCompare(seenA);
      const createdB = b.createdAt || "";
      const createdA = a.createdAt || "";
      if (createdB !== createdA) return createdB.localeCompare(createdA);
      return (
        calculateHeat(b.starsThisWeek, b.stars) -
        calculateHeat(a.starsThisWeek, a.stars)
      );
    });
    return sorted;
  }

  if (sortBy === "recently_updated") {
    sorted.sort(
      (a, b) =>
        (b.pushedAt || "").localeCompare(a.pushedAt || "") ||
        b.stars - a.stars
    );
    return sorted;
  }

  if (sortBy === "recently_saved") {
    sorted.sort((a, b) => {
      const savedDiff = (savedMap[b.repo] || 0) - (savedMap[a.repo] || 0);
      if (savedDiff !== 0) return savedDiff;
      return a.repo.toLowerCase().localeCompare(b.repo.toLowerCase());
    });
    return sorted;
  }

  sorted.sort(
    (a, b) =>
      computeWorthRankScore(b, referenceNowMs) -
        computeWorthRankScore(a, referenceNowMs) ||
      b.starsThisWeek - a.starsThisWeek
  );
  return sorted;
}

function collectFacetCounts(items, extractor, selectedValue = "") {
  const map = new Map();
  for (const item of items) {
    const seenInItem = new Set();
    for (const val of extractor(item)) {
      if (!val || seenInItem.has(val)) continue;
      seenInItem.add(val);
      map.set(val, (map.get(val) || 0) + 1);
    }
  }
  if (selectedValue && !map.has(selectedValue)) {
    map.set(selectedValue, 0);
  }
  return Array.from(map.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

export function computeAreaCounts(repos, { hideAi = false } = {}) {
  const map = new Map();
  for (const item of repos) {
    if (!item.area) continue;
    if (hideAi && isAiRepo(item)) continue;
    map.set(item.area, (map.get(item.area) || 0) + 1);
  }
  return Array.from(map.entries())
    .map(([value, count]) => {
      const meta = getAreaMeta(value);
      return {
        value,
        count,
        label: meta.label,
        emoji: meta.emoji,
        order: meta.order,
      };
    })
    .sort((a, b) => a.order - b.order || b.count - a.count);
}

export function computeContextualFacets(repos, state) {
  const filters = state.filters || EMPTY_FILTERS;

  const forForm = filterRepos(repos, state, "form");
  const forPlatform = filterRepos(repos, state, "platform");
  const forWorksWith = filterRepos(repos, state, "worksWith");
  const forTheme = filterRepos(repos, state, "theme");
  const forLanguage = filterRepos(repos, state, "language");
  const forLicense = filterRepos(repos, state, "license");
  const forSetup = filterRepos(repos, state, "setup");
  const forSubarea = state.effectiveArea
    ? filterRepos(repos, state, "subarea")
    : [];

  const setupMap = new Map();
  for (const opt of SETUP_WORKFLOW_OPTIONS) {
    setupMap.set(opt, 0);
  }
  for (const r of forSetup) {
    for (const s of getSetupWorkflows(r)) {
      setupMap.set(s, (setupMap.get(s) || 0) + 1);
    }
  }
  if (filters.setup && !setupMap.has(filters.setup)) {
    setupMap.set(filters.setup, 0);
  }

  return {
    areas: computeAreaCounts(repos, { hideAi: state.hideAi }),
    subareas: state.effectiveArea
      ? collectFacetCounts(
          forSubarea,
          (r) => (r.subarea ? [r.subarea] : []),
          filters.subarea
        )
      : [],
    forms: collectFacetCounts(forForm, (r) => r.forms || [], filters.form),
    platforms: collectFacetCounts(
      forPlatform,
      (r) => r.platforms || [],
      filters.platform
    ),
    worksWith: collectFacetCounts(
      forWorksWith,
      (r) => r.worksWith || [],
      filters.worksWith
    ),
    themes: collectFacetCounts(
      forTheme,
      (r) => [...(r.tags || []), ...(r.topics || [])],
      filters.theme
    ).slice(0, 60),
    languages: collectFacetCounts(
      forLanguage,
      (r) => (r.language ? [r.language] : []),
      filters.language
    ).slice(0, 50),
    licenses: collectFacetCounts(
      forLicense,
      (r) => [getLicenseBucket(r.license)],
      filters.license
    ),
    setups: Array.from(setupMap.entries())
      .filter(([, count]) => count > 0 || filters.setup)
      .map(([value, count]) => ({ value, count })),
  };
}

export function computeBrowseCounts(
  repos,
  { hideAi = false, savedMap = {}, referenceNowMs = Date.now() } = {}
) {
  const ctx = { referenceNowMs, savedMap };
  const counts = {
    all: 0,
    trending: 0,
    hidden_gems: 0,
    new_week: 0,
    multi_picked: 0,
    alternatives: 0,
    collections: 0,
    saved: 0,
  };

  for (const r of repos) {
    if (hideAi && isAiRepo(r)) continue;
    counts.all += 1;
    if (BROWSE_MODE_PREDICATES.trending(r, ctx)) counts.trending += 1;
    if (BROWSE_MODE_PREDICATES.hidden_gems(r, ctx)) counts.hidden_gems += 1;
    if (BROWSE_MODE_PREDICATES.new_week(r, ctx)) counts.new_week += 1;
    if (BROWSE_MODE_PREDICATES.multi_picked(r, ctx)) counts.multi_picked += 1;
    if (BROWSE_MODE_PREDICATES.alternatives(r, ctx)) counts.alternatives += 1;
    if (BROWSE_MODE_PREDICATES.collections(r, ctx)) counts.collections += 1;
    if (BROWSE_MODE_PREDICATES.saved(r, ctx)) counts.saved += 1;
  }

  return counts;
}

export function buildAlternativesCatalog(repos, { hideAi = false } = {}) {
  const byProduct = new Map();

  for (const r of repos) {
    if (hideAi && isAiRepo(r)) continue;
    for (const rawProd of r.alternativeTo || []) {
      const key = String(rawProd || "").trim();
      if (!key) continue;
      const lowerKey = key.toLowerCase();
      if (!byProduct.has(lowerKey)) {
        byProduct.set(lowerKey, {
          name: key,
          repos: [],
          areas: new Map(),
        });
      }
      const entry = byProduct.get(lowerKey);
      entry.repos.push(r);
      if (r.area) {
        entry.areas.set(r.area, (entry.areas.get(r.area) || 0) + 1);
      }
    }
  }

  return Array.from(byProduct.values())
    .map((entry) => {
      const sortedRepos = [...entry.repos].sort(
        (a, b) =>
          calculateHeat(b.starsThisWeek, b.stars) -
            calculateHeat(a.starsThisWeek, a.stars) || b.stars - a.stars
      );
      const topAreaEntry = Array.from(entry.areas.entries()).sort(
        (a, b) => b[1] - a[1]
      )[0];
      const primaryArea = topAreaEntry ? topAreaEntry[0] : "other";
      return {
        name: entry.name,
        count: sortedRepos.length,
        primaryArea,
        primaryAreaLabel: formatAreaLabel(primaryArea),
        repos: sortedRepos,
      };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/**
 * Build grouped instant-search suggestions shared by HomeHero and SearchModal.
 */
export function getSearchSuggestions({
  query = "",
  repos = [],
  alternativesCatalog = [],
  altLimit = 3,
  repoLimit = 4,
  idPrefix = "search",
  includeDefaultAlts = false,
  defaultAltLimit = 6,
} = {}) {
  const trimmed = String(query || "").trim().toLowerCase();

  if (!trimmed) {
    if (!includeDefaultAlts) {
      return { alternatives: [], repos: [], flat: [], isEmpty: true };
    }
    const quickAlts = alternativesCatalog.slice(0, defaultAltLimit).map((item) => ({
      kind: "alternative",
      id: `${idPrefix}-alt-${slugify(item.name)}`,
      label: item.name,
      meta: `${item.count || 0} ${item.count === 1 ? "repo" : "repos"}`,
      href: getAlternativePath(item.name),
    }));
    return { alternatives: quickAlts, repos: [], flat: quickAlts, isEmpty: true };
  }

  const matchingAlts = alternativesCatalog
    .filter((item) => item?.name?.toLowerCase().includes(trimmed))
    .slice(0, altLimit)
    .map((item) => ({
      kind: "alternative",
      id: `${idPrefix}-alt-${slugify(item.name)}`,
      label: item.name,
      meta: `${item.count || 0} ${item.count === 1 ? "alternative" : "alternatives"}`,
      href: getAlternativePath(item.name),
    }));

  const matchingRepos = repos
    .filter(
      (r) =>
        r.repo.toLowerCase().includes(trimmed) ||
        (r.line || "").toLowerCase().includes(trimmed) ||
        (r.alternativeTo || []).some((a) => a.toLowerCase().includes(trimmed)) ||
        (r.language || "").toLowerCase().includes(trimmed)
    )
    .slice(0, repoLimit)
    .map((r) => {
      const { owner, name } = splitRepoName(r.repo);
      return {
        kind: "repo",
        id: `${idPrefix}-repo-${slugify(r.repo)}`,
        label: name,
        owner,
        ownerId: r.ownerId,
        fullRepo: r.repo,
        line: r.line || r.description || "",
        stars: r.stars || 0,
        href: getRepoPath(r.repo),
      };
    });

  return {
    alternatives: matchingAlts,
    repos: matchingRepos,
    flat: [...matchingAlts, ...matchingRepos],
    isEmpty: false,
  };
}

export function getHeroHeadline({
  sortBy = "worth",
  searchQuery = "",
  referenceNowMs = Date.now(),
  hasSavedRepos = false,
}) {
  let yesterdayLabel = "yesterday";
  try {
    const d = new Date(referenceNowMs - 24 * 60 * 60 * 1000);
    yesterdayLabel = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(d);
  } catch {
    yesterdayLabel = "yesterday";
  }

  switch (sortBy) {
    case "best_match":
      return searchQuery.trim()
        ? `Best match for "${searchQuery.trim()}"`
        : "Best match";
    case "stars_today":
      return `Biggest mover on ${yesterdayLabel}`;
    case "most_picked":
      return "Picked most often across sources";
    case "trending":
      return "Trending hardest by daily momentum";
    case "most_stars":
      return "Most starred repository";
    case "newest_picks":
      return "Newest pick in the catalog";
    case "recently_updated":
      return "Most recently updated";
    case "recently_saved":
      return hasSavedRepos
        ? "Your latest save"
        : "Alphabetical (no saved repos yet)";
    case "worth":
    default:
      return `Most worth a look on ${yesterdayLabel}`;
  }
}
