import fs from "node:fs/promises";
import path from "node:path";
import { Suspense } from "react";
import DirectoryView from "@/components/DirectoryView";
import { extractReposList, formatAreaLabel } from "@/lib/repos";

export async function generateStaticParams() {
  try {
    const filePath = path.join(process.cwd(), "public", "data", "repos.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const repos = extractReposList(JSON.parse(raw));
    const areas = Array.from(
      new Set(repos.map((r) => r?.area).filter(Boolean))
    );
    return areas.map((slug) => ({ slug }));
  } catch {
    return [{ slug: "ai" }, { slug: "dev" }];
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const label = formatAreaLabel(decodeURIComponent(slug));
  return {
    title: `${label} — Githunt`,
    description: `Open-source repositories in ${label}.`,
  };
}

async function AreaDirectory({ params }) {
  const { slug } = await params;
  return <DirectoryView mode="area" areaSlug={slug} />;
}

export default function AreaPage({ params }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[880px] flex-1 px-4 pt-4 pb-16">
          <div className="divide-y divide-[#1f1f23] border-t border-[#1f1f23]">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="flex gap-3.5 py-4">
                <div className="h-9 w-9 shrink-0 animate-pulse rounded-md bg-[#111114]" />
                <div className="flex-1">
                  <div className="h-4 w-48 animate-pulse rounded bg-[#111114]" />
                  <div className="mt-2 h-3.5 w-3/4 animate-pulse rounded bg-[#111114]" />
                </div>
              </div>
            ))}
          </div>
        </main>
      }
    >
      <AreaDirectory params={params} />
    </Suspense>
  );
}
