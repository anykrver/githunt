import { cacheLife } from "next/cache";
import {
  DEFAULT_REFERENCE_DATE_ISO,
  getAlternativePath,
  getRepoPath,
} from "@/lib/repos";
import { SITE_URL } from "@/lib/seo";
import {
  getAllReposCached,
  getAlternativesCatalogCached,
  getAreasListCached,
} from "@/lib/serverRepos";

function toValidDate(input, fallback) {
  if (!input) return fallback;
  const ts = Date.parse(input);
  if (Number.isNaN(ts)) return fallback;
  return new Date(ts);
}

export default async function sitemap() {
  "use cache";
  cacheLife("hours");

  const [{ repos, latestDate }, alternativesCatalog, areas] = await Promise.all([
    getAllReposCached(),
    getAlternativesCatalogCached(),
    getAreasListCached(),
  ]);

  const fallbackDate = toValidDate(
    latestDate,
    new Date(DEFAULT_REFERENCE_DATE_ISO)
  );

  const staticRoutes = [
    {
      url: SITE_URL,
      lastModified: fallbackDate,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/trending`,
      lastModified: fallbackDate,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/alternatives`,
      lastModified: fallbackDate,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/collections`,
      lastModified: fallbackDate,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/areas`,
      lastModified: fallbackDate,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/how`,
      lastModified: fallbackDate,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${SITE_URL}/sitemap`,
      lastModified: fallbackDate,
      changeFrequency: "weekly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: fallbackDate,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const areaRoutes = areas.map((slug) => ({
    url: `${SITE_URL}/area/${encodeURIComponent(slug)}`,
    lastModified: fallbackDate,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const alternativeRoutes = alternativesCatalog
    .filter((entry) => entry.count >= 3)
    .map((entry) => ({
      url: `${SITE_URL}${getAlternativePath(entry.name)}`,
      lastModified: fallbackDate,
      changeFrequency: "weekly",
      priority: 0.75,
    }));

  const seenRepos = new Set();
  const repoRoutes = [];
  for (const repo of repos) {
    if (!repo?.repo || !repo.repo.includes("/")) continue;
    const repoPath = getRepoPath(repo.repo);
    if (repoPath === "/" || seenRepos.has(repoPath)) continue;
    seenRepos.add(repoPath);
    repoRoutes.push({
      url: `${SITE_URL}${repoPath}`,
      lastModified: toValidDate(repo.pushedAt || repo.firstSeen, fallbackDate),
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  return [...staticRoutes, ...areaRoutes, ...alternativeRoutes, ...repoRoutes];
}
