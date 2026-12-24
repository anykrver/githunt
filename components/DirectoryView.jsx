"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlternativesDiscoveryCard,
  BeingDiscussedCard,
  CollectionDiscoveryCard,
} from "@/components/DiscoveryCards";
import FiltersPanel from "@/components/FiltersPanel";
import HeroRepoCard from "@/components/HeroRepoCard";
import {
  ChevronDownIcon,
  CloseIcon,
  GitHubIcon,
  RefreshIcon,
  SlidersIcon,
} from "@/components/Icons";
import { useRepos } from "@/components/RepoProvider";
import RepoRow from "@/components/RepoRow";
import { formatAreaLabel, formatSlugTitle } from "@/lib/repos";

const PAGE_SIZE = 50;

const BROWSE_TITLES = {
  all: "Explore",
  trending: "Rising Fast",
  hidden_gems: "Hidden gems",
  new_week: "New Releases",
  multi_picked: "Picked more than once",
  alternatives: "SaaS Alternatives",
  collections: "Collections",
  saved: "Saved",
};

const IS_DEV = process.env.NODE_ENV === "development";

export default function DirectoryView({
  mode = "all",
  areaSlug = null,
  initialBrowseCounts = null,
  initialTotalCount = null,
  initialLatestDate = null,
}) {
  const {
    repos,
    filteredRepos,
    syncedAt,
    loading,
    syncing,
    error,
    syncError,
    syncRepos,
    settings,
    routeMode,
    effectiveBrowse,
    setBrowseMode,
    browseCounts,
    effectiveArea,
    searchQuery,
    sortBy,
    availableSortOptions,
    setSortBy,
    filters,
    setFilter,
    resetView,
    activeFilterCount,
    facetOptions,
    filtersOpen,
    setFiltersOpen,
    setAuthOpen,
    setSubmitRepoOpen,
  } = useRepos();

  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const sortSheetRef = useRef(null);

  useEffect(() => {
    if (!sortSheetOpen) return undefined;
    const handleClickOutside = (event) => {
      if (
        sortSheetRef.current &&
        !sortSheetRef.current.contains(event.target)
      ) {
        setSortSheetOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === "Escape") setSortSheetOpen(false);
    };
    window.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [sortSheetOpen]);

  const filterKey = JSON.stringify({
    routeMode,
    effectiveBrowse,
    effectiveArea,
    searchQuery,
    sortBy,
    filters,
    hideAi: settings.hideAi,
  });

  const [pagination, setPagination] = useState({
    key: filterKey,
    count: PAGE_SIZE,
  });
  const visibleCount =
    pagination.key === filterKey ? pagination.count : PAGE_SIZE;

  const latestDate = useMemo(() => {
    if (syncedAt) return String(syncedAt).slice(0, 10);
    let maxDate = "";
    for (const r of repos) {
      const d = (r.pushedAt || r.firstSeen || "").slice(0, 10);
      if (d > maxDate) maxDate = d;
    }
    return maxDate || initialLatestDate || "recently";
  }, [repos, syncedAt, initialLatestDate]);

  const visibleRepos = filteredRepos.slice(0, visibleCount);
  const heroRepo = visibleRepos[0] || null;
  const remainingRepos = visibleRepos.slice(1);

  const rowChunks = [];
  for (let i = 0; i < remainingRepos.length; i += 6) {
    rowChunks.push({
      startRank: i + 2,
      items: remainingRepos.slice(i, i + 6),
    });
  }

  const isHomepage =
    mode === "all" && !areaSlug && routeMode === "all" && !effectiveArea;

  const pageTitle = effectiveArea
    ? formatAreaLabel(effectiveArea)
    : BROWSE_TITLES[effectiveBrowse] || "Explore";

  const activeSortLabel =
    availableSortOptions.find((o) => o.value === sortBy)?.label || "Momentum";

  const displayedBrowseCounts =
    loading && initialBrowseCounts ? initialBrowseCounts : browseCounts;
  const showCountShimmer = loading && !initialBrowseCounts;

  const quickTabs = [
    { id: "all", label: "Explore", count: displayedBrowseCounts.all },
    {
      id: "trending",
      label: "Rising Fast",
      count: displayedBrowseCounts.trending,
    },
    {
      id: "new_week",
      label: "New Releases",
      count: displayedBrowseCounts.new_week,
    },
    {
      id: "alternatives",
      label: "SaaS Alternatives",
      count: displayedBrowseCounts.alternatives,
    },
  ];

  const catalogMetaText = loading
    ? initialTotalCount !== null
      ? `${initialTotalCount.toLocaleString()} repos · updated ${latestDate}`
      : "Loading catalog"
    : `${filteredRepos.length.toLocaleString()} repos · updated ${latestDate}`;

  const activeChips = [
    filters.subarea && {
      key: "subarea",
      label: `Subarea: ${formatSlugTitle(filters.subarea)}`,
    },
    filters.form && {
      key: "form",
      label: `Form: ${formatSlugTitle(filters.form)}`,
    },
    filters.platform && {
      key: "platform",
      label: `Platform: ${formatSlugTitle(filters.platform)}`,
    },
    filters.worksWith && {
      key: "worksWith",
      label: `Works with: ${formatSlugTitle(filters.worksWith)}`,
    },
    filters.theme && {
      key: "theme",
      label: `Theme: ${filters.theme}`,
    },
    filters.license && {
      key: "license",
      label: `License: ${filters.license}`,
    },
    filters.setup && {
      key: "setup",
      label: `Setup: ${filters.setup}`,
    },
    filters.language && {
      key: "language",
      label: `Language: ${filters.language}`,
    },
  ].filter(Boolean);

  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-4 pb-16 sm:pt-5">
      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        {/* Main Feed Column */}
        <div className="min-w-0 flex-1">
          {/* Homepage Hero Section */}
          {isHomepage ? (
            <>
              <section className="mb-3.5 rounded-xl border border-[#e5e7eb] bg-[#ffffff] px-5 py-4 dark:border-[#26292e] dark:bg-[#17191b]">
                <h1 className="text-balance text-xl font-semibold tracking-tight text-[#111827] sm:text-2xl dark:text-[#f3f4f6]">
                  Discover trending open-source repos &amp; SaaS alternatives
                </h1>
                <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#6b7280] sm:text-sm dark:text-[#9ca3af]">
                  Ranked daily by real star momentum—not noise. Find breakout
                  GitHub tools, weekly releases, and self-hosted replacements
                  for paid software.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAuthOpen(true)}
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#15803d] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#166534] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/40 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    <GitHubIcon size={14} />
                    <span>Continue with GitHub</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmitRepoOpen(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-4 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#f4f5f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                  >
                    <span>Submit a Repo</span>
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                  Free forever • Bookmark repos, upvote tools, and get the
                  weekly top 10.
                </p>
              </section>

              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <h2 className="text-sm font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                    {pageTitle}
                  </h2>
                  <p className="text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                    {catalogMetaText}
                  </p>
                </div>

                {IS_DEV && (
                  <button
                    type="button"
                    onClick={syncRepos}
                    disabled={syncing}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] disabled:opacity-50 dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                  >
                    <RefreshIcon
                      size={13}
                      className={syncing ? "animate-spin" : ""}
                    />
                    <span>{syncing ? "Syncing" : "Sync repos"}</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            /* Subpage Header (/trending, /area/[slug]) */
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                  {pageTitle}
                </h1>
                <p className="mt-1 text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                  {catalogMetaText}
                </p>
              </div>

              {IS_DEV && (
                <button
                  type="button"
                  onClick={syncRepos}
                  disabled={syncing}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] disabled:opacity-50 dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                >
                  <RefreshIcon
                    size={13}
                    className={syncing ? "animate-spin" : ""}
                  />
                  <span>{syncing ? "Syncing" : "Sync repos"}</span>
                </button>
              )}
            </div>
          )}

          {syncError && (
            <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              Sync error: {syncError}
            </div>
          )}

          {/* Primary View Tabs */}
          {!effectiveArea && (
            <nav
              aria-label="Browse views"
              className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {quickTabs.map((tab) => {
                const active = effectiveBrowse === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBrowseMode(tab.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-[#15803d]/40 bg-[#eef7f1] text-[#15803d] dark:border-emerald-700 dark:bg-[#18281f] dark:text-emerald-400"
                        : "border-[#e5e7eb] bg-[#ffffff] text-[#6b7280] hover:text-[#111827] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {showCountShimmer ? (
                      <span
                        aria-hidden="true"
                        className="inline-block h-3 w-7 animate-pulse rounded bg-[#e5e7eb] dark:bg-[#26292e]"
                      />
                    ) : (
                      <span className="font-mono text-[11px] opacity-75 tabular-nums">
                        {tab.count.toLocaleString()}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Inline Subarea Pills when an Area is active */}
          {effectiveArea && facetOptions.subareas.length > 0 && (
            <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => setFilter("subarea", "")}
                className={`shrink-0 rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                  !filters.subarea
                    ? "border-[#15803d]/40 bg-[#eef7f1] text-[#15803d] dark:border-emerald-700 dark:bg-[#18281f] dark:text-emerald-400"
                    : "border-[#e5e7eb] bg-[#ffffff] text-[#6b7280] hover:text-[#111827] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
                }`}
              >
                All {formatAreaLabel(effectiveArea)}
              </button>
              {facetOptions.subareas.map((sub) => {
                const subActive =
                  filters.subarea.toLowerCase() === sub.value.toLowerCase();
                return (
                  <button
                    key={sub.value}
                    type="button"
                    onClick={() =>
                      setFilter("subarea", subActive ? "" : sub.value)
                    }
                    className={`shrink-0 rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                      subActive
                        ? "border-[#15803d]/40 bg-[#eef7f1] text-[#15803d] dark:border-emerald-700 dark:bg-[#18281f] dark:text-emerald-400"
                        : "border-[#e5e7eb] bg-[#ffffff] text-[#6b7280] hover:text-[#111827] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
                    }`}
                  >
                    {formatSlugTitle(sub.value)}{" "}
                    <span className="font-mono text-[11px] opacity-75 tabular-nums">
                      {sub.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Controls Row: Sort Radio Sheet + Filters Toggle + Active Chips */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative" ref={sortSheetRef}>
                <button
                  type="button"
                  onClick={() => setSortSheetOpen((prev) => !prev)}
                  aria-expanded={sortSheetOpen}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                >
                  <span className="text-[#6b7280] dark:text-[#9ca3af]">
                    Sort:
                  </span>
                  <span className="font-semibold">{activeSortLabel}</span>
                  <ChevronDownIcon size={12} className="text-[#6b7280]" />
                </button>

                {sortSheetOpen && (
                  <div
                    role="radiogroup"
                    aria-label="Sort repositories"
                    className="absolute left-0 z-30 mt-1.5 w-56 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-1.5 shadow-lg dark:border-[#26292e] dark:bg-[#17191b]"
                  >
                    {availableSortOptions.map((option) => {
                      const selected = sortBy === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => {
                            setSortBy(option.value);
                            setSortSheetOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                            selected
                              ? "bg-[#eef7f1] font-semibold text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400"
                              : "text-[#111827] hover:bg-[#f4f5f6] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                          }`}
                        >
                          <span>{option.label}</span>
                          <span
                            aria-hidden="true"
                            className={`flex h-3.5 w-3.5 items-center justify-center rounded-full border ${
                              selected
                                ? "border-[#15803d] dark:border-emerald-400"
                                : "border-[#d1d5db] dark:border-[#4b5563]"
                            }`}
                          >
                            {selected && (
                              <span className="h-1.5 w-1.5 rounded-full bg-[#15803d] dark:bg-emerald-400" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setFiltersOpen((prev) => !prev)}
                aria-expanded={filtersOpen}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                  filtersOpen || activeFilterCount > 0
                    ? "border-[#15803d]/40 bg-[#eef7f1] text-[#15803d] dark:border-emerald-700 dark:bg-[#18281f] dark:text-emerald-400"
                    : "border-[#e5e7eb] bg-[#ffffff] text-[#111827] hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                }`}
              >
                <SlidersIcon size={14} />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="rounded bg-[#15803d] px-1.5 py-0.5 font-mono text-[10px] leading-none text-white tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setFilter(chip.key, "")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#15803d]/40 bg-[#eef7f1] px-3 text-xs font-medium text-[#15803d] dark:border-emerald-700 dark:bg-[#18281f] dark:text-emerald-400"
                >
                  <span>{chip.label}</span>
                  <CloseIcon size={12} />
                </button>
              ))}
            </div>

            {(activeFilterCount > 0 ||
              searchQuery ||
              (routeMode === "all" && effectiveBrowse !== "all")) && (
              <button
                type="button"
                onClick={resetView}
                className="text-xs font-medium text-[#6b7280] transition-colors hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
              >
                Reset view
              </button>
            )}
          </div>

          <FiltersPanel />

          {/* Error State */}
          {error && !loading && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              <p className="font-semibold">Unable to load repository catalog</p>
              <p className="mt-1">{error}</p>
              {IS_DEV && (
                <button
                  type="button"
                  onClick={syncRepos}
                  disabled={syncing}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 font-medium text-white hover:bg-rose-700"
                >
                  <RefreshIcon size={13} />
                  <span>{syncing ? "Syncing" : "Retry sync"}</span>
                </button>
              )}
            </div>
          )}

          {/* Loading Skeleton */}
          {loading && !error && (
            <div className="space-y-4">
              <div className="h-48 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
              <div className="divide-y divide-[#e5e7eb] rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:divide-[#26292e] dark:border-[#26292e] dark:bg-[#17191b]">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="flex gap-3 p-4">
                    <div className="h-10 w-10 shrink-0 rounded-lg bg-[#f4f5f6] dark:bg-[#26292e]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-44 rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                      <div className="h-3.5 w-3/4 rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && filteredRepos.length === 0 && (
            <div className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] px-6 py-12 text-center dark:border-[#26292e] dark:bg-[#17191b]">
              <p className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
                No matching repositories
              </p>
              <p className="mt-1 text-xs text-[#6b7280] dark:text-[#9ca3af]">
                {effectiveBrowse === "saved"
                  ? "Save any repository to bookmark it here"
                  : "Try adjusting your search or filter selections"}
              </p>
            </div>
          )}

          {/* #1 Hero Card + #2+ Grouped Card Chunks + Mobile-Only Inline Discovery Cards */}
          {!loading && !error && heroRepo && (
            <>
              <HeroRepoCard repo={heroRepo} />

              <div className="space-y-4">
                {rowChunks.map((chunk, chunkIdx) => (
                  <div key={chunk.startRank} className="space-y-4">
                    <div className="divide-y divide-[#e5e7eb] overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:divide-[#26292e] dark:border-[#26292e] dark:bg-[#17191b]">
                      {chunk.items.map((repo, idx) => (
                        <RepoRow
                          key={repo.repo}
                          repo={repo}
                          rank={chunk.startRank + idx}
                        />
                      ))}
                    </div>

                    {settings.showDiscoveryCards && chunkIdx === 0 && (
                      <div className="xl:hidden">
                        <AlternativesDiscoveryCard />
                      </div>
                    )}
                    {settings.showDiscoveryCards && chunkIdx === 1 && (
                      <div className="xl:hidden">
                        <BeingDiscussedCard />
                      </div>
                    )}
                    {settings.showDiscoveryCards && chunkIdx === 2 && (
                      <div className="xl:hidden">
                        <CollectionDiscoveryCard />
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {visibleCount < filteredRepos.length && (
                <div className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={() =>
                      setPagination({
                        key: filterKey,
                        count: visibleCount + PAGE_SIZE,
                      })
                    }
                    className="rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-5 py-2 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                  >
                    Load more (
                    {(filteredRepos.length - visibleCount).toLocaleString()}{" "}
                    remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Rail Discovery Cards on Desktop (xl+) */}
        {settings.showDiscoveryCards && !loading && !error && (
          <aside className="hidden space-y-4 xl:block xl:w-[320px] xl:shrink-0">
            <AlternativesDiscoveryCard />
            <BeingDiscussedCard />
            <CollectionDiscoveryCard />
          </aside>
        )}
      </div>
    </main>
  );
}
