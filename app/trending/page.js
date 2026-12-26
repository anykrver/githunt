import DirectoryView from "@/components/DirectoryView";
import { buildPageMetadata } from "@/lib/seo";
import { getInitialCatalogProps } from "@/lib/serverRepos";

export const metadata = buildPageMetadata({
  title: "Trending Open-Source Repos",
  description: "Open-source repositories ranked by weekly star momentum.",
  path: "/trending",
  ogTitle: "Trending Open-Source Repos — Githunt",
  imageAlt: "Trending open-source repositories on Githunt",
});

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
    <DirectoryView
      mode="trending"
      initialRepos={initialRepos}
      initialBrowseCounts={initialBrowseCounts}
      initialTotalCount={initialTotalCount}
      initialLatestDate={initialLatestDate}
    />
  );
}
