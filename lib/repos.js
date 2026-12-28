export const LOCAL_DATA_URL = "/data/repos.json";
export const SOURCE_DATA_URL =
  "https://raw.githubusercontent.com/boffti/starwire/main/data/repos.json";
export const DEFAULT_REFERENCE_DATE_ISO = "2026-12-22T00:00:00Z";

export const SORT_OPTIONS = [
  { value: "trending", label: "Momentum" },
  { value: "most_stars", label: "Most Stars" },
  { value: "newest_picks", label: "Newest" },
];

export const LICENSE_BUCKETS = [
  "Open source",
  "Source available",
  "Custom license",
  "No license",
];

export const SETUP_EFFORTS = ["Quick", "Moderate", "Hands-on"];

export const AREA_META = {
  ai: { label: "AI & agents", emoji: "🤖", order: 1 },
  dev: { label: "Developer tools", emoji: "🛠️", order: 2 },
  media: { label: "Media & design", emoji: "🎨", order: 3 },
  system: { label: "System & desktop", emoji: "💻", order: 4 },
  productivity: { label: "Productivity", emoji: "📝", order: 5 },
  security: { label: "Security & privacy", emoji: "🔒", order: 6 },
  infra: { label: "Infrastructure & DevOps", emoji: "☁️", order: 7 },
  web: { label: "Web & frontend", emoji: "🌐", order: 8 },
  hardware: { label: "Hardware & IoT", emoji: "🔌", order: 9 },
  data: { label: "Data", emoji: "📊", order: 10 },
  games: { label: "Games", emoji: "🎮", order: 11 },
  learning: { label: "Learning & reference", emoji: "📚", order: 12 },
  science: { label: "Science", emoji: "🔬", order: 13 },
  finance: { label: "Finance", emoji: "💳", order: 14 },
  communication: { label: "Communication", emoji: "💬", order: 15 },
};

const LANGUAGE_COLORS = {
  Python: "#3572A5",
  TypeScript: "#3178C6",
  JavaScript: "#eab308",
  Rust: "#dea584",
  Go: "#00ADD8",
  "C++": "#f34b7d",
  C: "#555555",
  Swift: "#F05138",
  "C#": "#178600",
  Kotlin: "#A97BFF",
  Java: "#b07219",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Shell: "#89e051",
  PHP: "#4F5D95",
  Ruby: "#701516",
  Dart: "#00B4AB",
  Zig: "#ec915c",
  Svelte: "#ff3e00",
  Vue: "#41b883",
};

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Safely decode a URI component without throwing on malformed percent-encoding.
 *
 * @param {string} value
 * @returns {string}
 */
export function safeDecodeURIComponent(value) {
  const raw = String(value ?? "");
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/**
 * Convert an arbitrary string into a URL/DOM-safe lowercase slug.
 *
 * @param {string} value
 * @returns {string}
 */
export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Check whether a repository belongs to the AI area.
 *
 * @param {{ area?: string | null } | null | undefined} repo
 * @returns {boolean}
 */
export function isAiRepo(repo) {
  return String(repo?.area || "").toLowerCase() === "ai";
}

/**
 * Find the latest YYYY-MM-DD date across a repository list using pushedAt or firstSeen.
 *
 * @param {Array<{ pushedAt?: string | null, firstSeen?: string | null }>} repos
 * @returns {string | null}
 */
export function getLatestRepoDate(repos) {
  let maxDate = "";
  for (const r of repos || []) {
    const d = (r?.pushedAt || r?.firstSeen || "").slice(0, 10);
    if (d > maxDate) maxDate = d;
  }
  return maxDate || null;
}

/**
 * @typedef {Object} NormalizedRepo
 * @property {string} repo
 * @property {number | null} id
 * @property {number | null} ownerId
 * @property {string} line
 * @property {string} description
 * @property {string | null} area
 * @property {string | null} subarea
 * @property {string | null} category
 * @property {string[]} forms
 * @property {string[]} platforms
 * @property {string[]} worksWith
 * @property {string[]} tags
 * @property {string[]} alternativeTo
 * @property {string[]} topics
 * @property {number} stars
 * @property {number} forks
 * @property {string | null} language
 * @property {string | null} license
 * @property {string | null} homepage
 * @property {string | null} createdAt
 * @property {string | null} pushedAt
 * @property {string | null} firstSeen
 * @property {number} picks
 * @property {number | null} starsToday
 * @property {number} starsThisWeek
 * @property {number} trendingScore
 * @property {number | null} rank
 * @property {number | null} prevRank
 * @property {number} rankDelta
 * @property {boolean} trending
 * @property {number | null} starsWhenPicked
 * @property {string | null} lastVerified
 * @property {Record<string, any> | null} breakdown
 */

export function toInt(value, fallback = 0) {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function toOptInt(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function toStrList(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item || "").trim()).filter(Boolean);
}

function extractLicense(raw) {
  const lic = raw?.license;
  if (lic && typeof lic === "object") {
    return lic.spdx_id || lic.name || lic.key || null;
  }
  if (typeof lic === "string" && lic.trim()) {
    return lic.trim();
  }
  return null;
}

export function extractReposList(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    if (Array.isArray(payload.repos)) return payload.repos;
    const firstList = Object.values(payload).find((val) => Array.isArray(val));
    if (Array.isArray(firstList)) return firstList;
  }
  return [];
}

