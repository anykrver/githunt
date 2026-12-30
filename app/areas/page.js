import Link from "next/link";
import Breadcrumb from "@/components/Breadcrumb";
import { ArrowRightIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { splitRepoName } from "@/lib/repos";
import { SITE_URL, buildBreadcrumbJsonLd, serializeJsonLd } from "@/lib/seo";
import { getAreasWithSubareasCached } from "@/lib/serverRepos";

export default async function AreasPage() {
  const areas = await getAreasWithSubareasCached();

  // Compute top 6 trending subareas across all areas by weekly star growth rate
  const trendingSubareas = areas
    .flatMap((area) =>
      (area.subareas || [])
        .filter((sub) => sub.count >= 3 && sub.weeklyStars > 0)
        .map((sub) => ({
          ...sub,
          areaValue: area.value,
          areaLabel: area.label,
        }))
    )
    .sort((a, b) => b.growthPct - a.growthPct || b.weeklyStars - a.weeklyStars)
    .slice(0, 6);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "Open Source Software Areas",
        description:
          "Browse top areas and subareas to find your best open source software options.",
        url: `${SITE_URL}/areas`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", url: "/" },
        { name: "Areas", url: "/areas" },
      ]),
    ],
  };

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col gap-y-10 px-4 py-8 sm:px-6 sm:py-12 focus:outline-none"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />

      <div className="flex flex-col gap-y-4">
        <Breadcrumb
          backHref="/"
          backLabel="Back"
          items={[
            { label: "Home", href: "/" },
            { label: "Areas" },
          ]}
        />

        <header className="flex w-full flex-col items-start gap-y-2 text-start">
          <h1 className="text-3xl font-semibold tracking-tight text-balance text-[#141414] md:text-4xl dark:text-[#f5f5f4]">
            Open Source Software Areas
          </h1>
          <h2 className="max-w-2xl text-pretty text-[#4C4C4C] md:text-lg dark:text-[#a3a39e]">
            Browse top areas and subareas to find your best open source software
            options.
          </h2>
        </header>
      </div>

      {/* Multi-column editorial directory matching reference layout */}
      <section
        aria-label="All areas and subareas"
        className="columns-1 gap-x-8 sm:columns-2 lg:columns-3"
      >
        {areas.map((area) => {
          const areaHref = `/area/${encodeURIComponent(area.value)}`;
          return (
            <div
              key={area.value}
              className="mb-8 inline-flex w-full break-inside-avoid flex-col items-start gap-y-2.5"
            >
              <Link
                href={areaHref}
                className="group/tile flex min-w-0 items-center gap-3 -my-1.5 py-1.5 text-[#141414] transition-colors hover:text-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#f5f5f4] dark:hover:text-[#34d399] dark:focus-visible:outline-[#34d399]"
              >
                <h3 className="truncate text-lg font-medium tracking-normal">
                  {area.label}
                </h3>
              </Link>

              {area.subareas.map((sub) => (
                <Link
                  key={`${area.value}-${sub.slug}`}
                  href={`${areaHref}?sa=${encodeURIComponent(sub.slug)}`}
                  className="group/tile flex max-w-full min-w-0 items-center gap-2.5 -my-1.5 py-1.5 pl-2 text-sm text-[#4C4C4C] transition-colors hover:text-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#a3a39e] dark:hover:text-[#34d399] dark:focus-visible:outline-[#34d399]"
                >
                  <ArrowRightIcon
                    size={14}
                    className="shrink-0 opacity-25 transition-opacity group-hover/tile:opacity-70"
                  />
                  <span className="truncate">{sub.label}</span>
                  {sub.trending && (
                    <span className="-ml-1 inline-flex shrink-0 items-center text-[#15803D] dark:text-[#34d399]">
                      <span className="sr-only">
                        Stars growing rapidly this week
                      </span>
                      <svg
                        viewBox="0 0 10 6"
                        aria-hidden="true"
                        strokeWidth="2"
                        strokeLinejoin="round"
                        className="w-[7px] shrink-0 fill-current stroke-current"
                      >
                        <path d="M5 1 9 5H1z" />
                      </svg>
                    </span>
                  )}
                </Link>
              ))}
            </div>
          );
        })}
      </section>

      {/* Trending Subareas */}
      {trendingSubareas.length > 0 && (
        <>
          <hr className="border-[#E0E0E0] dark:border-[#2d2d2a]" />

          <section
            aria-labelledby="trending-subareas-heading"
            className="flex flex-col items-stretch gap-5"
          >
            <div className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <h2
                id="trending-subareas-heading"
                className="text-xl font-semibold tracking-tight text-[#141414] dark:text-[#f5f5f4]"
              >
                Trending subareas
              </h2>
              <span
                aria-hidden="true"
                className="mr-auto ml-1 h-px max-w-20 flex-1 bg-[#E0E0E0] dark:bg-[#2d2d2a]"
              />
              <Link
                href="/trending"
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E0E0E0] bg-[#FFFFFF] px-3 py-2 text-[13px] font-medium leading-tight text-[#4C4C4C] transition duration-100 ease-out hover:border-[#CCCCCC] hover:bg-[#F3F4FA]/60 hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:text-[#d4d4d0] dark:hover:border-[#3f3f3b] dark:hover:bg-[#222220] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
              >
                <span>View trending repos</span>
                <ArrowRightIcon size={13} className="opacity-75" />
              </Link>
            </div>

            <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {trendingSubareas.map((sub) => {
                const href = `/area/${encodeURIComponent(sub.areaValue)}?sa=${encodeURIComponent(sub.slug)}`;
                const summary =
                  sub.topRepos?.[0]?.line ||
                  `Curated open-source ${sub.label.toLowerCase()} repositories in ${sub.areaLabel}.`;
                const growthText =
                  sub.growthPct >= 0.1
                    ? `+${sub.growthPct.toFixed(1)}%`
                    : `+${sub.weeklyStars.toLocaleString()}`;

                return (
                  <Link
                    key={`trending-${sub.areaValue}-${sub.slug}`}
                    href={href}
                    className="group flex w-full flex-col items-start gap-4 rounded-lg border border-[#E0E0E0] bg-[#FFFFFF] p-5 transition duration-100 ease-out hover:border-[#CCCCCC] hover:bg-[#F3F4FA]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:hover:border-[#3f3f3b] dark:hover:bg-[#222220] dark:focus-visible:outline-[#34d399]"
                  >
                    <div className="flex w-full items-center gap-2.5">
                      <h3 className="truncate text-base font-medium tracking-normal text-[#141414] transition-colors group-hover:text-[#15803D] dark:text-[#f5f5f4] dark:group-hover:text-[#34d399]">
                        {sub.label}
                      </h3>
                    </div>

                    <p className="line-clamp-3 w-full text-sm/normal text-pretty text-[#4C4C4C] dark:text-[#a3a39e]">
                      {summary}
                    </p>

                    <div className="mt-auto flex w-full flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#7C7C7C] dark:text-[#a3a39e]">
                      <div className="flex -space-x-1.5">
                        {sub.topRepos.map((item) => {
                          const { owner } = splitRepoName(item.repo);
                          return (
                            <span
                              key={item.repo}
                              className="isolate flex rounded-md border border-[#E0E0E0] bg-[#FFFFFF] p-0.5 dark:border-[#2d2d2a] dark:bg-[#121211]"
                            >
                              <OwnerAvatar
                                owner={owner}
                                ownerId={item.ownerId}
                                size={16}
                                decorative
                                className="size-4! rounded-sm!"
                              />
                            </span>
                          );
                        })}
                      </div>
                      <span>
                        {sub.count} {sub.count === 1 ? "tool" : "tools"}
                      </span>
                      <span className="ml-auto tabular-nums">
                        <span className="font-medium text-[#15803D] dark:text-[#34d399]">
                          {growthText}
                        </span>{" "}
                        {sub.growthPct >= 0.1 ? "growth" : "this week"}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
