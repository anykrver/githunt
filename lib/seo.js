export const SITE_URL = "https://www.githunt.tech";
export const SITE_NAME = "Githunt";
export const DEFAULT_OG_IMAGE_PATH = "/og-image.png";
export const DEFAULT_OG_IMAGE_ALT =
  "Githunt — Open-source repos ranked by real momentum";

export function buildOgImage(alt = DEFAULT_OG_IMAGE_ALT) {
  return {
    url: DEFAULT_OG_IMAGE_PATH,
    width: 1200,
    height: 630,
    alt,
  };
}

export function buildPageMetadata({
  title,
  description,
  path = "/",
  ogTitle,
  ogDescription,
  imageAlt = DEFAULT_OG_IMAGE_ALT,
  type = "website",
}) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl =
    normalizedPath === "/" ? SITE_URL : `${SITE_URL}${normalizedPath}`;
  const resolvedOgTitle = ogTitle || title;
  const resolvedOgDescription = ogDescription || description;
  const image = buildOgImage(imageAlt);

  return {
    title,
    description,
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
      images: [DEFAULT_OG_IMAGE_PATH],
    },
  };
}
