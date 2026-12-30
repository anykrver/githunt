"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BrandLogo, hasBrandLogo } from "@/components/BrandLogos";
import Breadcrumb from "@/components/Breadcrumb";
import Button, { buttonClass } from "@/components/Button";
import ErrorBanner from "@/components/ErrorBanner";
import { GithuntMark } from "@/components/GithuntLogo";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BookmarkIcon,
} from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import { getSetupWorkflows } from "@/lib/catalogEngine";
import {
  calculateHeat,
  formatCompactNumber,
  formatNumber,
  formatSlugTitle,
  getAlternativePath,
  getLanguageColor,
  getRepoPath,
  splitRepoName,
} from "@/lib/repos";

export default function AlternativeDetailView({
  productName,
  initialEntry = null,
  initialRelatedProducts = [],
}) {
  const { alternativesCatalog, loading, error, retryLoad, isSaved, toggleSaved } =
    useRepos();
  const [sortKey, setSortKey] = useState("heat");

  const entry = useMemo(() => {
    const target = String(productName || "").trim().toLowerCase();
    return (
      alternativesCatalog.find((p) => p.name.toLowerCase() === target) ||
      initialEntry ||
      null
    );
  }, [alternativesCatalog, productName, initialEntry]);

  const sortedRepos = useMemo(() => {
    if (!entry) return [];
    const list = [...entry.repos];
    if (sortKey === "stars") {
      list.sort(
        (a, b) => b.stars - a.stars || b.starsThisWeek - a.starsThisWeek
      );
    } else if (sortKey === "weekly") {
      list.sort(
        (a, b) => b.starsThisWeek - a.starsThisWeek || b.stars - a.stars
      );
    } else {
      list.sort(
        (a, b) =>
          calculateHeat(b.starsThisWeek, b.stars) -
            calculateHeat(a.starsThisWeek, a.stars) || b.stars - a.stars
      );
    }
    return list;
  }, [entry, sortKey]);

  const relatedProducts = useMemo(() => {
    if (!entry) return [];
    const liveRelated = alternativesCatalog
      .filter(
        (p) =>
          p.primaryArea === entry.primaryArea &&
          p.name.toLowerCase() !== entry.name.toLowerCase()
      )
      .slice(0, 12);
    return liveRelated.length > 0 ? liveRelated : initialRelatedProducts;
  }, [alternativesCatalog, entry, initialRelatedProducts]);

  const topAlternative = entry?.repos?.[0] || null;
  const otherTopAlternatives = useMemo(
    () => (entry?.repos ? entry.repos.slice(1, 5) : []),
    [entry]
  );

  const areaLinks = useMemo(() => {
    if (!entry) return [];
    const counts = new Map();
    for (const repo of entry.repos || []) {
      if (!repo?.area || repo.area === "other") continue;
      counts.set(repo.area, (counts.get(repo.area) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([slug]) => ({
        slug,
        label:
          slug === entry.primaryArea && entry.primaryAreaLabel
            ? entry.primaryAreaLabel
            : formatSlugTitle(slug),
      }));
  }, [entry]);

  if (loading && !entry) {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-20 focus:outline-none">
        <div className="mb-8 h-6 w-48 rounded bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
        <div className="mb-6 h-24 rounded-lg bg-[#E0E0E0]/60 dark:bg-[#1a1a19]" />
        <div className="h-64 rounded-lg border border-[#E0E0E0] bg-[#ffffff] dark:border-[#2d2d2a] dark:bg-[#1a1a19]" />
      </main>
    );
  }

  if (error && !entry) {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-12 focus:outline-none">
        <ErrorBanner
          title="Unable to load alternatives"
          message={error}
          onRetry={retryLoad}
          centered
          className="mx-auto max-w-md"
          secondaryAction={
            <Link
              href="/alternatives"
              className={buttonClass({ variant: "ghost" })}
            >
              Back to alternatives
            </Link>
          }
        />
      </main>
    );
  }

  if (!entry) {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-12 text-center focus:outline-none">
        <h1 className="text-lg font-semibold text-[#141414] dark:text-[#f5f5f4]">
          No alternatives mapped for &ldquo;{productName}&rdquo;
        </h1>
        <p className="mt-1 text-xs text-[#7C7C7C] dark:text-[#a3a39e]">
          Browse all commercial tools in the alternatives directory
        </p>
        <Link
          href="/alternatives"
          className={buttonClass({ variant: "secondary", className: "mt-4" })}
        >
          Back to alternatives
        </Link>
      </main>
    );
  }

  const showLogo = hasBrandLogo(entry.name);
  const topAltName = topAlternative ? splitRepoName(topAlternative.repo).name : null;
  const hasPrimaryArea = entry.primaryArea && entry.primaryArea !== "other";
  const cardHref = hasPrimaryArea
    ? `/area/${encodeURIComponent(entry.primaryArea)}`
    : "#alternatives-list";

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-20 focus:outline-none">
      <Breadcrumb
        backLabel="All alternatives"
        backHref="/alternatives"
        items={[
          { label: "Home", href: "/" },
          { label: "Alternatives", href: "/alternatives" },
          { label: entry.name },
        ]}
        className="mb-8"
      />

      {/* Editorial 2+1 Header */}
      <header className="mb-10 flex w-full flex-col items-start gap-y-6 gap-x-6 md:grid md:grid-cols-3 lg:gap-x-8">
        <div className="flex w-full flex-col items-start gap-y-4 md:col-span-2">
          <div className="flex w-full flex-col items-start gap-y-2 text-start">
            <h1 className="text-3xl font-semibold tracking-tight text-balance text-[#141414] md:text-4xl dark:text-[#f5f5f4]">
              Open Source {entry.name} Alternatives
            </h1>
            <h2 className="max-w-4xl text-pretty text-[#4C4C4C] md:text-lg dark:text-[#a3a39e]">
              A curated collection of the {entry.count} best open source{" "}
              {entry.count === 1 ? "alternative" : "alternatives"} to{" "}
              {entry.name}.
            </h2>
          </div>

          <div className="w-full max-w-[75ch] space-y-3 text-pretty text-[15px] leading-relaxed text-[#4C4C4C] dark:text-[#a3a39e]">
            {topAlternative && (
              <p>
                The best open source alternative to {entry.name} is{" "}
                <Link
                  href={getRepoPath(topAlternative.repo)}
                  className="font-medium text-[#141414] underline decoration-[#141414]/30 underline-offset-2 transition-colors hover:text-[#15803D] hover:decoration-[#15803D]/60 dark:text-[#f5f5f4] dark:decoration-[#f5f5f4]/30 dark:hover:text-[#34d399] dark:hover:decoration-[#34d399]/60"
                >
                  {topAltName}
                </Link>
                . If that doesn&apos;t suit you, we&apos;ve compiled a{" "}
                <Link
                  href="/how"
                  className="font-medium text-[#141414] underline decoration-[#141414]/30 underline-offset-2 transition-colors hover:text-[#15803D] hover:decoration-[#15803D]/60 dark:text-[#f5f5f4] dark:decoration-[#f5f5f4]/30 dark:hover:text-[#34d399] dark:hover:decoration-[#34d399]/60"
                >
                  ranked list
                </Link>{" "}
                of other open source {entry.name} alternatives to help you find
                a suitable replacement.
                {otherTopAlternatives.length > 0 && (
                  <>
                    {" "}
                    Other interesting open source alternatives to {entry.name}{" "}
                    are:{" "}
                    {otherTopAlternatives.map((repo, idx) => {
                      const repoName = splitRepoName(repo.repo).name;
                      const isLast = idx === otherTopAlternatives.length - 1;
                      const isSecondLast =
                        idx === otherTopAlternatives.length - 2;
                      return (
                        <span key={repo.repo}>
                          {isLast && otherTopAlternatives.length > 1
                            ? "and "
                            : ""}
                          <Link
                            href={getRepoPath(repo.repo)}
                            className="font-medium text-[#141414] underline decoration-[#141414]/30 underline-offset-2 transition-colors hover:text-[#15803D] hover:decoration-[#15803D]/60 dark:text-[#f5f5f4] dark:decoration-[#f5f5f4]/30 dark:hover:text-[#34d399] dark:hover:decoration-[#34d399]/60"
                          >
                            {repoName}
                          </Link>
                          {isLast ? "." : isSecondLast && otherTopAlternatives.length === 2 ? " " : ", "}
                        </span>
                      );
                    })}
                  </>
                )}
              </p>
            )}

            {areaLinks.length > 0 && (
              <p>
                {entry.name} alternatives are mainly{" "}
                {areaLinks.map((area, idx) => {
                  const isFirst = idx === 0;
                  const isLast = idx === areaLinks.length - 1;
                  return (
                    <span key={area.slug}>
                      {isFirst
                        ? ""
                        : idx === 1
                          ? " but may also be "
                          : " or "}
                      <Link
                        href={`/area/${encodeURIComponent(area.slug)}`}
                        className="font-medium text-[#141414] underline decoration-[#141414]/30 underline-offset-2 transition-colors hover:text-[#15803D] hover:decoration-[#15803D]/60 dark:text-[#f5f5f4] dark:decoration-[#f5f5f4]/30 dark:hover:text-[#34d399] dark:hover:decoration-[#34d399]/60"
                      >
                        {area.label}
                      </Link>
                      {isLast ? "." : ""}
                    </span>
                  );
                })}{" "}
                Browse these if you want a narrower list of alternatives or are
                looking for a specific functionality of {entry.name}.
              </p>
            )}

            <div className="flex flex-row items-center gap-x-3 pt-1">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-[#E0E0E0] bg-[#FFFFFF] dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
                <GithuntMark size={22} />
              </span>
              <div className="min-w-0 flex-1 text-sm/normal text-start text-[#4C4C4C] dark:text-[#a3a39e]">
                <p className="truncate">
                  Curated by{" "}
                  <Link
                    href="/how"
                    className="font-medium text-[#141414] hover:text-[#15803D] dark:text-[#f5f5f4] dark:hover:text-[#34d399]"
                  >
                    Githunt
                  </Link>
                </p>
                <p className="truncate opacity-70">
                  Ranked by weekly momentum and stars ·{" "}
                  <span className="font-mono tabular-nums">
                    {entry.count} {entry.count === 1 ? "tool" : "tools"}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky commercial tool card */}
        <div className="hidden flex-col gap-y-5 md:col-span-1 md:flex md:sticky md:top-[calc(var(--site-bar-h)+1.5rem)]">
          <Link
            href={cardHref}
            className="group relative flex w-full flex-col items-start gap-4 overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-5 transition duration-100 ease-out hover:border-[#CCCCCC] hover:bg-[#F3F4FA]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:hover:border-[#3f3f3b] dark:hover:bg-[#222220] dark:focus-visible:outline-[#34d399]"
          >
            <div className="relative z-10 flex w-full flex-row items-center gap-x-2.5">
              {showLogo && (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md">
                  <BrandLogo name={entry.name} size={28} />
                </span>
              )}
              <h3 className="flex-1 truncate text-xl font-semibold tracking-tight text-[#141414] dark:text-[#f5f5f4]">
                {entry.name}
              </h3>
            </div>

            <p className="relative z-10 line-clamp-4 w-full max-w-md text-sm/normal text-pretty text-[#4C4C4C] dark:text-[#a3a39e]">
              {hasPrimaryArea
                ? `Explore ${entry.count} open-source GitHub ${entry.count === 1 ? "alternative" : "alternatives"} replacing ${entry.name} in ${entry.primaryAreaLabel}.`
                : `Explore ${entry.count} open-source GitHub ${entry.count === 1 ? "alternative" : "alternatives"} replacing ${entry.name}, ranked by momentum and stars.`}
            </p>

            <span className="relative z-10 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#141414] px-3.5 py-2.5 text-sm font-medium text-[#FFFFFF] transition duration-100 ease-out group-hover:opacity-90 dark:bg-[#f5f5f4] dark:text-[#121211]">
              <span className="flex-1 truncate text-center">
                {hasPrimaryArea
                  ? `Browse ${entry.primaryAreaLabel}`
                  : "Browse alternatives"}
              </span>
              <ArrowUpRightIcon size={15} className="opacity-75" />
            </span>

            {showLogo && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 z-0 rotate-12 opacity-[0.07]"
              >
                <BrandLogo name={entry.name} size={180} />
              </div>
            )}
          </Link>
        </div>
      </header>

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E0E0E0] pb-3 dark:border-[#2d2d2a]">
        <p className="font-mono text-xs tabular-nums text-[#4C4C4C] dark:text-[#a3a39e]">
          {entry.count} {entry.count === 1 ? "repository" : "repositories"}
        </p>

        <div
          role="group"
          aria-label="Sort alternatives"
          className="inline-flex shrink-0 gap-1 rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-1 text-xs dark:border-[#2d2d2a] dark:bg-[#1a1a19]"
        >
          {[
            { id: "heat", label: "Heat" },
            { id: "stars", label: "Stars" },
            { id: "weekly", label: "Weekly gain" },
          ].map((opt) => (
            <Button
              key={opt.id}
              variant="ghost"
              active={sortKey === opt.id}
              aria-pressed={sortKey === opt.id}
              onClick={() => setSortKey(opt.id)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Single grouped hairline card matching Collections stack view */}
      <section
        id="alternatives-list"
        aria-label={`Alternatives to ${entry.name}`}
        className="overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#ffffff] divide-y divide-[#E0E0E0] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:divide-[#2d2d2a]"
      >
        {sortedRepos.map((repo) => {
          const { owner, name } = splitRepoName(repo.repo);
          const saved = isSaved(repo.repo);
          const setups = getSetupWorkflows(repo);
          const metaParts = [
            repo.forms?.[0] ? formatSlugTitle(repo.forms[0]) : null,
            setups[0] || null,
            repo.license || null,
          ].filter(Boolean);

          return (
            <div
              key={repo.repo}
              className="group flex flex-col gap-3 p-5 transition-colors hover:bg-[#FFFFFF] sm:flex-row sm:items-center sm:justify-between dark:hover:bg-[#222220]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3.5">
                <Link
                  href={getRepoPath(repo.repo)}
                  className="shrink-0"
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  <OwnerAvatar
                    owner={owner}
                    ownerId={repo.ownerId}
                    size={40}
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  {metaParts.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-4 text-[#4C4C4C] dark:text-[#a3a39e]">
                      {metaParts.map((part, idx) => (
                        <span
                          key={`${repo.repo}-meta-${idx}`}
                          className="inline-flex items-center gap-2"
                        >
                          {idx > 0 && (
                            <span
                              aria-hidden="true"
                              className="text-[#CCCCCC] dark:text-[#3f3f3b]"
                            >
                              ·
                            </span>
                          )}
                          <span
                            className={
                              idx === 0
                                ? "font-medium text-[#15803D] dark:text-[#34d399]"
                                : repo.license && part === repo.license
                                  ? "font-mono"
                                  : ""
                            }
                          >
                            {part}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-1 flex min-w-0 items-baseline gap-2">
                    <Link
                      href={getRepoPath(repo.repo)}
                      className="truncate text-[15px] font-semibold leading-6 text-[#141414] transition-colors group-hover:text-[#15803D] dark:text-[#f5f5f4] dark:group-hover:text-[#34d399]"
                    >
                      {name}
                    </Link>
                    <span className="shrink-0 font-mono text-xs text-[#4C4C4C] dark:text-[#a3a39e]">
                      {owner}
                    </span>
                  </div>

                  <p className="mt-1 line-clamp-2 max-w-[65ch] text-[13px] leading-5 text-[#4C4C4C] dark:text-[#a3a39e]">
                    {repo.line || repo.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-3 pl-[54px] font-mono text-xs tabular-nums sm:justify-end sm:pl-0">
                <div className="flex items-center gap-3 text-[#4C4C4C] dark:text-[#a3a39e]">
                  {repo.language && (
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: getLanguageColor(repo.language),
                        }}
                      />
                      <span className="font-sans">{repo.language}</span>
                    </span>
                  )}
                  <span className="font-medium text-[#141414] dark:text-[#f5f5f4]">
                    {formatCompactNumber(repo.stars)}
                  </span>
                  {repo.starsThisWeek > 0 && (
                    <span className="font-medium text-[#15803D] dark:text-[#34d399]">
                      +{formatNumber(repo.starsThisWeek)}/wk
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="secondary"
                    active={saved}
                    icon
                    title={saved ? `Unsave ${repo.repo}` : `Save ${repo.repo}`}
                    onClick={() => toggleSaved(repo.repo)}
                    aria-pressed={saved}
                    aria-label={
                      saved ? `Unsave ${repo.repo}` : `Save ${repo.repo}`
                    }
                  >
                    <BookmarkIcon size={14} filled={saved} />
                  </Button>
                  <Link
                    href={getRepoPath(repo.repo)}
                    aria-label={`Open ${repo.repo}`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#4C4C4C] transition-colors hover:bg-[#E0E0E0]/60 hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#a3a39e] dark:hover:bg-[#2d2d2a] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
                  >
                    <ArrowRightIcon size={14} />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Related Commercial Products in Same Area */}
      {relatedProducts.length > 0 && (
        <section className="mt-6 rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-5 dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
          <h2 className="text-xs font-semibold text-[#141414] dark:text-[#f5f5f4]">
            Other {entry.primaryAreaLabel} tools with open-source alternatives
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {relatedProducts.map((prod) => (
              <Link
                key={prod.name}
                href={getAlternativePath(prod.name)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E0E0E0] bg-[#F3F4FA] px-2.5 py-1.5 text-xs font-medium text-[#141414] transition-colors hover:border-[#15803D]/40 hover:bg-[#eef7f1] dark:border-[#2d2d2a] dark:bg-[#121211] dark:text-[#f5f5f4] dark:hover:border-[#233329] dark:hover:bg-[#18281f]"
              >
                {hasBrandLogo(prod.name) && (
                  <BrandLogo name={prod.name} size={14} />
                )}
                <span>{prod.name}</span>
                <span className="font-mono text-[10px] text-[#4C4C4C] tabular-nums dark:text-[#a3a39e]">
                  {prod.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-6">
        <Link
          href="/alternatives"
          className="text-xs font-medium text-[#4C4C4C] transition-colors hover:text-[#141414] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4]"
        >
          ← Browse all{" "}
          {alternativesCatalog.length > 0
            ? `${alternativesCatalog.length.toLocaleString()} `
            : ""}
          alternatives
        </Link>
      </div>
    </main>
  );
}
