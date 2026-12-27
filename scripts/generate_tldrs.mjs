/**
 * Automatically generate and validate TL;DR summaries for new upcoming repos
 * and opportunistically upgrade missing/metadata-only entries from READMEs.
 *
 * Guarantees:
 * - Never overwrites curated TL;DRs (no tldr_source or tldr_source === "curated").
 * - Never overwrites existing valid README-backed TL;DRs (tldr_source === "readme").
 * - Never writes empty, placeholder, or invalid TL;DR strings.
 * - Retries transient failures/rate limits with backoff; falls back cleanly to metadata.
 * - Persists updates atomically via atomicWriteJson().
 *
 * Usage:
 *   node scripts/generate_tldrs.mjs [--file public/data/repos.json]
 *     [--before /tmp/repos.before.json] [--fetch-readmes] [--max-fetch 100]
 *     [--concurrency 6] [--only-new] [--dry-run]
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fetchWithRetry } from "../lib/httpRetry.js";
import { buildEditorialTldr, isValidTldr } from "../lib/readmeTldr.js";
import { atomicWriteJson, isValidRepoSlug } from "../lib/syncUtils.js";

const DEFAULT_REPOS_PATH = path.join(process.cwd(), "public", "data", "repos.json");
const RAW_README_CANDIDATES = [
  "HEAD/README.md",
  "HEAD/readme.md",
  "main/README.md",
  "master/README.md",
];

function getTldrSource(repo) {
  const src = repo?.breakdown?.tldr_source;
  return typeof src === "string" ? src.trim().toLowerCase() : "";
}

export function isProtectedTldr(repo) {
  const tldr = repo?.breakdown?.tldr;
  if (!isValidTldr(tldr)) return false;
  const src = getTldrSource(repo);
  // Curated entries (no tldr_source or "curated") and README-backed entries are never overwritten.
  return !src || src === "curated" || src === "readme";
}

/**
 * Determine which repos should receive generated/upgraded TL;DRs.
 */
export function selectReposNeedingTldr(
  repos,
  { previousSlugs = null, onlyNew = false, maxExistingFetch = 100 } = {}
) {
  const newRepos = [];
  const existingUpgradeCandidates = [];

  for (const repo of repos) {
    if (!repo || typeof repo !== "object" || !isValidRepoSlug(repo.repo)) continue;
    if (isProtectedTldr(repo)) continue;

    const lower = repo.repo.toLowerCase();
    const isNew = previousSlugs ? !previousSlugs.has(lower) : false;
    if (isNew) {
      newRepos.push({ repo, isNew: true });
    } else if (!onlyNew) {
      existingUpgradeCandidates.push({ repo, isNew: false });
    }
  }

  const boundedExisting =
    Number.isFinite(maxExistingFetch) && maxExistingFetch >= 0
      ? existingUpgradeCandidates.slice(0, maxExistingFetch)
      : existingUpgradeCandidates;

  return {
    newTargets: newRepos,
    existingTargets: boundedExisting,
    allTargets: [...newRepos, ...boundedExisting],
  };
}

/**
 * Fetch raw README Markdown from GitHub with retries and backoff on transient errors.
 * Returns "" cleanly when a repository has no README (404) or fetch fails.
 */
export async function fetchRepoReadme(
  slug,
  { fetchImpl = fetch, timeoutMs = 8000, maxRetries = 2 } = {}
) {
  if (!isValidRepoSlug(slug)) return "";
  const [owner, name] = slug.trim().split("/");
  const encodedOwner = encodeURIComponent(owner);
  const encodedName = encodeURIComponent(name);

  for (const candidate of RAW_README_CANDIDATES) {
    const url = `https://raw.githubusercontent.com/${encodedOwner}/${encodedName}/${candidate}`;
    try {
      const text = await fetchWithRetry(url, {
        fetchImpl,
        timeoutMs,
        maxRetries,
        baseDelayMs: 300,
        maxDelayMs: 4000,
        parse: "text",
        headers: { "User-Agent": "githunt-tldr-sync/1.0" },
      });
      if (typeof text === "string" && text.trim().length > 0) {
        return text;
      }
    } catch (err) {
      if (err?.status === 404) continue;
      // Stop probing alternate branches on rate limits or network failures.
      return "";
    }
  }

  return "";
}

