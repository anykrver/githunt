import fs from "node:fs/promises";
import path from "node:path";
import { Suspense } from "react";
import RepoDetailView from "@/components/repo/RepoDetailView";
import { extractReposList, normalizeRepo } from "@/lib/repos";

async function findRepoMeta(owner, name) {
  const target = `${decodeURIComponent(owner)}/${decodeURIComponent(name)}`.toLowerCase();
  try {
    const filePath = path.join(process.cwd(), "public", "data", "repos.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const repos = extractReposList(JSON.parse(raw));
    return repos.find((r) => (r?.repo || "").toLowerCase() === target) || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }) {
  const { owner, name } = await params;
  const slug = `${decodeURIComponent(owner)}/${decodeURIComponent(name)}`;
  const match = await findRepoMeta(owner, name);
  return {
    title: `${slug} — Githunt`,
    description:
      match?.line ||
      match?.description ||
      `Open-source repository details, momentum, and README for ${slug}.`,
  };
}

async function RepoDetailRouteContent({ params }) {
  const { owner, name } = await params;
  const slug = `${decodeURIComponent(owner)}/${decodeURIComponent(name)}`;
  const match = await findRepoMeta(owner, name);
  const initialRepo = match ? normalizeRepo(match) : null;
  return <RepoDetailView repoSlug={slug} initialRepo={initialRepo} />;
}

export default function RepoDetailPage({ params }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6">
          <div className="mb-4 h-6 w-36 rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
          <div className="h-44 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
        </main>
      }
    >
      <RepoDetailRouteContent params={params} />
    </Suspense>
  );
}