export function normalizeRepo(raw) {
  const stars = toInt(raw?.stars ?? raw?.stargazers_count, 0);
  const starsThisWeek = toInt(
    raw?.starsThisWeek ?? raw?.stars_week ?? raw?.stars_7d,
    0
  );
  const starsToday = toOptInt(raw?.stars_today ?? raw?.starsToday);
  const forks = toInt(raw?.forks ?? raw?.forks_count, 0);
  const repoSlug = String(raw?.repo || raw?.full_name || "").trim();
  const line = String(raw?.line || "").trim();
  const description = String(raw?.description || "").trim();
  const rawScore = raw?.trending_score ?? raw?.trendingScore;
  const parsedScore =
    rawScore !== null && rawScore !== undefined && rawScore !== ""
      ? Number(rawScore)
      : NaN;
  const fallbackToday =
    starsToday !== null ? starsToday : starsThisWeek > 0 ? Math.max(1, Math.round(starsThisWeek / 7)) : 0;
  const trendingScore = Number.isFinite(parsedScore)
    ? parsedScore
    : (fallbackToday * 3 + starsThisWeek) / Math.sqrt(Math.max(0, stars) + 100);

  return {
    repo: repoSlug,
    id: toOptInt(raw?.id),
    ownerId: toOptInt(raw?.ownerId),
    line: line || description,
    description: description || line,
    area: raw?.area || null,
    subarea: raw?.subarea || null,
    category: raw?.category || null,
    forms: toStrList(raw?.forms),
    platforms: toStrList(raw?.platforms),
    worksWith: toStrList(raw?.worksWith),
    tags: toStrList(raw?.tags),
    alternativeTo: toStrList(raw?.alternativeTo ?? raw?.alternative_to),
    topics: toStrList(raw?.topics),
    stars,
    forks,
    language: raw?.language || null,
    license: extractLicense(raw),
    homepage: raw?.homepage || null,
    createdAt: raw?.createdAt || raw?.created_at || null,
    pushedAt: raw?.pushedAt || raw?.pushed_at || null,
    firstSeen: raw?.firstSeen || raw?.picked_at || null,
    picks: toInt(raw?.picks, 1),
    starsToday,
    starsThisWeek,
    trendingScore,
    rank: toOptInt(raw?.rank),
    prevRank: toOptInt(raw?.prev_rank ?? raw?.prevRank),
    rankDelta: toInt(raw?.rank_delta ?? raw?.rankDelta, 0),
    trending: Boolean(raw?.trending),
    starsWhenPicked: toOptInt(raw?.starsWhenPicked),
    lastVerified: raw?.lastVerified || raw?.last_verified || null,
    breakdown:
      raw?.breakdown && typeof raw.breakdown === "object"
        ? raw.breakdown
        : null,
  };
}

