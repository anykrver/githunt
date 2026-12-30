import fs from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import {
  buildAlternativesCatalog,
  computeAreaCounts,
  computeBrowseCounts,
  filterRepos,
  sortRepos,
} from "./catalogEngine.js";
import { resolveCollections } from "./collections.js";
import {
  DEFAULT_REFERENCE_DATE_ISO,
  extractReposList,
  formatSlugTitle,
  getLatestRepoDate,
  normalizeRepo,
  safeDecodeURIComponent,
} from "./repos.js";
import { fetchRepoSignals } from "./repoSignals.js";

const REPOS_FILE_PATH = path.join(process.cwd(), "public", "data", "repos.json");

let cachedFileSignature = "";
let cachedDataset = null;
let inFlightRead = null;

function getReferenceNowMs(latestDate) {
  const parsed = latestDate ? Date.parse(`${latestDate}T00:00:00Z`) : NaN;
  return Number.isNaN(parsed) ? Date.parse(DEFAULT_REFERENCE_DATE_ISO) : parsed;
}

function buildDatasetIndex(repos) {
  const bySlug = new Map();
  const areasSet = new Set();
  for (const repo of repos) {
    if (repo?.repo) {
      bySlug.set(repo.repo.toLowerCase(), repo);
    }
    if (repo?.area) {
      areasSet.add(repo.area);
    }
  }
  return {
    repos,
    latestDate: getLatestRepoDate(repos),
    bySlug,
    areas: Array.from(areasSet),
  };
}

async function readDatasetFromDisk() {
  try {
    const stat = await fs.stat(REPOS_FILE_PATH);
    const signature = `${stat.mtimeMs}:${stat.size}`;
    if (cachedDataset && cachedFileSignature === signature) {
      return cachedDataset;
    }

    if (inFlightRead) {
      return inFlightRead;
    }

    inFlightRead = (async () => {
      try {
        const raw = await fs.readFile(REPOS_FILE_PATH, "utf-8");
        const list = extractReposList(JSON.parse(raw))
          .filter((item) => item && typeof item === "object")
          .map(normalizeRepo)
          .filter((item) => Boolean(item.repo));

        if (list.length > 0) {
          cachedDataset = buildDatasetIndex(list);
          cachedFileSignature = signature;
          return cachedDataset;
        }
      } finally {
        inFlightRead = null;
      }
      return cachedDataset || buildDatasetIndex([]);
    })();

    return await inFlightRead;
  } catch (err) {
    console.error("Failed to read public/data/repos.json:", err);
  }

  return cachedDataset || buildDatasetIndex([]);
}

export async function getAllReposCached() {
  "use cache";
  cacheLife("hours");
  const { repos, latestDate } = await readDatasetFromDisk();
  return { repos, latestDate };
}

export async function getResolvedCollectionsCached() {
  "use cache";
  cacheLife("hours");

  const { repos } = await readDatasetFromDisk();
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

  const { repos, latestDate } = await readDatasetFromDisk();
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

  const target = `${safeDecodeURIComponent(owner)}/${safeDecodeURIComponent(name)}`.toLowerCase();
  const { bySlug } = await readDatasetFromDisk();
  return bySlug.get(target) || null;
}

export async function getAlternativesCatalogCached() {
  "use cache";
  cacheLife("hours");

  const { repos } = await readDatasetFromDisk();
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

  const { areas } = await readDatasetFromDisk();
  return areas;
}

export async function getAreasWithSubareasCached() {
  "use cache";
  cacheLife("hours");

  const { repos } = await readDatasetFromDisk();
  const areaCounts = computeAreaCounts(repos, { hideAi: false });
  const subareasByArea = new Map();

  for (const item of repos) {
    if (!item?.area || !item?.subarea) continue;
    const areaKey = item.area.toLowerCase();
    if (!subareasByArea.has(areaKey)) {
      subareasByArea.set(areaKey, new Map());
    }
    const subMap = subareasByArea.get(areaKey);
    const prev = subMap.get(item.subarea) || {
      count: 0,
      weeklyStars: 0,
      totalStars: 0,
      repos: [],
    };
    prev.count += 1;
    prev.weeklyStars += Number(item.starsThisWeek) || 0;
    prev.totalStars += Number(item.stars) || 0;
    prev.repos.push(item);
    subMap.set(item.subarea, prev);
  }

  return areaCounts.map((area) => {
    const subMap = subareasByArea.get(area.value.toLowerCase());
    const subareas = subMap
      ? Array.from(subMap.entries())
          .map(([slug, stats]) => {
            const growthPct =
              stats.totalStars > 0
                ? (stats.weeklyStars / stats.totalStars) * 100
                : 0;
            const topRepos = [...stats.repos]
              .sort(
                (a, b) =>
                  (Number(b.starsThisWeek) || 0) -
                    (Number(a.starsThisWeek) || 0) ||
                  (Number(b.stars) || 0) - (Number(a.stars) || 0)
              )
              .slice(0, 3)
              .map((r) => ({
                repo: r.repo,
                ownerId: r.ownerId ?? null,
                line: r.line || r.description || "",
              }));
            return {
              slug,
              label: formatSlugTitle(slug),
              count: stats.count,
              weeklyStars: stats.weeklyStars,
              totalStars: stats.totalStars,
              growthPct,
              trending: stats.count >= 3 && growthPct >= 1.2,
              topRepos,
            };
          })
          .sort((a, b) => b.count - a.count)
      : [];
    return {
      ...area,
      subareas,
    };
  });
}

export async function getRepoSignalsCached(owner, name) {
  "use cache";

  const decodedOwner = safeDecodeURIComponent(owner);
  const decodedName = safeDecodeURIComponent(name);
  const githubToken = (
    process.env.GITHUB_TOKEN ||
    process.env.GH_TOKEN ||
    ""
  ).trim();
  const signals = await fetchRepoSignals(decodedOwner, decodedName, undefined, {
    githubToken,
  });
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
