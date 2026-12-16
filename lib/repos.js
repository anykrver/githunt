export const LOCAL_DATA_URL = "/data/repos.json";
export const SOURCE_DATA_URL =
  "https://raw.githubusercontent.com/boffti/starwire/main/data/repos.json";
export const SYNC_API_URL = "/api/sync";

export const AREA_META = {
  ai: { label: "AI & agents", emoji: "🤖", order: 1 },
  dev: { label: "Developer tools", emoji: "🛠️", order: 2 },
  infra: { label: "Infrastructure & DevOps", emoji: "☁️", order: 3 },
  system: { label: "System & desktop", emoji: "💻", order: 4 },
  media: { label: "Media & design", emoji: "🎨", order: 5 },
  productivity: { label: "Productivity", emoji: "📝", order: 6 },
  games: { label: "Games", emoji: "🎮", order: 7 },
  security: { label: "Security", emoji: "🔒", order: 8 },
  web: { label: "Web", emoji: "🌐", order: 9 },
  data: { label: "Data", emoji: "📊", order: 10 },
  hardware: { label: "Hardware", emoji: "🔌", order: 11 },
  learning: { label: "Learning", emoji: "📚", order: 12 },
  science: { label: "Science", emoji: "🔬", order: 13 },
  finance: { label: "Finance", emoji: "💳", order: 14 },
  communication: { label: "Communication", emoji: "💬", order: 15 },
};

export const SORT_OPTIONS = [
  { value: "worth", label: "Worth a look" },
  { value: "trending", label: "Trending" },
  { value: "stars_week", label: "Most stars today" },
  { value: "most_picked", label: "Most picked" },
  { value: "best_match", label: "Best match" },
];

function firstPresent(raw, keys) {
  if (!raw || typeof raw !== "object") return undefined;
  for (const key of keys) {
    const val = raw[key];
    if (val !== undefined && val !== null && val !== "") {
      return val;
    }
  }
  return undefined;
}