export function calculateHeat(starsThisWeek, stars) {
  const safeStars = Math.max(0, toInt(stars, 0));
  const safeWeek = toInt(starsThisWeek, 0);
  return safeWeek / Math.sqrt(safeStars + 100);
}

export function calculateTrendingScore(repo) {
  if (
    typeof repo?.trendingScore === "number" &&
    Number.isFinite(repo.trendingScore)
  ) {
    return repo.trendingScore;
  }
  const stars = Math.max(0, toInt(repo?.stars, 0));
  const week = toInt(repo?.starsThisWeek, 0);
  const today = getStarsToday(repo);
  return (today * 3 + week) / Math.sqrt(stars + 100);
}

export function normalizeAndSortRepos(payload) {
  const list = extractReposList(payload);
  const normalized = list
    .filter((item) => item && typeof item === "object")
    .map(normalizeRepo)
    .filter((item) => Boolean(item.repo));

  normalized.sort((a, b) => {
    const scoreDiff = calculateTrendingScore(b) - calculateTrendingScore(a);
    if (scoreDiff !== 0) return scoreDiff;
    if (a.rank !== null && b.rank !== null && a.rank !== b.rank) {
      return a.rank - b.rank;
    }
    const todayDiff = getStarsToday(b) - getStarsToday(a);
    if (todayDiff !== 0) return todayDiff;
    if (b.starsThisWeek !== a.starsThisWeek) {
      return b.starsThisWeek - a.starsThisWeek;
    }
    return b.stars - a.stars;
  });

  return normalized;
}

let lastKnownGoodClientData = null;
let inFlightClientReposPromise = null;

export async function loadLocalRepos(signal) {
  if (lastKnownGoodClientData && lastKnownGoodClientData.repos.length > 0) {
    return lastKnownGoodClientData;
  }
  if (!signal && inFlightClientReposPromise) {
    return inFlightClientReposPromise;
  }

  const run = (async () => {
    try {
      const res = await fetch(LOCAL_DATA_URL, {
        cache: "default",
        signal,
      });
      if (!res.ok) {
        throw new Error(`Failed to load ${LOCAL_DATA_URL} (${res.status})`);
      }
      const payload = await res.json();
      const repos = normalizeAndSortRepos(payload);
      if (repos.length === 0) {
        throw new Error(`${LOCAL_DATA_URL} returned an empty dataset.`);
      }
      const lastModified = res.headers.get("last-modified");
      const result = {
        repos,
        total: repos.length,
        syncedAt: lastModified ? new Date(lastModified).toISOString() : null,
      };
      lastKnownGoodClientData = result;
      return result;
    } catch (err) {
      if (err?.name === "AbortError") throw err;
      if (lastKnownGoodClientData && lastKnownGoodClientData.repos.length > 0) {
        return lastKnownGoodClientData;
      }
      throw err;
    }
  })();

  if (!signal) {
    inFlightClientReposPromise = run;
  }
  try {
    return await run;
  } finally {
    if (!signal) {
      inFlightClientReposPromise = null;
    }
  }
}

export function getStarsToday(repo) {
  if (repo?.starsToday !== null && repo?.starsToday !== undefined) {
    return Math.max(0, toInt(repo.starsToday, 0));
  }
  const week = toInt(repo?.starsThisWeek, 0);
  if (week <= 0) return 0;
  return Math.max(1, Math.round(week / 7));
}

