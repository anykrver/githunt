import { Suspense } from "react";
import DirectoryView from "@/components/DirectoryView";
import { formatAreaLabel, safeDecodeURIComponent } from "@/lib/repos";
import {
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { getAreasListCached, getInitialCatalogProps } from "@/lib/serverRepos";

export async function generateStaticParams() {
  const areas = await getAreasListCached();
  if (areas.length === 0) return [{ slug: "ai" }, { slug: "dev" }];
  return areas.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const decoded = safeDecodeURIComponent(slug);
  const label = formatAreaLabel(decoded);
  const areas = await getAreasListCached();
  const isKnownArea = areas.some(
    (area) => area.toLowerCase() === decoded.toLowerCase()
  );

  return buildPageMetadata({
    title: label,
    description: `Open-source repositories in ${label}, ranked by real momentum.`,
    path: `/area/${encodeURIComponent(decoded)}`,
    ogTitle: `${label} Open-Source Repos — Githunt`,
    imageAlt: `${label} open-source repositories on Githunt`,
    robots: isKnownArea ? undefined : { index: false, follow: true },
  });
}

async function AreaDirectory({ params }) {
  const { slug } = await params;
  const decoded = safeDecodeURIComponent(slug);
  const label = formatAreaLabel(decoded);
  const areaPath = `/area/${encodeURIComponent(decoded)}`;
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

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `${label} Open-Source Repositories`,
        description: `Open-source repositories in ${label}, ranked by real momentum.`,
        url: `${SITE_URL}${areaPath}`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", url: "/" },
        { name: "Areas", url: "/areas" },
        { name: label, url: areaPath },
      ]),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />
      <DirectoryView
        mode="area"
        areaSlug={slug}
        initialRepos={initialRepos}
        initialBrowseCounts={initialBrowseCounts}
        initialTotalCount={initialTotalCount}
        initialLatestDate={initialLatestDate}
      />
    </>
  );
}

export default function AreaPage({ params }) {
  return (
    <Suspense
      fallback={
        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-16 focus:outline-none">
          <div className="h-48 animate-pulse rounded-2xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
        </main>
      }
    >
      <AreaDirectory params={params} />
    </Suspense>
  );
}
