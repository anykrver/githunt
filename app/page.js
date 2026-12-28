import { Suspense } from "react";
import CollectionsView from "@/components/CollectionsView";
import DirectoryView from "@/components/DirectoryView";
import {
  FEATURED_COLLECTION_IDS,
  summarizeCollectionCard,
} from "@/lib/collections";
import { SITE_NAME, SITE_URL, serializeJsonLd } from "@/lib/seo";
import {
  getAlternativesCatalogCached,
  getInitialCatalogProps,
  getResolvedCollectionsCached,
} from "@/lib/serverRepos";

const WEBSITE_STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      alternateName: ["githunt.tech", "Githunt Directory"],
      url: `${SITE_URL}/`,
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/android-chrome-512x512.png`,
        width: 512,
        height: 512,
      },
    },
  ],
};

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
    allCollections,
  ] = await Promise.all([
    getInitialCatalogProps({
      browseMode: "all",
      sortBy: "trending",
      limit: 50,
    }),
    getAlternativesCatalogCached(),
    getResolvedCollectionsCached(),
  ]);

  const initialTopAlternatives = alternativesCatalog.map((entry) => ({
    name: entry.name,
    count: entry.count,
  }));

  const byColId = new Map(
    (allCollections || []).map((col) => [String(col.id || "").toLowerCase(), col])
  );
  const initialFeaturedCollections = FEATURED_COLLECTION_IDS.map((id) =>
    byColId.get(id.toLowerCase())
  )
    .filter(Boolean)
    .map(summarizeCollectionCard);

  return (
    <DirectoryView
      mode="all"
      initialRepos={initialRepos}
      initialBrowseCounts={initialBrowseCounts}
      initialTotalCount={initialTotalCount}
      initialLatestDate={initialLatestDate}
      initialAlternativesCount={alternativesCatalog.length}
      initialTopAlternatives={initialTopAlternatives}
      initialFeaturedCollections={initialFeaturedCollections}
    />
  );
}

export default function HomePage({ searchParams }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(WEBSITE_STRUCTURED_DATA),
        }}
      />
      <Suspense
        fallback={
          <main id="main-content" tabIndex={-1} className="w-full flex-1 focus:outline-none">
            <div className="mx-auto flex min-h-[calc(100svh-var(--site-bar-h))] max-w-[1160px] flex-col items-center justify-center px-4 py-12">
              <div className="h-8 w-64 rounded-full bg-[#e5e7eb]/70 dark:bg-[#17191b]" />
              <div className="mt-6 h-16 w-full max-w-[680px] rounded-xl bg-[#e5e7eb]/70 dark:bg-[#17191b]" />
              <div className="mt-7 h-16 w-full max-w-[760px] rounded-[14px] border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
            </div>
          </main>
        }
      >
        <HomeContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