export function evaluateSignals(repo, nowMs = Date.now()) {
  const picksOk = (repo?.picks ?? 0) > 1;

  const createdTs = repo?.createdAt ? Date.parse(repo.createdAt) : NaN;
  const agedApplicable = !Number.isNaN(createdTs);
  const agedOk = agedApplicable ? nowMs - createdTs > 90 * MS_PER_DAY : null;

  const pushedTs = repo?.pushedAt ? Date.parse(repo.pushedAt) : NaN;
  const activeApplicable = !Number.isNaN(pushedTs);
  const activeOk = activeApplicable
    ? nowMs - pushedTs < 30 * MS_PER_DAY
    : null;

  const stars = toInt(repo?.stars, 0);
  const forks = toInt(repo?.forks, 0);
  const forkedApplicable = stars >= 200;
  const forkRatio = stars > 0 ? forks / stars : 0;
  const forkedOk = forkedApplicable ? forkRatio >= 0.03 : null;

  const starsThisWeek = toInt(repo?.starsThisWeek, 0);
  const spikeApplicable = stars >= 50 && starsThisWeek > 0;
  const biggestDayShare =
    spikeApplicable && stars > 0
      ? Math.min(1, getStarsToday(repo) / Math.max(1, starsThisWeek))
      : 0;
  const spikeOk = spikeApplicable ? biggestDayShare < 0.6 : null;

  const checks = [
    {
      id: "picked",
      label: "Picked",
      rule: "> 1 source",
      detail: `${repo?.picks ?? 1}×`,
      applicable: true,
      passed: picksOk,
    },
    {
      id: "aged",
      label: "Age",
      rule: "> 90 days",
      detail: agedApplicable
        ? `${Math.floor((nowMs - createdTs) / MS_PER_DAY)}d old`
        : "Unknown",
      applicable: agedApplicable,
      passed: agedOk,
    },
    {
      id: "active",
      label: "Last push",
      rule: "< 30 days",
      detail: activeApplicable
        ? formatRelativeTime(repo.pushedAt, nowMs)
        : "Unknown",
      applicable: activeApplicable,
      passed: activeOk,
    },
    {
      id: "forked",
      label: "Forks",
      rule: ">= 3 per 100 stars",
      detail: forkedApplicable
        ? `${(forkRatio * 100).toFixed(1)}%`
        : "< 200 stars",
      applicable: forkedApplicable,
      passed: forkedOk,
    },
    {
      id: "spike",
      label: "Biggest day",
      rule: "< 60% weekly spike",
      detail: spikeApplicable
        ? `${Math.round(biggestDayShare * 100)}% peak`
        : "Steady",
      applicable: spikeApplicable,
      passed: spikeOk,
    },
  ];

  const applicableCount = checks.filter((c) => c.applicable).length;
  const failedCount = checks.filter((c) => c.applicable && !c.passed).length;
  const multiplier =
    applicableCount > 0
      ? Math.max(0.25, 1 - 0.75 * (failedCount / applicableCount))
      : 1;

  return { checks, applicableCount, failedCount, multiplier };
}

export function getSetupEffort(repo) {
  const forms = repo?.forms || [];
  if (forms.includes("self-hosted") || forms.includes("model")) {
    return "Hands-on";
  }
  if (
    forms.includes("desktop-app") ||
    forms.includes("mobile-app") ||
    forms.includes("web-app")
  ) {
    return "Moderate";
  }
  return "Quick";
}

export function getLicenseBucket(license) {
  if (!license) return "No license";
  if (license === "Other") return "Custom license";
  if (/^(BSL|BUSL|SSPL|Elastic|PolyForm)/i.test(license)) {
    return "Source available";
  }
  return "Open source";
}

export function isCreatedWithinDays(repo, days = 90, nowMs = Date.now()) {
  const createdTs = repo?.createdAt ? Date.parse(repo.createdAt) : NaN;
  if (Number.isNaN(createdTs)) return false;
  return nowMs - createdTs <= days * MS_PER_DAY;
}

export function isNewRepo(repo, nowMs = Date.now()) {
  const seenTs = repo?.firstSeen ? Date.parse(repo.firstSeen) : NaN;
  const createdTs = repo?.createdAt ? Date.parse(repo.createdAt) : NaN;
  if (Number.isNaN(seenTs) || Number.isNaN(createdTs)) return false;
  return (
    nowMs - seenTs <= 7 * MS_PER_DAY && nowMs - createdTs <= 90 * MS_PER_DAY
  );
}

