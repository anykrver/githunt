import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fetchWithRetry } from "./httpRetry.js";
import { isValidTldr } from "./readmeTldr.js";
import { calculateTrendingScore, normalizeRepo } from "./repos.js";

export { fetchWithRetry };

const activeSyncLocks = new Set();

export function isValidRepoSlug(slug) {
  if (typeof slug !== "string") return false;
  const trimmed = slug.trim();
  const parts = trimmed.split("/");
  return parts.length === 2 && Boolean(parts[0].trim()) && Boolean(parts[1].trim());
}

/**
 * Validate a curated breakdown object strictly enough to prevent empty or
 * failed AI payloads from overwriting valid existing content.
 */
export function isValidBreakdown(breakdown) {
  if (!breakdown || typeof breakdown !== "object" || Array.isArray(breakdown)) {
    return false;
  }
  return isValidTldr(breakdown.tldr);
}

function breakdownPriority(breakdown) {
  if (!isValidBreakdown(breakdown)) return 0;
  const src = typeof breakdown.tldr_source === "string"
    ? breakdown.tldr_source.trim().toLowerCase()
    : "";
  if (!src || src === "curated") return 3;
  if (src === "readme") return 2;
  return 1; // "metadata" fallback
}
function recordRichness(record) {
  if (!record || typeof record !== "object") return 0;
  let score = 0;
  if (isValidBreakdown(record.breakdown)) score += 100;
  if (record.lastVerified) score += 20;
  if (record.description && record.description.trim()) score += 5;
  if (record.line && record.line.trim()) score += 3;
  if (record.language) score += 2;
  if (record.license) score += 2;
  if (record.alternativeTo?.length) score += 2;
  if (record.topics?.length) score += 1;
  return score;
}

function preferNonEmptyString(incoming, existing) {
  const next = typeof incoming === "string" ? incoming.trim() : "";
  const prev = typeof existing === "string" ? existing.trim() : "";
  return next || prev || "";
}

function preferNonEmptyList(incoming, existing) {
  const next = Array.isArray(incoming)
    ? incoming.map((v) => String(v || "").trim()).filter(Boolean)
    : [];
  if (next.length > 0) return next;
  return Array.isArray(existing)
    ? existing.map((v) => String(v || "").trim()).filter(Boolean)
    : [];
}

/**
 * Merge an incoming repository record over an existing record without ever
 * overwriting valid curated/metadata fields with empty, null, or malformed values.
 */
export function mergeRepoSafely(raw, existing = null) {
  const normalized = normalizeRepo(raw);
  if (!existing) {
    return {
      ...normalized,
      starsToday: normalized.starsToday ?? 0,
      starsThisWeek: normalized.starsThisWeek || 0,
      breakdown: isValidBreakdown(normalized.breakdown)
        ? normalized.breakdown
        : null,
      trendingScore: Number(
        calculateTrendingScore({
          stars: normalized.stars,
          starsToday: normalized.starsToday ?? 0,
          starsThisWeek: normalized.starsThisWeek || 0,
        }).toFixed(4)
      ),
    };
  }

  const incomingHasStars =
    raw?.stars !== undefined && raw?.stars !== null && raw?.stars !== ""
      ? Number.isFinite(Number(raw.stars))
      : raw?.stargazers_count !== undefined && raw?.stargazers_count !== null && raw?.stargazers_count !== ""
        ? Number.isFinite(Number(raw.stargazers_count))
        : false;

  const stars = incomingHasStars
    ? Math.max(0, normalized.stars)
    : Math.max(0, existing.stars || 0);
  const starsToday =
    normalized.starsToday ?? existing.starsToday ?? 0;
  const starsThisWeek =
    normalized.starsThisWeek > 0
      ? normalized.starsThisWeek
      : existing.starsThisWeek || 0;
  const forks =
    raw?.forks !== undefined && raw?.forks !== null && raw?.forks !== ""
      ? Math.max(0, normalized.forks)
      : raw?.forks_count !== undefined && raw?.forks_count !== null && raw?.forks_count !== ""
        ? Math.max(0, normalized.forks)
        : Math.max(0, existing.forks || 0);

  const prevRank = existing.rank ?? normalized.prevRank ?? null;
  const incomingPriority = breakdownPriority(normalized.breakdown);
  const existingPriority = breakdownPriority(existing.breakdown);
  const breakdown =
    incomingPriority > 0 && incomingPriority >= existingPriority
      ? normalized.breakdown
      : existingPriority > 0
        ? existing.breakdown
        : null;

  const line = preferNonEmptyString(normalized.line, existing.line);
  const description = preferNonEmptyString(normalized.description, existing.description);

  const merged = {
    ...existing,
    ...normalized,
    repo: normalized.repo || existing.repo,
    id: normalized.id ?? existing.id ?? null,
    ownerId: normalized.ownerId ?? existing.ownerId ?? null,
    line: line || description,
    description: description || line,
    area: normalized.area || existing.area || null,
    subarea: normalized.subarea || existing.subarea || null,
    category: normalized.category || existing.category || null,
    forms: preferNonEmptyList(normalized.forms, existing.forms),
    platforms: preferNonEmptyList(normalized.platforms, existing.platforms),
    worksWith: preferNonEmptyList(normalized.worksWith, existing.worksWith),
    tags: preferNonEmptyList(normalized.tags, existing.tags),
    topics: preferNonEmptyList(normalized.topics, existing.topics),
    alternativeTo: preferNonEmptyList(normalized.alternativeTo, existing.alternativeTo),
    stars,
    forks,
    language: normalized.language || existing.language || null,
    license: normalized.license || existing.license || null,
    homepage: normalized.homepage || existing.homepage || null,
    createdAt: normalized.createdAt || existing.createdAt || null,
    pushedAt: normalized.pushedAt || existing.pushedAt || null,
    firstSeen: normalized.firstSeen || existing.firstSeen || null,
    picks: Math.max(normalized.picks || 0, existing.picks || 0),
    starsToday,
    starsThisWeek,
    prevRank,
    lastVerified: normalized.lastVerified || existing.lastVerified || null,
    breakdown,
  };

  merged.trendingScore = Number(
    calculateTrendingScore({
      stars: merged.stars,
      starsToday: merged.starsToday,
      starsThisWeek: merged.starsThisWeek,
    }).toFixed(4)
  );

  return merged;
}

