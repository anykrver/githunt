import { Suspense } from "react";
import RepoDetailView from "@/components/repo/RepoDetailView";
import { getRepoPath } from "@/lib/repos";
import { buildPageMetadata, getRepoOgImagePath } from "@/lib/seo";
import { findRepoByOwnerName, getRepoSignalsCached } from "@/lib/serverRepos";

export async function generateMetadata({ params }) {
  const { owner, name } = await params;
  const decodedOwner = decodeURIComponent(owner);
  const decodedName = decodeURIComponent(name);
  const match = await findRepoByOwnerName(decodedOwner, decodedName);
  const slug = match?.repo || `${decodedOwner}/${decodedName}`;
  const description =
    match?.line ||
    match?.description ||
    `Open-source repository details, momentum, and README for ${slug}.`;

  return buildPageMetadata({
    title: slug,
    description,
    path: getRepoPath(slug),
    ogTitle: `${slug} — Githunt`,
    ogDescription: description,
    imageUrl: getRepoOgImagePath(slug),
    imageAlt: `${slug} on Githunt`,
  });
}

async function RepoDetailRouteContent({ params }) {
  const { owner, name } = await params;
  const decodedOwner = decodeURIComponent(owner);
  const decodedName = decodeURIComponent(name);
  const slug = `${decodedOwner}/${decodedName}`;
  const [initialRepo, initialSignals] = await Promise.all([
    findRepoByOwnerName(decodedOwner, decodedName),
    getRepoSignalsCached(decodedOwner, decodedName).catch(() => null),
  ]);
  return (
    <RepoDetailView
      key={slug.toLowerCase()}
      repoSlug={slug}
      initialRepo={initialRepo}
      initialSignals={initialSignals}
    />
  );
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
