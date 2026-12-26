import DirectoryView from "@/components/DirectoryView";
import { getInitialCatalogProps } from "@/lib/serverRepos";

export default async function HomePage() {
  const {
    initialRepos,
    initialBrowseCounts,
    initialTotalCount,
    initialLatestDate,
  } = await getInitialCatalogProps({
    browseMode: "all",
    sortBy: "trending",
    limit: 50,
  });

  return (
    <DirectoryView
      mode="all"
      initialRepos={initialRepos}
      initialBrowseCounts={initialBrowseCounts}
      initialTotalCount={initialTotalCount}
      initialLatestDate={initialLatestDate}
    />
  );
}
