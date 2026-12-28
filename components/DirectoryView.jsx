"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Button from "@/components/Button";
import {
  AlternativesDiscoveryCard,
  BeingDiscussedCard,
  CollectionDiscoveryCard,
} from "@/components/DiscoveryCards";
import ErrorBanner from "@/components/ErrorBanner";
import HomeCollectionsSection from "@/components/HomeCollectionsSection";
import FiltersPanel from "@/components/FiltersPanel";
import HeroRepoCard from "@/components/HeroRepoCard";
import HomeHero from "@/components/HomeHero";
import {
  ChevronDownIcon,
  CloseIcon,
  SlidersIcon,
} from "@/components/Icons";
import { useRepos } from "@/components/RepoProvider";
import RepoRow from "@/components/RepoRow";
import {
  resolveFeaturedCollections,
  summarizeCollectionCard,
} from "@/lib/collections";
import { useClickOutside } from "@/hooks/useOverlay";
import {
  formatAreaLabel,
  formatSlugTitle,
  getLatestRepoDate,
} from "@/lib/repos";

const INITIAL_PAGE_SIZE = 10;
const PAGE_STEP = 12;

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
  initialAlternativesCount = 0,
  initialTopAlternatives = [],
  initialFeaturedCollections = [],
}) {
  const {
    repos,
    filteredRepos,
    syncedAt,
    loading,
    error,
    retryLoad,
    settings,
    routeMode,
    effectiveBrowse,
    setBrowseMode,
    browseCounts,
    effectiveArea,
    searchQuery,
    setSearchQuery,
    sortBy,
    sortOverride,
    availableSortOptions,
    setSortBy,
    filters,
    setFilter,
    resetView,
    activeFilterCount,
    facetOptions,
    filtersOpen,
    setFiltersOpen,
  } = useRepos();

  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const sortSheetRef = useRef(null);
  const sortButtonRef = useRef(null);
  const sortOptionRefs = useRef([]);

  useClickOutside(sortSheetOpen, sortSheetRef, () => setSortSheetOpen(false));

  useEffect(() => {
    if (!sortSheetOpen) return undefined;
    const selectedIdx = Math.max(
      0,
      availableSortOptions.findIndex((o) => o.value === sortBy)
    );
    const raf = window.requestAnimationFrame(() => {
      sortOptionRefs.current[selectedIdx]?.focus();
    });
    const handleKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setSortSheetOpen(false);
        sortButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("keydown", handleKey);
    };
  }, [sortSheetOpen, availableSortOptions, sortBy]);

  const handleSortOptionKeyDown = (event, idx) => {
    const last = availableSortOptions.length - 1;
    let next = null;
    if (event.key === "ArrowDown") next = idx === last ? 0 : idx + 1;
    else if (event.key === "ArrowUp") next = idx === 0 ? last : idx - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;

    if (next !== null) {
      event.preventDefault();
      sortOptionRefs.current[next]?.focus();
    }
  };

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
    count: INITIAL_PAGE_SIZE,
  });
  const visibleCount =
    pagination.key === filterKey ? pagination.count : INITIAL_PAGE_SIZE;

  const latestDate = useMemo(() => {
    if (syncedAt) return String(syncedAt).slice(0, 10);
    return getLatestRepoDate(repos) || initialLatestDate || "recently";
  }, [repos, syncedAt, initialLatestDate]);

  const hasInitialRepos = Array.isArray(initialRepos) && initialRepos.length > 0;
  const usingFallbackRepos =
    hasInitialRepos && repos.length === 0 && (loading || Boolean(error));
  const displayedRepos = usingFallbackRepos ? initialRepos : filteredRepos;
  const visibleRepos = displayedRepos.slice(0, visibleCount);
  const heroRepo = visibleRepos[0] || null;
  const remainingRepos = visibleRepos.slice(1);

  const rowChunks = [];
  for (let i = 0; i < remainingRepos.length; i += 3) {
    rowChunks.push({
      startRank: i + 2,
      items: remainingRepos.slice(i, i + 3),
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
    searchQuery.trim() && {
      key: "__search__",
      label: `Search: ${searchQuery.trim()}`,
    },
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

  const featuredCollections = useMemo(() => {
    if (
      Array.isArray(initialFeaturedCollections) &&
      initialFeaturedCollections.length > 0
    ) {
      return initialFeaturedCollections;
    }
    if (!Array.isArray(repos) || repos.length === 0) return [];
    return resolveFeaturedCollections(repos).map(summarizeCollectionCard);
  }, [initialFeaturedCollections, repos]);

  const showHomeCollections =
    isHomepage &&
    !searchQuery &&
    activeFilterCount === 0 &&
    featuredCollections.length > 0;

  return (
    <main id="main-content" tabIndex={-1} className="w-full flex-1 focus:outline-none">
      {isHomepage && (
        <HomeHero
          initialTotalCount={initialTotalCount || 0}
          initialAlternativesCount={initialAlternativesCount}
          initialTopAlternatives={initialTopAlternatives}
        />
      )}

      <div
        id="catalog-feed"
        className={`mx-auto w-full max-w-[1160px] scroll-mt-16 px-4 pb-16 ${
          isHomepage ? "pt-6 sm:pt-8" : "pt-4 sm:pt-5"
        }`}
      >
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
          {/* Main Feed Column */}
          <div className="min-w-0 flex-1">
            {/* Homepage Section Heading */}
            {isHomepage ? (
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <h2
                    id="catalog-feed-heading"
                    tabIndex={-1}
                    className="text-base font-semibold tracking-tight text-[#111827] outline-none dark:text-[#f3f4f6]"
                  >
                    {pageTitle}
                  </h2>
                  <p className="text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                    {catalogMetaText}
                  </p>
                </div>
              </div>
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
                    aria-pressed={active}
                    onClick={() => setBrowseMode(tab.id)}
                  >
                    <span>{tab.label}</span>
                    {showCountShimmer ? (
                      <span
                        aria-hidden="true"
                        className="inline-block h-3 w-7 animate-pulse rounded bg-[#e5e7eb] dark:bg-[#26292e]"
                      />
                    ) : (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active
                            ? "text-[#15803d] dark:text-emerald-400"
                            : "text-[#4b5563] dark:text-[#9ca3af]"
                        }`}
                      >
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
            <div
              role="group"
              aria-label="Subarea filters"
              className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <Button
                variant="secondary"
                active={!filters.subarea}
                aria-pressed={!filters.subarea}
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
                    aria-pressed={subActive}
                    onClick={() =>
                      setFilter("subarea", subActive ? "" : sub.value)
                    }
                  >
                    {formatSlugTitle(sub.value)}{" "}
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        subActive
                          ? "text-[#15803d] dark:text-emerald-400"
                          : "text-[#4b5563] dark:text-[#9ca3af]"
                      }`}
                    >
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
                  ref={sortButtonRef}
                  variant="secondary"
                  onClick={() => setSortSheetOpen((prev) => !prev)}
                  aria-expanded={sortSheetOpen}
                  aria-haspopup="true"
                >
                  <span className="text-[#4b5563] dark:text-[#9ca3af]">
                    Sort:
                  </span>
                  <span className="font-semibold">{activeSortLabel}</span>
                  <ChevronDownIcon size={12} className="text-[#4b5563] dark:text-[#9ca3af]" />
                </Button>

                {sortSheetOpen && (
                  <div
                    role="radiogroup"
                    aria-label="Sort repositories"
                    className="absolute left-0 z-30 mt-1.5 w-56 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-1.5 shadow-lg dark:border-[#26292e] dark:bg-[#17191b]"
                  >
                    {availableSortOptions.map((option, idx) => {
                      const selected = sortBy === option.value;
                      return (
                        <button
                          key={option.value}
                          ref={(el) => {
                            sortOptionRefs.current[idx] = el;
                          }}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onKeyDown={(e) => handleSortOptionKeyDown(e, idx)}
                          onClick={() => {
                            setSortBy(option.value);
                            setSortSheetOpen(false);
                            sortButtonRef.current?.focus();
                          }}
                          className={`inline-flex h-9 w-full shrink-0 items-center justify-between gap-1.5 rounded-lg px-3.5 font-sans text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:focus-visible:outline-emerald-400 ${
                            selected
                              ? "bg-[#eef7f1] text-[#15803d] hover:bg-[#e2f2e7] dark:bg-[#18281f] dark:text-emerald-400 dark:hover:bg-[#1f3327]"
                              : "bg-transparent text-[#374151] hover:bg-[#f4f5f6] hover:text-[#111827] dark:text-[#d1d5db] dark:hover:bg-[#1f2226] dark:hover:text-[#f3f4f6]"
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

              <Button
                variant="secondary"
                active={filtersOpen || activeFilterCount > 0}
                onClick={() => setFiltersOpen((prev) => !prev)}
                aria-expanded={filtersOpen}
                aria-controls="repository-filters-panel"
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
                  aria-label={`Remove filter: ${chip.label}`}
                  onClick={() =>
                    chip.key === "__search__"
                      ? setSearchQuery("")
                      : setFilter(chip.key, "")
                  }
                >
                  <span className="max-w-[200px] truncate">{chip.label}</span>
                  <CloseIcon size={12} />
                </Button>
              ))}
            </div>

            {(activeFilterCount > 0 ||
              searchQuery ||
              (routeMode === "all" && effectiveBrowse !== "all") ||
              (routeMode === "trending" &&
                sortOverride &&
                sortOverride !== "trending")) && (
              <Button variant="ghost" onClick={resetView}>
                Reset view
              </Button>
            )}
          </div>

          <FiltersPanel />

          {/* Error State (only shown when no cached/SSR fallback repos are available) */}
          {error && !loading && !usingFallbackRepos && !heroRepo && (
            <ErrorBanner
              title="Unable to load repository catalog"
              message={error}
              onRetry={retryLoad}
            />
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
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {effectiveBrowse === "saved" && !searchQuery && activeFilterCount === 0 ? (
                  <Button
                    variant="secondary"
                    onClick={() => setBrowseMode("all", { resetFilters: true })}
                  >
                    Explore repositories
                  </Button>
                ) : (
                  <Button variant="secondary" onClick={resetView}>
                    Reset view
                  </Button>
                )}
              </div>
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
                        count: visibleCount + PAGE_STEP,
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
        {settings.showDiscoveryCards && !error && (
          <aside
            aria-label="Discovery highlights"
            className="hidden space-y-4 xl:block xl:w-[320px] xl:shrink-0"
          >
            {loading ? (
              <>
                <div className="h-[248px] rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
                <div className="h-[260px] rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
                <div className="h-[196px] rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
              </>
            ) : (
              <>
                <AlternativesDiscoveryCard />
                <BeingDiscussedCard />
                <CollectionDiscoveryCard />
              </>
            )}
          </aside>
        )}
        </div>
      </div>

      {showHomeCollections && (
        <HomeCollectionsSection collections={featuredCollections} />
      )}
    </main>
  );
}
