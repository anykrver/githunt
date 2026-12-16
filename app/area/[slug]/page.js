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
        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-16">
          <div className="h-48 animate-pulse rounded-2xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
        </main>
      }
    >
      <AreaDirectory params={params} />
    </Suspense>
  );
}
