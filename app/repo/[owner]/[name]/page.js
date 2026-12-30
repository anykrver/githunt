import { Suspense } from "react";
import RepoDetailView from "@/components/repo/RepoDetailView";
import {
  formatAreaLabel,
  getRepoPath,
  safeDecodeURIComponent,
  splitRepoName,
} from "@/lib/repos";
import {
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  getRepoOgImagePath,
  serializeJsonLd,
} from "@/lib/seo";
import { findRepoByOwnerName, getRepoSignalsCached } from "@/lib/serverRepos";

export async function generateMetadata({ params }) {
  const { owner, name } = await params;
  const decodedOwner = safeDecodeURIComponent(owner);
  const decodedName = safeDecodeURIComponent(name);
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
    robots: match ? undefined : { index: false, follow: true },
  });
}

function buildRepoJsonLd(repo, slug) {
  const repoPath = getRepoPath(slug);
  const canonicalUrl = `${SITE_URL}${repoPath}`;
  const { owner, name } = splitRepoName(slug);
  const breadcrumbs = [{ name: "Home", url: "/" }];
  if (repo?.area) {
    breadcrumbs.push({
      name: formatAreaLabel(repo.area),
      url: `/area/${encodeURIComponent(repo.area)}`,
    });
  }
  breadcrumbs.push({ name: name || slug, url: repoPath });

  const software = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: repo?.repo || slug,
    url: canonicalUrl,
    codeRepository: `https://github.com/${repo?.repo || slug}`,
    description:
      repo?.line ||
      repo?.description ||
      `Open-source GitHub repository ${slug}.`,
    author: owner
      ? {
          "@type": "Organization",
          name: owner,
          url: `https://github.com/${encodeURIComponent(owner)}`,
        }
      : undefined,
    programmingLanguage: repo?.language || undefined,
    license:
      repo?.license && repo.license !== "NOASSERTION"
        ? repo.license
        : undefined,
    dateCreated: repo?.createdAt || undefined,
    dateModified: repo?.pushedAt || repo?.lastVerified || undefined,
    interactionStatistic:
      Number.isFinite(repo?.stars) && repo.stars > 0
        ? {
            "@type": "InteractionCounter",
            interactionType: "https://schema.org/LikeAction",
            userInteractionCount: repo.stars,
          }
        : undefined,
  };

  return {
    "@context": "https://schema.org",
    "@graph": [software, buildBreadcrumbJsonLd(breadcrumbs)],
  };
}

async function RepoDetailRouteContent({ params }) {
  const { owner, name } = await params;
  const decodedOwner = safeDecodeURIComponent(owner);
  const decodedName = safeDecodeURIComponent(name);
  const slug = `${decodedOwner}/${decodedName}`;
  const initialRepo = await findRepoByOwnerName(decodedOwner, decodedName);
  const initialSignals = initialRepo
    ? await getRepoSignalsCached(decodedOwner, decodedName).catch((err) => {
        console.error(`Failed to load signals for ${slug}:`, err);
        return null;
      })
    : null;

  const jsonLd = initialRepo ? buildRepoJsonLd(initialRepo, slug) : null;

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
      <RepoDetailView
        key={slug.toLowerCase()}
        repoSlug={slug}
        initialRepo={initialRepo}
        initialSignals={initialSignals}
        notFoundInCatalog={!initialRepo}
      />
    </>
  );
}

export default function RepoDetailPage({ params }) {
  return (
    <Suspense
      fallback={
        <div aria-busy="true" className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-20">
          <div className="mb-8 h-9 w-64 rounded bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-x-14">
            <div className="space-y-6">
              <div className="h-44 rounded-lg border border-[#E0E0E0] bg-[#ffffff] dark:border-[#2d2d2a] dark:bg-[#1a1a19]" />
              <div className="h-64 rounded-lg border border-[#E0E0E0] bg-[#ffffff] dark:border-[#2d2d2a] dark:bg-[#1a1a19]" />
            </div>
            <div className="h-72 rounded-lg border border-[#E0E0E0] bg-[#ffffff] dark:border-[#2d2d2a] dark:bg-[#1a1a19]" />
          </div>
        </div>
      }
    >
      <RepoDetailRouteContent params={params} />
    </Suspense>
  );
}
