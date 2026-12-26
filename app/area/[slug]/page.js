import { Suspense } from "react";
import DirectoryView from "@/components/DirectoryView";
import { formatAreaLabel } from "@/lib/repos";
import { buildPageMetadata } from "@/lib/seo";
import { getAreasListCached, getInitialCatalogProps } from "@/lib/serverRepos";

export async function generateStaticParams() {
  const areas = await getAreasListCached();
  if (areas.length === 0) return [{ slug: "ai" }, { slug: "dev" }];
  return areas.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const label = formatAreaLabel(decoded);
  return buildPageMetadata({
    title: label,
    description: `Open-source repositories in ${label}, ranked by real momentum.`,
    path: `/area/${encodeURIComponent(decoded)}`,
    ogTitle: `${label} Open-Source Repos — Githunt`,
    imageAlt: `${label} open-source repositories on Githunt`,
  });
}

async function AreaDirectory({ params }) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const {
    initialRepos,
    initialBrowseCounts,
    initialTotalCount,
    initialLatestDate,
  } = await getInitialCatalogProps({
    browseMode: "all",
    areaSlug: decoded,
    sortBy: "trending",
    limit: 50,
  });

  return (
    <DirectoryView
      mode="area"
      areaSlug={slug}
      initialRepos={initialRepos}
      initialBrowseCounts={initialBrowseCounts}
      initialTotalCount={initialTotalCount}
      initialLatestDate={initialLatestDate}
    />
  );
}

export default function AreaPage({ params }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-16">
          <div className="h-48 animate-pulse rounded-2xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
        </main>
      }
    >
      <AreaDirectory params={params} />
    </Suspense>
  );
}
