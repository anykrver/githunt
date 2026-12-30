"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Breadcrumb from "@/components/Breadcrumb";
import { buttonClass } from "@/components/Button";
import { ArrowRightIcon, LayersIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import SearchFilterInput from "@/components/SearchFilterInput";
import { resolveCollections } from "@/lib/collections";
import {
  formatCompactNumber,
  formatNumber,
  getAlternativePath,
  getLanguageColor,
  getRepoPath,
  getStarsToday,
  splitRepoName,
} from "@/lib/repos";

export default function CollectionsView({
  colParam = "all",
  initialCollections = null,
  initialRepos = [],
}) {
  const { repos: contextRepos } = useRepos();
  const [query, setQuery] = useState("");

  const activeRepos =
    initialRepos.length > 0 ? initialRepos : contextRepos;

  const collections = useMemo(
    () =>
      Array.isArray(initialCollections) && initialCollections.length > 0
        ? initialCollections
        : resolveCollections(activeRepos),
    [initialCollections, activeRepos]
  );

  const normalizedCol = String(colParam || "all").trim().toLowerCase();
  const activeCollection = useMemo(
    () =>
      normalizedCol && normalizedCol !== "all"
        ? collections.find((c) => c.id.toLowerCase() === normalizedCol) || null
        : null,
    [collections, normalizedCol]
  );

  const filteredCollections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return collections;
    return collections.filter(
      (col) =>
        col.title.toLowerCase().includes(q) ||
        col.intro.toLowerCase().includes(q) ||
        col.picks.some(
          (p) =>
            p.need.toLowerCase().includes(q) ||
            p.repo.repo.toLowerCase().includes(q) ||
            p.products.some((prod) => prod.toLowerCase().includes(q))
        )
    );
  }, [collections, query]);

  // Single collection stack view (e.g. /?col=solopreneurs)
  if (activeCollection) {
    const uniqueReplaced = new Set(
      activeCollection.picks.flatMap((p) => p.products.map((x) => x.toLowerCase()))
    );

    return (
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-20 focus:outline-none">
        <Breadcrumb
          backLabel="All collections"
          backHref="/collections"
          items={[
            { label: "Home", href: "/" },
            { label: "Collections", href: "/collections" },
            { label: activeCollection.title },
          ]}
          className="mb-8"
        />

        {/* Collection Header */}
        <header className="mb-6 border-b border-[#E0E0E0] pb-5 dark:border-[#2d2d2a]">
          <div className="flex items-center gap-2 text-xs leading-4 text-[#4C4C4C] dark:text-[#a3a39e]">
            <LayersIcon size={14} className="text-[#15803D] dark:text-[#34d399]" />
            <span>Open-source stack</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold leading-8 tracking-tight text-[#141414] sm:text-3xl sm:leading-9 dark:text-[#f5f5f4]">
            {activeCollection.title}
          </h1>
          <p className="mt-2 max-w-[65ch] text-[15px] leading-6 text-[#4C4C4C] dark:text-[#a3a39e]">
            {activeCollection.intro}
          </p>
          <p className="mt-3 font-mono text-xs tabular-nums text-[#4C4C4C] dark:text-[#a3a39e]">
            {activeCollection.picks.length} tools · replaces{" "}
            {uniqueReplaced.size} paid products
          </p>
        </header>

        {/* Single grouped hairline card for the stack */}
        <section
          aria-label={`${activeCollection.title} tools`}
          className="overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#ffffff] divide-y divide-[#E0E0E0] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:divide-[#2d2d2a]"
        >
          {activeCollection.picks.map((pick) => {
            const { owner, name } = splitRepoName(pick.repo.repo);
            const starsToday = getStarsToday(pick.repo);
            const primaryProduct = pick.products[0] || "";

            return (
              <div
                key={`${activeCollection.id}:${pick.need}`}
                className="group flex flex-col gap-3 p-5 transition-colors hover:bg-[#FFFFFF] sm:flex-row sm:items-center sm:justify-between dark:hover:bg-[#222220]"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <Link
                    href={getRepoPath(pick.repo.repo)}
                    className="shrink-0"
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    <OwnerAvatar
                      owner={owner}
                      ownerId={pick.repo.ownerId}
                      size={40}
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-4">
                      <span className="font-medium text-[#15803D] dark:text-[#34d399]">
                        {pick.need}
                      </span>
                      {primaryProduct && (
                        <>
                          <span
                            aria-hidden="true"
                            className="text-[#CCCCCC] dark:text-[#3f3f3b]"
                          >
                            ·
                          </span>
                          <span className="text-[#4C4C4C] dark:text-[#a3a39e]">
                            Instead of{" "}
                            <Link
                              href={getAlternativePath(primaryProduct)}
                              className="underline decoration-[#CCCCCC] underline-offset-2 transition-colors hover:text-[#141414] hover:decoration-[#141414] dark:decoration-[#3f3f3b] dark:hover:text-[#f5f5f4] dark:hover:decoration-[#f5f5f4]"
                            >
                              {pick.products.slice(0, 2).join(", ")}
                            </Link>
                          </span>
                        </>
                      )}
                    </div>

                    <div className="mt-1 flex min-w-0 items-baseline gap-2">
                      <Link
                        href={getRepoPath(pick.repo.repo)}
                        className="truncate text-[15px] font-semibold leading-6 text-[#141414] transition-colors group-hover:text-[#15803D] dark:text-[#f5f5f4] dark:group-hover:text-[#34d399]"
                      >
                        {name}
                      </Link>
                      <span className="shrink-0 font-mono text-xs text-[#4C4C4C] dark:text-[#a3a39e]">
                        {owner}
                      </span>
                    </div>

                    <p className="mt-1 line-clamp-2 max-w-[65ch] text-[13px] leading-5 text-[#4C4C4C] dark:text-[#a3a39e]">
                      {pick.repo.line || pick.repo.description}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 pl-[54px] font-mono text-xs tabular-nums sm:justify-end sm:pl-0">
                  <div className="flex items-center gap-3 text-[#4C4C4C] dark:text-[#a3a39e]">
                    {pick.repo.language && (
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full"
                          style={{
                            backgroundColor: getLanguageColor(pick.repo.language),
                          }}
                        />
                        <span className="font-sans">{pick.repo.language}</span>
                      </span>
                    )}
                    <span className="font-medium text-[#141414] dark:text-[#f5f5f4]">
                      {formatCompactNumber(pick.repo.stars)}
                    </span>
                    {starsToday > 0 && (
                      <span className="font-medium text-[#15803D] dark:text-[#34d399]">
                        +{formatNumber(starsToday)}
                      </span>
                    )}
                  </div>

                  <Link
                    href={getRepoPath(pick.repo.repo)}
                    aria-label={`Open ${pick.repo.repo}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#4C4C4C] transition-colors hover:bg-[#E0E0E0]/60 hover:text-[#141414] dark:text-[#a3a39e] dark:hover:bg-[#2d2d2a] dark:hover:text-[#f5f5f4]"
                  >
                    <ArrowRightIcon size={14} />
                  </Link>
                </div>
              </div>
            );
          })}
        </section>

        <div className="mt-6">
          <Link
            href="/collections"
            className="text-xs font-medium text-[#4C4C4C] transition-colors hover:text-[#141414] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4]"
          >
            ← Browse all {collections.length} collections
          </Link>
        </div>
      </main>
    );
  }

  // All Collections directory view (/?col=all)
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-20 focus:outline-none">
      {/* Back navigation */}
      <div className="mb-5 flex items-center">
        <Link
          href="/"
          className={buttonClass({ variant: "secondary", className: "shrink-0" })}
        >
          <span aria-hidden="true">←</span>
          <span>Explore</span>
        </Link>
      </div>

      {/* Header */}
      <header className="mb-6 border-b border-[#E0E0E0] pb-5 dark:border-[#2d2d2a]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs leading-4 text-[#4C4C4C] dark:text-[#a3a39e]">
            <LayersIcon size={14} className="text-[#15803D] dark:text-[#34d399]" />
            <span>Curated stacks</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold leading-8 tracking-tight text-[#141414] sm:text-3xl sm:leading-9 dark:text-[#f5f5f4]">
            Collections
          </h1>
          <p className="mt-2 max-w-[65ch] text-[15px] leading-6 text-[#4C4C4C] dark:text-[#a3a39e]">
            The open-source stack for {collections.length} kinds of work. Each
            need maps to the top-ranked alternative in the catalog.
          </p>
        </div>
      </header>

      {/* Filter bar */}
      {normalizedCol && normalizedCol !== "all" && !activeCollection && (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <span>
            No collection found for{" "}
            <strong className="font-mono">{colParam}</strong>. Showing all{" "}
            {collections.length} collections below.
          </span>
          <Link
            href="/collections"
            className="font-medium underline hover:opacity-80"
          >
            Dismiss
          </Link>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <SearchFilterInput
          value={query}
          onChange={setQuery}
          placeholder="Filter collections or tools"
          ariaLabel="Filter collections"
        />

        <span
          role="status"
          aria-live="polite"
          className="font-mono text-xs tabular-nums text-[#4C4C4C] dark:text-[#a3a39e]"
        >
          {filteredCollections.length} of {collections.length} collections
        </span>
      </div>

      {/* 2-column collections grid */}
      {filteredCollections.length === 0 ? (
        <div className="rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-8 text-center dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
          <p className="text-sm font-medium text-[#141414] dark:text-[#f5f5f4]">
            No collections match &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className={buttonClass({ variant: "secondary", className: "mt-4" })}
          >
            Reset filter
          </button>
        </div>
      ) : (
        <section
          aria-label="Collections"
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          {filteredCollections.map((col) => {
            const previewPicks = col.picks.slice(0, 8);
            const toolCount = col.picks.length;

            return (
              <Link
                key={col.id}
                href={`/collections?col=${encodeURIComponent(col.id)}`}
                className="group flex h-full flex-col justify-between rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-5 transition-colors hover:border-[#CCCCCC] hover:bg-[#FFFFFF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:hover:border-[#3f3f3b] dark:hover:bg-[#222220] dark:focus-visible:outline-[#34d399]"
              >
                <div>
                  <h2 className="text-[15px] font-semibold leading-6 tracking-normal text-[#141414] transition-colors group-hover:text-[#15803D] dark:text-[#f5f5f4] dark:group-hover:text-[#34d399]">
                    {col.title}
                  </h2>
                  <p className="mt-1.5 text-[13px] leading-5 text-[#4C4C4C] dark:text-[#a3a39e]">
                    {col.intro}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#E0E0E0] pt-3 dark:border-[#2d2d2a]">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    {previewPicks.map((pick) => (
                      <OwnerAvatar
                        key={pick.repo.repo}
                        owner={splitRepoName(pick.repo.repo).owner}
                        ownerId={pick.repo.ownerId}
                        size={26}
                        decorative
                        className="rounded-md"
                      />
                    ))}
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-[#4C4C4C] dark:text-[#a3a39e]">
                    {toolCount} {toolCount === 1 ? "tool" : "tools"}
                  </span>
                </div>
              </Link>
            );
          })}
        </section>
      )}
    </main>
  );
}
