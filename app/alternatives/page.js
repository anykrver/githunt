import { Suspense } from "react";
import AlternativesDirectory from "@/components/alternatives/AlternativesDirectory";
import {
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { getAlternativesDirectoryCached } from "@/lib/serverRepos";

export const metadata = buildPageMetadata({
  title: "Open-Source Alternatives",
  description:
    "Browse commercial software products mapped to open-source GitHub alternatives.",
  path: "/alternatives",
  ogTitle: "Open-Source Alternatives — Githunt",
  ogDescription:
    "Browse commercial software products mapped to open-source GitHub alternatives.",
  imageAlt: "Open-Source Alternatives on Githunt",
});

const ALTERNATIVES_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      name: "Open-Source Alternatives Directory",
      description:
        "Browse commercial software products mapped to open-source GitHub alternatives.",
      url: `${SITE_URL}/alternatives`,
    },
    buildBreadcrumbJsonLd([
      { name: "Home", url: "/" },
      { name: "Alternatives", url: "/alternatives" },
    ]),
  ],
};

async function AlternativesRouteContent() {
  const catalog = await getAlternativesDirectoryCached();
  return <AlternativesDirectory initialCatalog={catalog} />;
}

export default function AlternativesPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(ALTERNATIVES_JSON_LD),
        }}
      />
      <Suspense
        fallback={
          <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-20 focus:outline-none">
            <div className="mb-6 h-20 rounded-lg bg-[#E0E0E0]/60 dark:bg-[#1a1a19]" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="h-36 rounded-lg border border-[#E0E0E0] bg-[#ffffff] dark:border-[#2d2d2a] dark:bg-[#1a1a19]" />
              <div className="h-36 rounded-lg border border-[#E0E0E0] bg-[#ffffff] dark:border-[#2d2d2a] dark:bg-[#1a1a19]" />
            </div>
          </main>
        }
      >
        <AlternativesRouteContent />
      </Suspense>
    </>
  );
}
