import { formatCompactNumber, isAiRepo, toInt } from "./repos.js";

export const LOCAL_MENTIONS_URL = "/data/mentions.json";
export const SOURCE_MENTIONS_URL =
  "https://raw.githubusercontent.com/boffti/starwire/main/docs/data/mentions.json";

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function isValidDiscussionUrl(url) {
  if (typeof url !== "string") return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function normalizeMentionPost(raw) {
  if (!raw || typeof raw !== "object") return null;
  const site = String(raw.site ?? raw.s ?? "").trim().toLowerCase();
  if (site !== "hn" && site !== "reddit") return null;

  const url = String(raw.url ?? raw.u ?? "").trim();
  if (!isValidDiscussionUrl(url)) return null;

  const points = toInt(raw.points ?? raw.p, 0);
  const comments = toInt(raw.comments ?? raw.c, 0);
  const title = String(raw.title ?? raw.t ?? "").trim();
  const rawDate = raw.date ?? raw.d;
  const date = typeof rawDate === "string" ? rawDate.trim().slice(0, 10) : "";
  const rawSubreddit =
    typeof raw.subreddit === "string"
      ? raw.subreddit.trim()
      : typeof raw.in === "string"
        ? raw.in.trim()
        : "";
  const subreddit =
    site === "reddit" && rawSubreddit
      ? rawSubreddit.startsWith("r/")
        ? rawSubreddit
        : `r/${rawSubreddit}`
      : "";

  return {
    site,
    title,
    url,
    points,
    comments,
    date,
    subreddit,
  };
}

export function normalizeMentionsPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { updated: null, repos: {} };
  }

  const rawRepos =
    payload.repos && typeof payload.repos === "object" && !Array.isArray(payload.repos)
      ? payload.repos
      : {};

  const repos = {};
  for (const [slug, posts] of Object.entries(rawRepos)) {
    const key = String(slug || "").trim().toLowerCase();
    if (!key || !Array.isArray(posts)) continue;
    const normalizedPosts = posts
      .map(normalizeMentionPost)
      .filter(Boolean)
      .sort(
        (a, b) =>
          b.points - a.points ||
          b.date.localeCompare(a.date) ||
          b.comments - a.comments
      );
    if (normalizedPosts.length > 0) {
      repos[key] = normalizedPosts;
    }
  }

  return {
    updated: typeof payload.updated === "string" ? payload.updated : null,
    repos,
  };
}

export function getMentionSourceLabel(post) {
  if (!post) return "";
  if (post.site === "hn") return "Hacker News";
  return post.subreddit || "Reddit";
}

export function formatMentionPoints(points) {
  const count = Math.max(0, toInt(points, 0));
  return `${formatCompactNumber(count)} ${count === 1 ? "point" : "points"}`;
}

export function selectBeingDiscussed(
  repos,
  mentionsPayload,
  { limit = 4, hideAi = false, maxAgeDays = 30, minPoints = 3 } = {}
) {
  if (!Array.isArray(repos) || repos.length === 0 || limit <= 0) return [];

  const mentions = normalizeMentionsPayload(mentionsPayload);
  const repoEntries = Object.entries(mentions.repos);
  if (repoEntries.length === 0) return [];

  const repoByLower = new Map();
  for (const repo of repos) {
    const key = String(repo?.repo || "").trim().toLowerCase();
    if (key) repoByLower.set(key, repo);
  }

  let referenceMs = mentions.updated ? Date.parse(mentions.updated) : NaN;
  if (Number.isNaN(referenceMs)) {
    let maxDate = "";
    for (const [, posts] of repoEntries) {
      for (const post of posts) {
        if (post.date && post.date > maxDate) maxDate = post.date;
      }
    }
    referenceMs = maxDate ? Date.parse(`${maxDate}T00:00:00Z`) : Date.now();
  }

  const cutoffMs =
    maxAgeDays > 0 ? referenceMs - maxAgeDays * MS_PER_DAY : -Infinity;

  const recent = [];
  const older = [];

  for (const [slug, posts] of repoEntries) {
    const repo = repoByLower.get(slug);
    if (!repo) continue;
    if (hideAi && isAiRepo(repo)) continue;

    const qualifying = posts.filter((post) => post.points >= minPoints);
    if (qualifying.length === 0) continue;

    const recentPosts = qualifying.filter((post) => {
      if (!post.date) return false;
      const postMs = Date.parse(`${post.date}T00:00:00Z`);
      return Number.isFinite(postMs) && postMs >= cutoffMs;
    });

    if (recentPosts.length > 0) {
      recent.push({ repo, post: recentPosts[0] });
    } else {
      older.push({ repo, post: qualifying[0] });
    }
  }

  const compare = (a, b) =>
    b.post.points - a.post.points ||
    b.post.date.localeCompare(a.post.date) ||
    b.post.comments - a.post.comments ||
    a.repo.repo.toLowerCase().localeCompare(b.repo.repo.toLowerCase());

  recent.sort(compare);
  older.sort(compare);

  return [...recent, ...older].slice(0, limit);
}

let inFlightMentionsPromise = null;
let cachedMentionsPayload = null;

export async function loadLocalMentions(signal) {
  if (cachedMentionsPayload) {
    return cachedMentionsPayload;
  }
  if (!signal && inFlightMentionsPromise) {
    return inFlightMentionsPromise;
  }

  const run = (async () => {
    const response = await fetch(LOCAL_MENTIONS_URL, {
      signal,
      cache: "default",
    });
    if (!response.ok) {
      throw new Error(
        `Failed to load ${LOCAL_MENTIONS_URL} (${response.status})`
      );
    }
    const payload = await response.json();
    const normalized = normalizeMentionsPayload(payload);
    cachedMentionsPayload = normalized;
    return normalized;
  })();

  if (!signal) {
    inFlightMentionsPromise = run;
  }
  try {
    return await run;
  } finally {
    if (!signal) {
      inFlightMentionsPromise = null;
    }
  }
}