export function getActivityStatus(pushedAt, nowMs = Date.now()) {
  const ts = pushedAt ? Date.parse(pushedAt) : NaN;
  if (Number.isNaN(ts)) {
    return {
      level: "stale",
      dotClass: "bg-gray-400 dark:bg-zinc-500",
      label: "unknown",
    };
  }
  const ageDays = (nowMs - ts) / MS_PER_DAY;
  if (ageDays < 30) {
    return {
      level: "active",
      dotClass: "bg-[#15803d] dark:bg-emerald-500",
      label: "active",
    };
  }
  if (ageDays < 365) {
    return {
      level: "amber",
      dotClass: "bg-amber-500",
      label: "recent",
    };
  }
  return {
    level: "stale",
    dotClass: "bg-gray-400 dark:bg-zinc-500",
    label: "older",
  };
}

export function formatRelativeTime(dateInput, nowMs = Date.now()) {
  if (!dateInput) return "recently";
  const parsed = Date.parse(dateInput);
  if (Number.isNaN(parsed)) return String(dateInput).slice(0, 10);
  const diffSeconds = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSeconds < 60) return "just now";
  const mins = Math.floor(diffSeconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "1d ago";
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(days / 365);
  return `${years}y ago`;
}

export function getAreaMeta(slug) {
  if (!slug) return { slug: "other", label: "Other", emoji: "📦", order: 99 };
  const lower = String(slug).toLowerCase();
  const known = AREA_META[lower];
  if (known) return { slug: lower, ...known };
  return {
    slug: lower,
    label: formatSlugTitle(lower),
    emoji: "📦",
    order: 99,
  };
}

export function formatAreaLabel(slug) {
  return getAreaMeta(slug).label;
}

export function formatSlugTitle(slug) {
  if (!slug) return "";
  return String(slug)
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getLanguageColor(language) {
  if (!language) return "#9ca3af";
  return LANGUAGE_COLORS[language] || "#6b7280";
}

export function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(toInt(value, 0));
}

export function formatCompactNumber(value) {
  const n = toInt(value, 0);
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}m`;
  if (abs >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function splitRepoName(repoFullName) {
  const raw = String(repoFullName || "");
  const idx = raw.indexOf("/");
  if (idx === -1) return { owner: "", name: raw };
  return {
    owner: raw.slice(0, idx),
    name: raw.slice(idx + 1),
  };
}

export function rewriteMarkdownUrl(url, owner, repoName, branch = "HEAD") {
  if (!url || !owner || !repoName) return url;
  const trimmed = String(url).trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("#") ||
    trimmed.startsWith("mailto:")
  ) {
    return trimmed;
  }
  const cleanPath = trimmed.replace(/^\.\//, "").replace(/^\/+/, "");
  return `https://raw.githubusercontent.com/${owner}/${repoName}/${branch}/${cleanPath}`;
}

export function getRepoPath(repoFullName) {
  const { owner, name } = splitRepoName(repoFullName);
  if (!owner || !name) return "/";
  return `/repo/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
}

export function getAlternativePath(productName) {
  const clean = String(productName || "").trim();
  if (!clean) return "/alternatives";
  return `/alternatives/${encodeURIComponent(clean)}`;
}

export function getInstallCommands(repoFullName, language) {
  const safeRepo = String(repoFullName || "").trim();
  const commands = {
    git: {
      id: "git",
      label: "git clone",
      command: `git clone https://github.com/${safeRepo}.git`,
    },
    npx: {
      id: "npx",
      label: "npx",
      command: `npx github:${safeRepo}`,
    },
    pip: {
      id: "pip",
      label: "pip install",
      command: `pip install git+https://github.com/${safeRepo}.git`,
    },
    cargo: {
      id: "cargo",
      label: "cargo install",
      command: `cargo install --git https://github.com/${safeRepo}`,
    },
  };

  const lang = String(language || "").toLowerCase();
  let recommended = "git";
  if (lang === "javascript" || lang === "typescript") {
    recommended = "npx";
  } else if (lang === "python") {
    recommended = "pip";
  } else if (lang === "rust") {
    recommended = "cargo";
  }

  return { recommended, commands };
}