async function mapWithConcurrency(items, concurrency, fn) {
  const safeConcurrency = Math.max(1, Math.min(Number(concurrency) || 1, items.length || 1));
  let index = 0;
  const results = new Array(items.length);

  async function worker() {
    while (true) {
      const current = index;
      index += 1;
      if (current >= items.length) return;
      results[current] = await fn(items[current], current);
    }
  }

  await Promise.all(Array.from({ length: safeConcurrency }, () => worker()));
  return results;
}

/**
 * Generate/upgrade TL;DR entries safely in-memory and return updated array + summary stats.
 */
export async function generateTldrsForRepos(
  repos,
  {
    previousSlugs = null,
    onlyNew = false,
    fetchReadmes = false,
    maxFetch = 100,
    concurrency = 6,
    readmeFetcher = fetchRepoReadme,
  } = {}
) {
  const { newTargets, existingTargets, allTargets } = selectReposNeedingTldr(repos, {
    previousSlugs,
    onlyNew,
    maxExistingFetch: fetchReadmes ? maxFetch : 0,
  });

  // For offline runs (fetchReadmes = false), respect onlyNew / previousSlugs strictly
  // so running without --fetch-readmes never unexpectedly rewrites all 5,860 entries.
  const targets = fetchReadmes
    ? allTargets
    : onlyNew
      ? newTargets
      : previousSlugs
        ? newTargets
        : selectReposNeedingTldr(repos, { onlyNew: false, maxExistingFetch: repos.length }).allTargets;

  const stats = {
    total: repos.length,
    newDetected: newTargets.length,
    targeted: targets.length,
    updatedFromReadme: 0,
    updatedFromMetadata: 0,
    keptExistingValid: 0,
    skippedProtected: 0,
    failedInvalid: 0,
  };

  for (const r of repos) {
    if (isProtectedTldr(r)) stats.skippedProtected += 1;
  }

  const updatesBySlug = new Map();

  await mapWithConcurrency(targets, concurrency, async ({ repo, isNew }) => {
    const existingTldr =
      typeof repo?.breakdown?.tldr === "string" ? repo.breakdown.tldr.trim() : "";
    const existingValid = isValidTldr(existingTldr);
    const existingSource = getTldrSource(repo);

    let markdown = "";
    if (fetchReadmes) {
      markdown = await readmeFetcher(repo.repo);
    }

    const hasReadme = Boolean(markdown && markdown.trim().length > 0);

    // If README fetch failed and the repo already has a valid metadata TL;DR, keep it untouched.
    if (!hasReadme && existingValid && existingSource === "metadata") {
      stats.keptExistingValid += 1;
      return;
    }

    // Build without any existing metadata TL;DR when we have a fresh README so it upgrades cleanly.
    const repoInput =
      hasReadme && existingSource === "metadata"
        ? { ...repo, breakdown: { ...(repo.breakdown || {}), tldr: "", tldr_source: "" } }
        : repo;

    const generated = buildEditorialTldr({ markdown, repo: repoInput });
    const nextTldr = typeof generated?.text === "string" ? generated.text.trim() : "";

    if (!isValidTldr(nextTldr)) {
      if (existingValid) {
        stats.keptExistingValid += 1;
      } else {
        stats.failedInvalid += 1;
      }
      return;
    }

    const nextSource = hasReadme ? "readme" : "metadata";
    // Avoid churning unchanged metadata TL;DRs on existing repos.
    if (!isNew && existingValid && existingTldr === nextTldr && existingSource === nextSource) {
      stats.keptExistingValid += 1;
      return;
    }

    updatesBySlug.set(repo.repo.toLowerCase(), {
      ...(repo.breakdown && typeof repo.breakdown === "object" ? repo.breakdown : {}),
      tldr: nextTldr,
      tldr_source: nextSource,
    });

    if (nextSource === "readme") stats.updatedFromReadme += 1;
    else stats.updatedFromMetadata += 1;
  });

  const updatedRepos = repos.map((repo) => {
    const key = typeof repo?.repo === "string" ? repo.repo.toLowerCase() : "";
    const nextBreakdown = updatesBySlug.get(key);
    if (!nextBreakdown) return repo;
    return {
      ...repo,
      breakdown: nextBreakdown,
    };
  });

  return { repos: updatedRepos, stats, existingTargeted: existingTargets.length };
}

