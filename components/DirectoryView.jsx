"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Button from "@/components/Button";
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

export default function DirectoryView({
  mode = "all",
  areaSlug = null,
  initialRepos = [],
  initialBrowseCounts = null,
  initialTotalCount = null,
  initialLatestDate = null,
}) {
  const {
    repos,
    filteredRepos,
    syncedAt,
    loading,
    error,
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

  const hasInitialRepos = Array.isArray(initialRepos) && initialRepos.length > 0;
  const usingFallbackRepos =
    hasInitialRepos && repos.length === 0 && (loading || Boolean(error));
  const displayedRepos = usingFallbackRepos ? initialRepos : filteredRepos;
  const visibleRepos = displayedRepos.slice(0, visibleCount);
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
    (loading || (error && repos.length === 0)) && initialBrowseCounts
      ? initialBrowseCounts
      : browseCounts;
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

  const catalogMetaText = usingFallbackRepos
    ? initialTotalCount !== null && initialTotalCount > 0
      ? `${initialTotalCount.toLocaleString()} repos · updated ${latestDate}`
      : `${initialRepos.length.toLocaleString()} repos · updated ${latestDate}`
    : loading
      ? initialTotalCount !== null && initialTotalCount > 0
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
              <section className="mb-3.5 rounded-xl border border-[#e5e7eb] bg-[#ffffff] py-4 pl-5 pr-5 sm:pl-[81px] sm:pr-6 dark:border-[#26292e] dark:bg-[#17191b]">
                <h1 className="text-balance text-xl font-semibold tracking-tight text-[#111827] sm:text-2xl dark:text-[#f3f4f6]">
                  Discover trending open-source repos &amp; SaaS alternatives
                </h1>
                <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#6b7280] sm:text-sm dark:text-[#9ca3af]">
                  Ranked daily by real star momentum—not noise. Find breakout
                  GitHub tools, weekly releases, and self-hosted replacements
                  for paid software.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <Button variant="primary" onClick={() => setAuthOpen(true)}>
                    <GitHubIcon size={14} />
                    <span>Continue with GitHub</span>
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setSubmitRepoOpen(true)}
                  >
                    <span>Submit a Repo</span>
                  </Button>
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
                  <Button
                    key={tab.id}
                    variant="secondary"
                    active={active}
                    onClick={() => setBrowseMode(tab.id)}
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
                  </Button>
                );
              })}
            </nav>
          )}

          {/* Inline Subarea Pills when an Area is active */}
          {effectiveArea && facetOptions.subareas.length > 0 && (
            <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Button
                variant="secondary"
                active={!filters.subarea}
                onClick={() => setFilter("subarea", "")}
              >
                All {formatAreaLabel(effectiveArea)}
              </Button>
              {facetOptions.subareas.map((sub) => {
                const subActive =
                  filters.subarea.toLowerCase() === sub.value.toLowerCase();
                return (
                  <Button
                    key={sub.value}
                    variant="secondary"
                    active={subActive}
                    onClick={() =>
                      setFilter("subarea", subActive ? "" : sub.value)
                    }
                  >
                    {formatSlugTitle(sub.value)}{" "}
                    <span className="font-mono text-[11px] opacity-75 tabular-nums">
                      {sub.count}
                    </span>
                  </Button>
                );
              })}
            </div>
          )}

          {/* Controls Row: Sort Radio Sheet + Filters Toggle + Active Chips */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative" ref={sortSheetRef}>
                <Button
                  variant="secondary"
                  onClick={() => setSortSheetOpen((prev) => !prev)}
                  aria-expanded={sortSheetOpen}
                >
                  <span className="text-[#6b7280] dark:text-[#9ca3af]">
                    Sort:
                  </span>
                  <span className="font-semibold">{activeSortLabel}</span>
                  <ChevronDownIcon size={12} className="text-[#6b7280]" />
                </Button>

                {sortSheetOpen && (
                  <div
                    role="radiogroup"
                    aria-label="Sort repositories"
                    className="absolute left-0 z-30 mt-1.5 w-56 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-1.5 shadow-lg dark:border-[#26292e] dark:bg-[#17191b]"
                  >
                    {availableSortOptions.map((option) => {
                      const selected = sortBy === option.value;
                      return (
                        <Button
                          key={option.value}
                          variant="ghost"
                          active={selected}
                          align="between"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => {
                            setSortBy(option.value);
                            setSortSheetOpen(false);
                          }}
                          className="w-full"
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
                        </Button>
                      );
                    })}
                  </div>
                )}
              </div>

              <Button
                variant="secondary"
                active={filtersOpen || activeFilterCount > 0}
                onClick={() => setFiltersOpen((prev) => !prev)}
                aria-expanded={filtersOpen}
              >
                <SlidersIcon size={14} />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="rounded bg-[#15803d] px-1.5 py-0.5 font-mono text-[10px] leading-none text-white tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </Button>

              {activeChips.map((chip) => (
                <Button
                  key={chip.key}
                  variant="secondary"
                  active
                  onClick={() => setFilter(chip.key, "")}
                >
                  <span>{chip.label}</span>
                  <CloseIcon size={12} />
                </Button>
              ))}
            </div>

            {(activeFilterCount > 0 ||
              searchQuery ||
              (routeMode === "all" && effectiveBrowse !== "all")) && (
              <Button variant="ghost" onClick={resetView}>
                Reset view
              </Button>
            )}
          </div>

          <FiltersPanel />

          {/* Error State (only shown when no cached/SSR fallback repos are available) */}
          {error && !loading && !usingFallbackRepos && !heroRepo && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              <p className="font-semibold">Unable to load repository catalog</p>
              <p className="mt-1">{error}</p>
            </div>
          )}

          {/* Loading Skeleton (only shown when no SSR fallback repos exist) */}
          {loading && !error && !usingFallbackRepos && (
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
          {!loading && !error && !usingFallbackRepos && filteredRepos.length === 0 && (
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
          {heroRepo && (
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

              {!usingFallbackRepos && visibleCount < filteredRepos.length && (
                <div className="mt-6 text-center">
                  <Button
                    variant="secondary"
                    onClick={() =>
                      setPagination({
                        key: filterKey,
                        count: visibleCount + PAGE_SIZE,
                      })
                    }
                  >
                    Load more (
                    {(filteredRepos.length - visibleCount).toLocaleString()}{" "}
                    remaining)
                  </Button>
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
