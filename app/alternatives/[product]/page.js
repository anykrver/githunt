import { Suspense } from "react";
import AlternativeDetailView from "@/components/alternatives/AlternativeDetailView";
import { getAlternativePath } from "@/lib/repos";
import { buildPageMetadata } from "@/lib/seo";
import { getAlternativeEntryCached } from "@/lib/serverRepos";

export async function generateMetadata({ params }) {
  const { product } = await params;
  const decoded = decodeURIComponent(product);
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
  });
}

async function AlternativeProductContent({ params }) {
  const { product } = await params;
  const decoded = decodeURIComponent(product);
  const { entry, related } = await getAlternativeEntryCached(decoded);
  return (
    <AlternativeDetailView
      productName={decoded}
      initialEntry={entry}
      initialRelatedProducts={related}
    />
  );
}

export default function AlternativeProductPage({ params }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6">
          <div className="mb-4 h-6 w-40 rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
          <div className="h-64 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
        </main>
      }
    >
      <AlternativeProductContent params={params} />
    </Suspense>
  );
}
