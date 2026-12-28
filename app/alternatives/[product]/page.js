import { Suspense } from "react";
import AlternativeDetailView from "@/components/alternatives/AlternativeDetailView";
import {
  getAlternativePath,
  getRepoPath,
  safeDecodeURIComponent,
} from "@/lib/repos";
import {
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";
import { getAlternativeEntryCached } from "@/lib/serverRepos";

export async function generateMetadata({ params }) {
  const { product } = await params;
  const decoded = safeDecodeURIComponent(product);
  const { entry } = await getAlternativeEntryCached(decoded);
  const resolvedName = entry?.name || decoded;
  const countText =
    entry && entry.count > 0
      ? `${entry.count} open-source GitHub ${entry.count === 1 ? "alternative" : "alternatives"}`
      : "Open-source GitHub alternatives";
  const description = `${countText} to ${resolvedName}, ranked by momentum and stars.`;

  return buildPageMetadata({
    title: `Alternatives to ${resolvedName}`,
    description,
    path: getAlternativePath(resolvedName),
    ogTitle: `Open-Source Alternatives to ${resolvedName} — Githunt`,
    ogDescription: description,
    imageAlt: `Open-source alternatives to ${resolvedName} on Githunt`,
    robots: entry ? undefined : { index: false, follow: true },
  });
}

function buildAlternativeJsonLd(entry) {
  const path = getAlternativePath(entry.name);
  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: "Home", url: "/" },
    { name: "Alternatives", url: "/alternatives" },
    { name: entry.name, url: path },
  ]);
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Open-source alternatives to ${entry.name}`,
    url: `${SITE_URL}${path}`,
    numberOfItems: entry.count,
    itemListElement: entry.repos.slice(0, 20).map((repo, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: repo.repo,
      url: `${SITE_URL}${getRepoPath(repo.repo)}`,
    })),
  };
  return {
    "@context": "https://schema.org",
    "@graph": [breadcrumbs, itemList],
  };
}

async function AlternativeProductContent({ params }) {
  const { product } = await params;
  const decoded = safeDecodeURIComponent(product);
  const { entry, related } = await getAlternativeEntryCached(decoded);
  const jsonLd = entry ? buildAlternativeJsonLd(entry) : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(jsonLd),
          }}
        />
      )}
      <AlternativeDetailView
        productName={decoded}
        initialEntry={entry}
        initialRelatedProducts={related}
      />
    </>
  );
}

export default function AlternativeProductPage({ params }) {
  return (
    <Suspense
      fallback={
        <div aria-busy="true" className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6">
          <div className="mb-4 h-6 w-40 rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
          <div className="h-64 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
        </div>
      }
    >
      <AlternativeProductContent params={params} />
    </Suspense>
  );
}