export function computeVitalSigns(repo, allRepos) {
  const peers = allRepos.filter(
    (item) =>
      item.subarea &&
      repo.subarea &&
      item.subarea.toLowerCase() === repo.subarea.toLowerCase()
  );
  const sortedPeers = [...peers].sort(
    (a, b) =>
      calculateHeat(b.starsThisWeek, b.stars) -
        calculateHeat(a.starsThisWeek, a.stars) || b.stars - a.stars
  );
  const rankIdx = sortedPeers.findIndex((p) => p.repo === repo.repo);
  const subareaRank = rankIdx >= 0 ? rankIdx + 1 : 1;
  const subareaTotal = Math.max(1, sortedPeers.length);
  const momentumPct = Math.max(
    4,
    Math.min(
      100,
      Math.round(((subareaTotal - subareaRank + 1) / subareaTotal) * 100)
    )
  );

  const starGrowthSincePick =
    repo.starsWhenPicked !== null && repo.starsWhenPicked !== undefined
      ? repo.stars - repo.starsWhenPicked
      : null;

  return {
    subareaRank,
    subareaTotal,
    momentumPct,
    starGrowthSincePick,
    topPeers: sortedPeers.slice(0, 6),
  };
}

const SIMILAR_TOPIC_LIMIT = 5;

function toLowerList(value, limit = 0) {
  if (!Array.isArray(value)) return [];
  const slice = limit > 0 ? value.slice(0, limit) : value;
  return slice
    .map((item) => String(item || "").trim().toLowerCase())
    .filter(Boolean);
}

export function computeSimilarRepos(
  repo,
  allRepos,
  { limit = 6, hideAi = false } = {}
) {
  if (!repo?.repo || !Array.isArray(allRepos) || limit <= 0) return [];

  const targetSlug = repo.repo.toLowerCase();
  const targetArea = String(repo.area || "").trim().toLowerCase();
  const targetSubarea = String(repo.subarea || "").trim().toLowerCase();
  const targetPair =
    targetArea && targetSubarea ? `${targetArea}/${targetSubarea}` : "";
  if (!targetArea) return [];

  const targetTags = new Set([
    ...toLowerList(repo.tags),
    ...toLowerList(repo.topics, SIMILAR_TOPIC_LIMIT),
  ]);
  const targetWorksWith = new Set(toLowerList(repo.worksWith));
  const targetForms = new Set(toLowerList(repo.forms));

  const seen = new Set([targetSlug]);
  const scored = [];

  for (const item of allRepos) {
    if (!item?.repo) continue;
    const itemSlug = item.repo.toLowerCase();
    if (seen.has(itemSlug)) continue;
    seen.add(itemSlug);

    const itemArea = String(item.area || "").trim().toLowerCase();
    if (hideAi && itemArea === "ai") continue;
    if (!itemArea || itemArea !== targetArea) continue;

    const itemSubarea = String(item.subarea || "").trim().toLowerCase();
    const itemPair =
      itemArea && itemSubarea ? `${itemArea}/${itemSubarea}` : "";
    const place = targetPair && itemPair && itemPair === targetPair ? 6 : 2;

    // Align with Starwire's similar() scoring: curated themes + first 5 GitHub
    // topics (counted across both arrays so dual-listed keywords carry extra
    // weight), worksWith integrations, forms, pick count, and log10(stars + 1).
    const itemTags = [
      ...toLowerList(item.tags),
      ...toLowerList(item.topics, SIMILAR_TOPIC_LIMIT),
    ];
    let shared = 0;
    for (const tag of itemTags) {
      if (targetTags.has(tag)) shared += 2;
    }
    for (const tool of toLowerList(item.worksWith)) {
      if (targetWorksWith.has(tool)) shared += 1;
    }
    for (const form of toLowerList(item.forms)) {
      if (targetForms.has(form)) shared += 0.5;
    }

    const picks = Math.max(0, toInt(item.picks, 0));
    const stars = Math.max(0, toInt(item.stars, 0));
    const score = place + shared + picks * 0.3 + Math.log10(stars + 1);
    if (score > 0) {
      scored.push({ item, score, stars });
    }
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      b.stars - a.stars ||
      a.item.repo.toLowerCase().localeCompare(b.item.repo.toLowerCase())
  );

  return scored.slice(0, limit).map((entry) => entry.item);
}