export function serializeRepoRecord(item) {
  return {
    ...item,
    stars_today: item.starsToday ?? 0,
    stars_week: item.starsThisWeek ?? 0,
    created_at: item.createdAt ?? null,
    trending_score: Number(calculateTrendingScore(item).toFixed(4)),
    rank: item.rank ?? null,
    prev_rank: item.prevRank ?? null,
    rank_delta: item.rankDelta ?? 0,
  };
}

/**
 * Deduplicate incoming records case-insensitively, merge safely over existing
 * entries, sort deterministically, and assign idempotent ranks/rank deltas.
 */
export function dedupeMergeAndRank(rawItems, existingBySlug = new Map()) {
  const mergedBySlug = new Map();
  let duplicatesSkipped = 0;

  for (const raw of rawItems || []) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const rawSlug = String(raw.repo || raw.full_name || "").trim();
    if (!isValidRepoSlug(rawSlug)) continue;
    const key = rawSlug.toLowerCase();
    const existing = existingBySlug.get(key) || null;
    const candidate = mergeRepoSafely(raw, existing);

    if (mergedBySlug.has(key)) {
      duplicatesSkipped += 1;
      const prior = mergedBySlug.get(key);
      const keepCandidate =
        recordRichness(candidate) > recordRichness(prior) ||
        (recordRichness(candidate) === recordRichness(prior) &&
          candidate.stars > prior.stars);
      if (keepCandidate) {
        mergedBySlug.set(key, mergeRepoSafely(raw, prior));
      }
      continue;
    }

    mergedBySlug.set(key, candidate);
  }

  const merged = Array.from(mergedBySlug.values());
  merged.sort(
    (a, b) =>
      calculateTrendingScore(b) - calculateTrendingScore(a) ||
      b.starsThisWeek - a.starsThisWeek ||
      b.stars - a.stars ||
      a.repo.toLowerCase().localeCompare(b.repo.toLowerCase())
  );

  const ranked = merged.map((item, idx) => {
    const rank = idx + 1;
    const prevRank = item.prevRank ?? null;
    return serializeRepoRecord({
      ...item,
      rank,
      prevRank,
      rankDelta: prevRank !== null ? prevRank - rank : 0,
    });
  });

  return { ranked, duplicatesSkipped };
}

/**
 * Atomically write JSON via a temp file in the same directory and rename.
 */
export async function atomicWriteJson(filePath, data) {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  const tempPath = path.join(
    dir,
    `.${path.basename(filePath)}.${process.pid}.${crypto.randomBytes(6).toString("hex")}.tmp`
  );
  const content = `${JSON.stringify(data, null, 2)}\n`;
  try {
    await fs.writeFile(tempPath, content, "utf-8");
    await fs.rename(tempPath, filePath);
  } catch (err) {
    try {
      await fs.unlink(tempPath);
    } catch {
      // ignore temp cleanup errors
    }
    throw err;
  }
}

/**
 * Prevent overlapping in-process sync executions for the same logical key.
 */
export async function withSyncLock(lockKey, fn) {
  if (activeSyncLocks.has(lockKey)) {
    const err = new Error("Sync already in progress.");
    err.code = "SYNC_LOCKED";
    throw err;
  }
  activeSyncLocks.add(lockKey);
  try {
    return await fn();
  } finally {
    activeSyncLocks.delete(lockKey);
  }
}