export function toInt(value, fallback = 0) {
  if (value === null || value === undefined) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function calculateHeat(starsWeek, stars) {
  const safeStars = Math.max(0, toInt(stars, 0));
  const safeWeek = toInt(starsWeek, 0);
  return Number((safeWeek / Math.sqrt(safeStars + 100)).toFixed(6));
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

function extractRepoSlug(raw) {
  const direct = firstPresent(raw, ["repo", "full_name"]);
  if (typeof direct === "string" && direct.trim()) {
    return direct.trim();
  }

  const name = raw?.name;
  const owner = raw?.owner;
  let ownerLogin = "";
  if (owner && typeof owner === "object") {
    ownerLogin = String(owner.login || owner.name || "").trim();
  } else if (typeof owner === "string") {
    ownerLogin = owner.trim();
  }

  if (typeof name === "string" && name.trim()) {
    const cleanName = name.trim();
    if (cleanName.includes("/")) return cleanName;
    if (ownerLogin) return `${ownerLogin}/${cleanName}`;
    return cleanName;
  }

  return "";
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

function extractAreaValue(raw, keys) {
  const val = firstPresent(raw, keys);
  if (Array.isArray(val)) {
    return val[0] ? String(val[0]).trim() : null;
  }
  if (typeof val === "string" && val.trim()) {
    return val.trim();
  }
  return null;
}

export function normalizeRepo(raw) {
  const stars = toInt(firstPresent(raw, ["stars", "stargazers_count"]), 0);
  const starsWeek = toInt(
    firstPresent(raw, [
      "stars_week",
      "starsThisWeek",
      "stars_7d",
      "stars_gained",
      "weekly_stars",
      "delta_7d",
    ]),
    0
  );
  const forks = toInt(firstPresent(raw, ["forks", "forks_count"]), 0);

  const heat =
    typeof raw?.heat === "number" && Number.isFinite(raw.heat)
      ? raw.heat
      : calculateHeat(starsWeek, stars);

  const topics = Array.isArray(raw?.topics)
    ? raw.topics.filter(Boolean).map(String)
    : [];

  const alternativeTo = Array.isArray(raw?.alternative_to)
    ? raw.alternative_to.filter(Boolean).map(String)
    : Array.isArray(raw?.alternativeTo)
      ? raw.alternativeTo.filter(Boolean).map(String)
      : [];

  const description = String(
    firstPresent(raw, ["description", "line", "about", "summary"]) || ""
  ).trim();

  const pickedAt =
    firstPresent(raw, ["picked_at", "pickedAt", "picked", "firstSeen"]) || null;
  const pushedAt =
    firstPresent(raw, ["pushed_at", "pushedAt", "updated_at"]) || null;

  return {
    repo: extractRepoSlug(raw),
    description,
    stars,
    stars_week: starsWeek,
    forks,
    language: raw?.language || null,
    license: extractLicense(raw),
    area: extractAreaValue(raw, ["area", "areas", "category"]),
    subarea: extractAreaValue(raw, ["subarea", "subcategory"]),
    topics,
    picked_at: pickedAt,
    pushed_at: pushedAt,
    picks: toInt(raw?.picks, 1),
    alternative_to: alternativeTo,
    heat,
  };
}

export function normalizeAndSortRepos(payload) {
  const list = extractReposList(payload);
  const normalized = list
    .filter((item) => item && typeof item === "object")
    .map(normalizeRepo)
    .filter((item) => Boolean(item.repo));

  normalized.sort((a, b) => {
    if (b.heat !== a.heat) return b.heat - a.heat;
    if (b.stars_week !== a.stars_week) return b.stars_week - a.stars_week;
    return b.stars - a.stars;
  });

  return normalized;
}

export async function triggerSyncApi(signal) {
  const res = await fetch(SYNC_API_URL, {
    method: "GET",
    cache: "no-store",
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || `Sync failed (${res.status})`);
  }
  return data;
}

export async function loadLocalRepos(signal) {
  const res = await fetch(LOCAL_DATA_URL, {
    cache: "no-store",
    signal,
  });
  if (!res.ok) {
    throw new Error(`Failed to load ${LOCAL_DATA_URL} (${res.status})`);
  }
  const payload = await res.json();
  const repos = normalizeAndSortRepos(payload);
  const syncedAt =
    payload && typeof payload === "object" && !Array.isArray(payload)
      ? payload.synced_at || null
      : null;
  const total =
    payload &&
    typeof payload === "object" &&
    !Array.isArray(payload) &&
    typeof payload.total === "number"
      ? payload.total
      : repos.length;

  return { repos, total, syncedAt };
}

export async function loadReposOrSync(signal) {
  let shouldSync = false;

  try {
    const localData = await loadLocalRepos(signal);
    if (localData.repos.length > 0) {
      return localData;
    }
    shouldSync = true;
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    shouldSync = true;
  }

  if (shouldSync) {
    await triggerSyncApi(signal);
    const refreshed = await loadLocalRepos(signal);
    if (refreshed.repos.length === 0) {
      throw new Error("Synced dataset is empty.");
    }
    return refreshed;
  }

  throw new Error("Unable to load repository catalog.");
}

export function getAreaMeta(slug) {
  if (!slug) return { slug: "other", label: "Other", emoji: "📦", order: 99 };
  const lower = String(slug).toLowerCase();
  const known = AREA_META[lower];
  if (known) {
    return { slug: lower, ...known };
  }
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

export function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(toInt(value, 0));
}

export function formatCompactNumber(value) {
  const n = toInt(value, 0);
  const abs = Math.abs(n);
  if (abs >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1)}m`;
  }
  if (abs >= 1_000) {
    return `${(n / 1_000).toFixed(1)}k`;
  }
  return String(n);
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
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(days / 365);
  return `${years}y ago`;
}

export function getActivityLevel(dateInput, nowMs = Date.now()) {
  if (!dateInput) return "recent";
  const parsed = Date.parse(dateInput);
  if (Number.isNaN(parsed)) return "recent";
  const diffDays = (nowMs - parsed) / (1000 * 60 * 60 * 24);
  return diffDays <= 14 ? "active" : "recent";
}

export function isAlternativeRepo(repo) {
  if (!repo) return false;
  if (Array.isArray(repo.alternative_to) && repo.alternative_to.length > 0) {
    return true;
  }
  const desc = (repo.description || "").toLowerCase();
  if (desc.includes("alternative")) return true;
  if (
    Array.isArray(repo.topics) &&
    repo.topics.some((topic) => topic.toLowerCase().includes("alternative"))
  ) {
    return true;
  }
  return false;
}

export function computeWorthScore(repo, referenceMs) {
  const heat = Math.max(0, Number(repo.heat) || 0);
  const dateStr = repo.picked_at || repo.pushed_at;
  const ts = dateStr ? Date.parse(dateStr) : NaN;
  const daysAgo = Number.isNaN(ts)
    ? 60
    : Math.max(0, (referenceMs - ts) / (1000 * 60 * 60 * 24));
  const recencyWeight = 1 / Math.pow(daysAgo + 7, 0.55);
  const starBonus = Math.log10(Math.max(10, repo.stars + 10));
  return (heat + 0.5) * recencyWeight * starBonus;
}

export function computeSearchRelevance(repo, rawQuery) {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 0;
  const full = repo.repo.toLowerCase();
  const name = full.includes("/") ? full.split("/")[1] : full;
  let score = 0;

  if (full === q || name === q) score += 100;
  else if (name.startsWith(q) || full.startsWith(q)) score += 60;
  else if (full.includes(q)) score += 40;

  if (
    Array.isArray(repo.topics) &&
    repo.topics.some((t) => t.toLowerCase() === q)
  ) {
    score += 35;
  } else if (
    Array.isArray(repo.topics) &&
    repo.topics.some((t) => t.toLowerCase().includes(q))
  ) {
    score += 20;
  }

  if (repo.language && repo.language.toLowerCase() === q) score += 25;
  else if (repo.language && repo.language.toLowerCase().includes(q)) score += 12;

  if (repo.description && repo.description.toLowerCase().includes(q)) score += 15;
  if (repo.area && repo.area.toLowerCase().includes(q)) score += 10;
  if (repo.subarea && repo.subarea.toLowerCase().includes(q)) score += 10;

  return score;
}

export function getInstallCommands(repoFullName, language) {
  const safeRepo = String(repoFullName || "").trim();
  const commands = {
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
    git: {
      id: "git",
      label: "git clone",
      command: `git clone https://github.com/${safeRepo}.git`,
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
