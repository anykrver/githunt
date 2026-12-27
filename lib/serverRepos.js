import fs from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import {
  buildAlternativesCatalog,
  computeBrowseCounts,
  filterRepos,
  sortRepos,
} from "./catalogEngine.js";
import { resolveCollections } from "./collections.js";
import { extractReposList, normalizeRepo } from "./repos.js";
import { fetchRepoSignals } from "./repoSignals.js";

const REPOS_FILE_PATH = path.join(process.cwd(), "public", "data", "repos.json");

let lastKnownGoodRepos = [];
let lastKnownGoodLatestDate = null;

function computeLatestDate(repos) {
  let maxDate = "";
  for (const r of repos) {
    const d = (r.pushedAt || r.firstSeen || "").slice(0, 10);
    if (d > maxDate) maxDate = d;
  }
  return maxDate || null;
}

function getReferenceNowMs(latestDate) {
  const parsed = latestDate ? Date.parse(`${latestDate}T00:00:00Z`) : NaN;
  return Number.isNaN(parsed) ? Date.parse("2026-12-22T00:00:00Z") : parsed;
}

async function readReposFromDisk() {
  try {
    const raw = await fs.readFile(REPOS_FILE_PATH, "utf-8");
    const list = extractReposList(JSON.parse(raw))
      .filter((item) => item && typeof item === "object")
      .map(normalizeRepo)
      .filter((item) => Boolean(item.repo));

    if (list.length > 0) {
      lastKnownGoodRepos = list;
      lastKnownGoodLatestDate = computeLatestDate(list);
      return {
        repos: list,
        latestDate: lastKnownGoodLatestDate,
      };
    }
  } catch (err) {
    console.error("Failed to read public/data/repos.json:", err);
  }

  return {
    repos: lastKnownGoodRepos,
    latestDate: lastKnownGoodLatestDate,
  };
}

export async function getAllReposCached() {
  "use cache";
  cacheLife("hours");
  return readReposFromDisk();
}

export async function getResolvedCollectionsCached() {
  "use cache";
  cacheLife("hours");

  const { repos } = await readReposFromDisk();
  const resolved = resolveCollections(repos);
  return resolved.map((col) => ({
    id: col.id,
    title: col.title,
    intro: col.intro,
    totalNeeds: col.totalNeeds,
    picks: col.picks.map((pick) => ({
      need: pick.need,
      products: pick.products,
      repo: {
        repo: pick.repo.repo,
        ownerId: pick.repo.ownerId,
        line: pick.repo.line,
        description: pick.repo.line ? "" : pick.repo.description,
        language: pick.repo.language,
        stars: pick.repo.stars,
        starsToday: pick.repo.starsToday,
        starsThisWeek: pick.repo.starsThisWeek,
      },
    })),
  }));
}

export async function getInitialCatalogProps({
  browseMode = "all",
  areaSlug = null,
  sortBy = "trending",
  limit = 50,
} = {}) {
  "use cache";
  cacheLife("hours");

  const { repos, latestDate } = await readReposFromDisk();
  const referenceNowMs = getReferenceNowMs(latestDate);

  const browseCounts = computeBrowseCounts(repos, {
    hideAi: false,
    savedMap: {},
    referenceNowMs,
  });

  const filtered = filterRepos(repos, {
    hideAi: false,
    effectiveArea: areaSlug ? String(areaSlug).toLowerCase() : null,
    browseMode,
    filters: {},
    searchQuery: "",
    referenceNowMs,
    savedMap: {},
  });

  const sorted = sortRepos(filtered, sortBy, {
    searchQuery: "",
    referenceNowMs,
    savedMap: {},
  });

  return {
    initialRepos: sorted.slice(0, limit),
    initialBrowseCounts: repos.length > 0 ? browseCounts : null,
    initialTotalCount: repos.length > 0 ? sorted.length : null,
    initialLatestDate: latestDate,
  };
}

export async function findRepoByOwnerName(owner, name) {
  "use cache";
  cacheLife("hours");

  const target = `${decodeURIComponent(owner)}/${decodeURIComponent(name)}`.toLowerCase();
  const { repos } = await readReposFromDisk();
  return repos.find((r) => (r?.repo || "").toLowerCase() === target) || null;
}

export async function getAlternativesCatalogCached() {
  "use cache";
  cacheLife("hours");

  const { repos } = await readReposFromDisk();
  return buildAlternativesCatalog(repos, { hideAi: false });
}

export async function getAlternativesDirectoryCached() {
  "use cache";
  cacheLife("hours");

  const catalog = await getAlternativesCatalogCached();
  return catalog.map((entry) => ({
    name: entry.name,
    count: entry.count,
    primaryArea: entry.primaryArea,
    primaryAreaLabel: entry.primaryAreaLabel,
    repos: entry.repos.slice(0, 8).map((r) => ({
      repo: r.repo,
      ownerId: r.ownerId,
    })),
  }));
}

export async function getAlternativeEntryCached(productName) {
  "use cache";
  cacheLife("hours");

  const catalog = await getAlternativesCatalogCached();
  const target = String(productName || "").trim().toLowerCase();
  const entry = catalog.find((p) => p.name.toLowerCase() === target) || null;
  if (!entry) return { entry: null, related: [] };

  const related = catalog
    .filter(
      (p) =>
        p.primaryArea === entry.primaryArea &&
        p.name.toLowerCase() !== entry.name.toLowerCase()
    )
    .slice(0, 12);

  return { entry, related };
}

export async function getAreasListCached() {
  "use cache";
  cacheLife("hours");

  const { repos } = await readReposFromDisk();
  return Array.from(new Set(repos.map((r) => r?.area).filter(Boolean)));
}

export async function getRepoSignalsCached(owner, name) {
  "use cache";

  const decodedOwner = decodeURIComponent(owner);
  const decodedName = decodeURIComponent(name);
  const signals = await fetchRepoSignals(decodedOwner, decodedName);
  const hasUsefulSignals = Boolean(
    (signals?.readme && signals.readme.trim()) ||
      Object.keys(signals?.manifests || {}).length > 0
  );
  if (hasUsefulSignals) {
    cacheLife("hours");
  } else {
    cacheLife("minutes");
  }
  return signals;
}
