import DirectoryView from "@/components/DirectoryView";
import {
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { getInitialCatalogProps } from "@/lib/serverRepos";

export const metadata = buildPageMetadata({
  title: "Trending Open-Source Repos",
  description: "Open-source repositories ranked by weekly star momentum.",
  path: "/trending",
  ogTitle: "Trending Open-Source Repos — Githunt",
  imageAlt: "Trending open-source repositories on Githunt",
});

const TRENDING_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      name: "Trending Open-Source Repositories",
      description: "Open-source repositories ranked by weekly star momentum.",
      url: `${SITE_URL}/trending`,
    },
    buildBreadcrumbJsonLd([
      { name: "Home", url: "/" },
      { name: "Trending", url: "/trending" },
    ]),
  ],
};

export default async function TrendingPage() {
  const {
    initialRepos,
    initialBrowseCounts,
    initialTotalCount,
    initialLatestDate,
  } = await getInitialCatalogProps({
    browseMode: "trending",
    sortBy: "trending",
    limit: 50,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(TRENDING_JSON_LD),
        }}
      />
      <DirectoryView
        mode="trending"
        initialRepos={initialRepos}
        initialBrowseCounts={initialBrowseCounts}
        initialTotalCount={initialTotalCount}
        initialLatestDate={initialLatestDate}
      />
    </>
  );
}
