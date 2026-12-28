import { Suspense } from "react";
import CollectionsView from "@/components/CollectionsView";
import {
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { getResolvedCollectionsCached } from "@/lib/serverRepos";

export const metadata = buildPageMetadata({
  title: "Collections",
  description:
    "The open-source stack for 20 kinds of work. Each need gets the top-ranked alternative to the product people usually pay for.",
  path: "/collections",
  ogTitle: "Collections — Githunt",
  ogDescription:
    "Curated open-source stacks for solopreneurs, teams, creators, designers, and engineers.",
  imageAlt: "Githunt Collections",
});

const COLLECTIONS_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      name: "Githunt Open-Source Collections",
      description:
        "Curated open-source stacks for solopreneurs, teams, creators, designers, and engineers.",
      url: `${SITE_URL}/collections`,
    },
    buildBreadcrumbJsonLd([
      { name: "Home", url: "/" },
      { name: "Collections", url: "/collections" },
    ]),
  ],
};

async function CollectionsRouteContent({ searchParams }) {
  const sp = await searchParams;
  const colParam = typeof sp?.col === "string" ? sp.col.trim() : "all";
  const collections = await getResolvedCollectionsCached();
  return (
    <CollectionsView
      colParam={colParam || "all"}
      initialCollections={collections}
    />
  );
}

export default function CollectionsPage({ searchParams }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(COLLECTIONS_JSON_LD),
        }}
      />
      <Suspense
        fallback={
          <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-20 focus:outline-none">
            <div className="mb-6 h-20 rounded-xl bg-[#e5e7eb]/60 dark:bg-[#17191b]" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="h-36 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
              <div className="h-36 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
            </div>
          </main>
        }
      >
        <CollectionsRouteContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
