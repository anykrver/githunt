import {
  formatAreaLabel,
  formatCompactNumber,
  getLanguageColor,
  getRepoPath,
  getStarsToday,
  splitRepoName,
} from "./repos.js";

export const SITE_URL = "https://www.githunt.tech";
export const SITE_NAME = "Githunt";
export const DEFAULT_OG_IMAGE_PATH = "/og-image.png";
export const DEFAULT_OG_IMAGE_ALT =
  "Githunt — Open-source repos ranked by real momentum";
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_SIZE = {
  width: OG_IMAGE_WIDTH,
  height: OG_IMAGE_HEIGHT,
};
export const OG_IMAGE_CONTENT_TYPE = "image/png";

export function getRepoOgImagePath(repoSlug) {
  const repoPath = getRepoPath(repoSlug);
  if (repoPath === "/") return DEFAULT_OG_IMAGE_PATH;
  return `${repoPath}/opengraph-image`;
}

export function truncateText(text, maxLength = 112) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean || clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const lastHyphen = Math.max(sliced.lastIndexOf("-"), sliced.lastIndexOf("_"));
  const minCut = Math.floor(maxLength * 0.6);
  const breakIdx =
    lastSpace >= minCut
      ? lastSpace
      : lastHyphen >= minCut
        ? lastHyphen
        : -1;
  const cut = breakIdx >= 0 ? sliced.slice(0, breakIdx) : sliced;
  return `${cut.replace(/[,:;.\-_–—\s]+$/, "")}…`;
}

export function getRepoNameFontSize(name) {
  const len = String(name || "").length;
  if (len <= 16) return 76;
  if (len <= 24) return 64;
  if (len <= 36) return 52;
  if (len <= 52) return 42;
  return 34;
}

export function buildRepoOgViewModel({ owner, name, repo }) {
  const slug = repo?.repo || `${owner}/${name}`;
  const split = splitRepoName(slug);
  const resolvedOwner = split.owner || owner;
  const resolvedName = split.name || name;
  const displayName = truncateText(resolvedName, 64);
  const rawDescription =
    repo?.line ||
    repo?.description ||
    "Open-source GitHub repository tracked with real momentum on Githunt.";
  const description = truncateText(rawDescription, 118);

  const stars = Number.isFinite(repo?.stars) ? repo.stars : null;
  const starsThisWeek = Number.isFinite(repo?.starsThisWeek)
    ? repo.starsThisWeek
    : 0;
  const starsToday = repo ? getStarsToday(repo) : 0;
  const language = repo?.language || null;
  const license =
    repo?.license &&
    repo.license !== "NOASSERTION" &&
    repo.license !== "Other"
      ? repo.license
      : null;
  const areaLabel = repo?.area ? formatAreaLabel(repo.area) : null;
  const rank =
    Number.isFinite(repo?.rank) && repo.rank > 0 && repo.rank <= 100
      ? repo.rank
      : null;
  const alternativeTo =
    Array.isArray(repo?.alternativeTo) && repo.alternativeTo.length > 0
      ? String(repo.alternativeTo[0] || "").trim()
      : "";

  let momentumLabel = null;
  if (starsThisWeek >= 20) {
    momentumLabel = `+${formatCompactNumber(starsThisWeek)} this week`;
  } else if (starsToday > 0) {
    momentumLabel = `+${formatCompactNumber(starsToday)} today`;
  }

  return {
    slug,
    owner: resolvedOwner,
    name: displayName,
    nameFontSize: getRepoNameFontSize(displayName),
    ownerInitials: (resolvedOwner || "GH").slice(0, 2).toUpperCase(),
    ownerId: repo?.ownerId ?? null,
    description,
    starsLabel: stars !== null ? `${formatCompactNumber(stars)} stars` : null,
    momentumLabel,
    language,
    languageColor: language ? getLanguageColor(language) : null,
    license: license ? truncateText(license, 16) : null,
    areaLabel,
    rank,
    alternativeLabel: alternativeTo
      ? `Alt to ${truncateText(alternativeTo, 20)}`
      : null,
    isIndexed: Boolean(repo),
  };
}

export function buildOgImage(
  alt = DEFAULT_OG_IMAGE_ALT,
  url = DEFAULT_OG_IMAGE_PATH
) {
  return {
    url,
    width: 1200,
    height: 630,
    alt,
  };
}

export function serializeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildBreadcrumbJsonLd(items = []) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url.startsWith("http")
        ? item.url
        : `${SITE_URL}${item.url === "/" ? "/" : item.url}`,
    })),
  };
}

export function buildPageMetadata({
  title,
  description,
  path = "/",
  ogTitle,
  ogDescription,
  imageUrl = DEFAULT_OG_IMAGE_PATH,
  imageAlt = DEFAULT_OG_IMAGE_ALT,
  type = "website",
  robots = undefined,
}) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl =
    normalizedPath === "/" ? SITE_URL : `${SITE_URL}${normalizedPath}`;
  const safeDescription = truncateText(description, 160);
  const resolvedOgTitle = ogTitle || title;
  const resolvedOgDescription = ogDescription
    ? truncateText(ogDescription, 200)
    : safeDescription;
  const image = buildOgImage(imageAlt, imageUrl);

  const meta = {
    title,
    description: safeDescription,
    alternates: {
      canonical: normalizedPath,
    },
    openGraph: {
      title: resolvedOgTitle,
      description: resolvedOgDescription,
      url: canonicalUrl,
      siteName: SITE_NAME,
      type,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: resolvedOgTitle,
      description: resolvedOgDescription,
      images: [imageUrl],
    },
  };

  if (robots) {
    meta.robots = robots;
  }

  return meta;
}
