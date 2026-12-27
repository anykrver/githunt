import { Suspense } from "react";
import CollectionsView from "@/components/CollectionsView";
import DirectoryView from "@/components/DirectoryView";
import {
  getAlternativesCatalogCached,
  getInitialCatalogProps,
  getResolvedCollectionsCached,
} from "@/lib/serverRepos";

async function HomeContent({ searchParams }) {
  const sp = await searchParams;
  const colParam = typeof sp?.col === "string" ? sp.col.trim() : "";

  if (colParam) {
    const collections = await getResolvedCollectionsCached();
    return (
      <CollectionsView colParam={colParam} initialCollections={collections} />
    );
  }

  const [
    {
      initialRepos,
      initialBrowseCounts,
      initialTotalCount,
      initialLatestDate,
    },
    alternativesCatalog,
  ] = await Promise.all([
    getInitialCatalogProps({
      browseMode: "all",
      sortBy: "trending",
      limit: 50,
    }),
    getAlternativesCatalogCached(),
  ]);

  const initialTopAlternatives = alternativesCatalog.map((entry) => ({
    name: entry.name,
    count: entry.count,
  }));

  return (
    <DirectoryView
      mode="all"
      initialRepos={initialRepos}
      initialBrowseCounts={initialBrowseCounts}
      initialTotalCount={initialTotalCount}
      initialLatestDate={initialLatestDate}
      initialAlternativesCount={alternativesCatalog.length}
      initialTopAlternatives={initialTopAlternatives}
    />
  );
}

export default function HomePage({ searchParams }) {
  return (
    <Suspense
      fallback={
        <main className="w-full flex-1">
          <div className="mx-auto flex min-h-[min(calc(100svh-56px-120px),740px)] max-w-[1160px] flex-col items-center justify-center px-4 py-12">
            <div className="h-8 w-64 rounded-full bg-[#e5e7eb]/70 dark:bg-[#17191b]" />
            <div className="mt-6 h-16 w-full max-w-[680px] rounded-xl bg-[#e5e7eb]/70 dark:bg-[#17191b]" />
            <div className="mt-7 h-16 w-full max-w-[760px] rounded-[14px] border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
          </div>
        </main>
      }
    >
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}