function parseArgs(argv) {
  const opts = {
    file: DEFAULT_REPOS_PATH,
    before: null,
    fetchReadmes: false,
    maxFetch: 100,
    concurrency: 6,
    onlyNew: false,
    dryRun: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--file" && argv[i + 1]) {
      opts.file = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg === "--before" && argv[i + 1]) {
      opts.before = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg === "--max-fetch" && argv[i + 1]) {
      opts.maxFetch = Math.max(0, Number.parseInt(argv[i + 1], 10) || 0);
      i += 1;
    } else if (arg === "--concurrency" && argv[i + 1]) {
      opts.concurrency = Math.max(1, Number.parseInt(argv[i + 1], 10) || 6);
      i += 1;
    } else if (arg === "--fetch-readmes") {
      opts.fetchReadmes = true;
    } else if (arg === "--only-new") {
      opts.onlyNew = true;
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    }
  }
  return opts;
}

async function runCli() {
  const opts = parseArgs(process.argv.slice(2));
  const raw = await fs.readFile(opts.file, "utf-8");
  const repos = JSON.parse(raw);
  if (!Array.isArray(repos) || repos.length === 0) {
    throw new Error(`${opts.file} must contain a non-empty JSON array of repositories.`);
  }

  let previousSlugs = null;
  if (opts.before) {
    try {
      const beforeRaw = await fs.readFile(opts.before, "utf-8");
      const beforeList = JSON.parse(beforeRaw);
      if (Array.isArray(beforeList)) {
        previousSlugs = new Set(
          beforeList
            .map((r) => (typeof r?.repo === "string" ? r.repo.toLowerCase() : ""))
            .filter(Boolean)
        );
      }
    } catch (err) {
      if (err?.code !== "ENOENT") {
        console.warn(`Warning: could not read --before file (${err.message}); continuing without baseline.`);
      }
    }
  }

  const { repos: updatedRepos, stats } = await generateTldrsForRepos(repos, {
    previousSlugs,
    onlyNew: opts.onlyNew,
    fetchReadmes: opts.fetchReadmes,
    maxFetch: opts.maxFetch,
    concurrency: opts.concurrency,
  });

  const changedCount = stats.updatedFromReadme + stats.updatedFromMetadata;
  console.log(
    `TL;DR sync summary: total=${stats.total} new=${stats.newDetected} targeted=${stats.targeted} ` +
      `readme=${stats.updatedFromReadme} metadata=${stats.updatedFromMetadata} ` +
      `kept=${stats.keptExistingValid} protected=${stats.skippedProtected} failed=${stats.failedInvalid}`
  );

  if (!opts.dryRun && changedCount > 0) {
    await atomicWriteJson(opts.file, updatedRepos);
    console.log(`Saved ${changedCount} TL;DR update(s) atomically to ${opts.file}`);
  } else if (opts.dryRun) {
    console.log("Dry run complete; no files written.");
  } else {
    console.log("No TL;DR changes required.");
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  runCli().catch((err) => {
    console.error("generate_tldrs failed:", err);
    process.exit(1);
  });
}
