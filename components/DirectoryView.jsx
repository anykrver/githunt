"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlternativesDiscoveryCard,
  BeingDiscussedCard,
  CollectionDiscoveryCard,
} from "@/components/DiscoveryCards";
import FiltersPanel from "@/components/FiltersPanel";
import HeroRepoCard from "@/components/HeroRepoCard";
import RepoPageView from "@/components/RepoPageView";
import { useRepos } from "@/components/RepoProvider";
import RepoRow from "@/components/RepoRow";
import {
  calculateHeat,
  computeWorthScore,
  formatAreaLabel,
  getLicenseBucket,
  getSetupEffort,
  isNewRepo,
  SORT_OPTIONS,
} from "@/lib/repos";

const PAGE_SIZE = 50;

const BROWSE_TITLES = {
  all: "All repos",
  trending: "Trending",
  hidden_gems: "Hidden gems",
  new_week: "New this week",
  multi_picked: "Picked more than once",
  alternatives: "Alternatives",
  collections: "Collections",
  saved: "Saved",
};

export default function DirectoryView({ mode = "all", areaSlug = null }) {
  const {
    repos,
    syncedAt,
    referenceNowMs,
    loading,
    syncing,
    error,
    syncError,
    syncRepos,
    settings,
    browseMode,
    setBrowseMode,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    filters,
    setFilter,
    clearFilters,
    activeFilterCount,
    filtersOpen,
    setFiltersOpen,
    savedMap,
    selectedRepo,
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

  const effectiveBrowse =
    mode === "trending"
      ? "trending"
      : mode === "alternatives"
        ? "alternatives"
        : browseMode;

  const effectiveArea = areaSlug
    ? decodeURIComponent(areaSlug).toLowerCase()
    : filters.area
      ? filters.area.toLowerCase()
      : null;

  const effectiveSort =
    effectiveBrowse === "trending" && sortBy === settings.defaultSort
      ? "trending"
      : sortBy;

  const filterKey = JSON.stringify({
    mode,
    effectiveBrowse,
    effectiveArea,
    searchQuery,
    effectiveSort,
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
    return maxDate || "recently";
  }, [repos, syncedAt]);

  const filteredRepos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = repos.filter((item) => {
      if (settings.hideAi && (item.area || "").toLowerCase() === "ai") {
        return false;
      }

      if (effectiveArea && (item.area || "").toLowerCase() !== effectiveArea) {
        return false;
      }

      if (effectiveBrowse === "trending") {
        if (item.starsThisWeek < 50 && !item.trending) return false;
      } else if (effectiveBrowse === "hidden_gems") {
        if (item.stars >= 1000 || item.starsThisWeek <= 0) return false;
      } else if (effectiveBrowse === "new_week") {
        if (!isNewRepo(item, referenceNowMs)) return false;
      } else if (effectiveBrowse === "multi_picked") {
        if (item.picks <= 1) return false;
      } else if (effectiveBrowse === "alternatives") {
        if ((item.alternativeTo || []).length === 0) return false;
      } else if (effectiveBrowse === "collections") {
        if (item.stars < 100 || item.picks <= 1) return false;
      } else if (effectiveBrowse === "saved") {
        if (!savedMap[item.repo]) return false;
      }

      if (filters.form && !(item.forms || []).includes(filters.form)) {
        return false;
      }
      if (
        filters.platform &&
        !(item.platforms || []).includes(filters.platform)
      ) {
        return false;
      }
      if (
        filters.worksWith &&
        !(item.worksWith || []).includes(filters.worksWith)
      ) {
        return false;
      }
      if (filters.theme) {
        const hasTheme =
          (item.tags || []).includes(filters.theme) ||
          (item.topics || []).includes(filters.theme);
        if (!hasTheme) return false;
      }
      if (
        filters.license &&
        getLicenseBucket(item.license) !== filters.license
      ) {
        return false;
      }
      if (filters.setup && getSetupEffort(item) !== filters.setup) {
        return false;
      }
      if (filters.language && item.language !== filters.language) {
        return false;
      }
      if (filters.alternativeTo) {
        const target = filters.alternativeTo.toLowerCase();
        const matchesAlt = (item.alternativeTo || []).some(
          (a) => a.toLowerCase() === target
        );
        if (!matchesAlt) return false;
      }

      if (!query) return true;

      return (
        item.repo.toLowerCase().includes(query) ||
        (item.line || "").toLowerCase().includes(query) ||
        (item.description || "").toLowerCase().includes(query) ||
        (item.language || "").toLowerCase().includes(query) ||
        (item.area || "").toLowerCase().includes(query) ||
        (item.subarea || "").toLowerCase().includes(query) ||
        (item.forms || []).some((f) => f.toLowerCase().includes(query)) ||
        (item.platforms || []).some((p) => p.toLowerCase().includes(query)) ||
        (item.worksWith || []).some((w) => w.toLowerCase().includes(query)) ||
        (item.tags || []).some((t) => t.toLowerCase().includes(query)) ||
        (item.topics || []).some((t) => t.toLowerCase().includes(query)) ||
        (item.alternativeTo || []).some((a) => a.toLowerCase().includes(query))
      );
    });

    const sorted = [...matched];
    if (effectiveSort === "stars_today") {
      sorted.sort(
        (a, b) => b.starsThisWeek - a.starsThisWeek || b.stars - a.stars
      );
    } else if (effectiveSort === "most_picked") {
      sorted.sort((a, b) => b.picks - a.picks || b.stars - a.stars);
    } else if (effectiveSort === "trending") {
      sorted.sort(
        (a, b) =>
          calculateHeat(b.starsThisWeek, b.stars) -
            calculateHeat(a.starsThisWeek, a.stars) ||
          b.starsThisWeek - a.starsThisWeek
      );
    } else if (effectiveSort === "most_stars") {
      sorted.sort((a, b) => b.stars - a.stars);
    } else if (effectiveSort === "newest_picks") {
      sorted.sort((a, b) => {
        const dB = b.firstSeen || "";
        const dA = a.firstSeen || "";
        if (dB !== dA) return dB.localeCompare(dA);
        return (
          calculateHeat(b.starsThisWeek, b.stars) -
          calculateHeat(a.starsThisWeek, a.stars)
        );
      });
    } else if (effectiveSort === "recently_updated") {
      sorted.sort((a, b) => (b.pushedAt || "").localeCompare(a.pushedAt || ""));
    } else if (effectiveSort === "recently_saved") {
      sorted.sort((a, b) => (savedMap[b.repo] || 0) - (savedMap[a.repo] || 0));
    } else {
      sorted.sort(
        (a, b) =>
          computeWorthScore(b, referenceNowMs) -
          computeWorthScore(a, referenceNowMs)
      );
    }

    return sorted;
  }, [
    repos,
    settings.hideAi,
    effectiveArea,
    effectiveBrowse,
    referenceNowMs,
    savedMap,
    filters,
    searchQuery,
    effectiveSort,
  ]);

  if (selectedRepo) {
    return <RepoPageView repo={selectedRepo} />;
  }

  const visibleRepos = filteredRepos.slice(0, visibleCount);
  const heroRepo = visibleRepos[0] || null;
  const remainingRepos = visibleRepos.slice(1);

  // Split #2+ rows into chunks of 6 so discovery cards intersperse every 6 rows
  const rowChunks = [];
  for (let i = 0; i < remainingRepos.length; i += 6) {
    rowChunks.push({
      startRank: i + 2,
      items: remainingRepos.slice(i, i + 6),
    });
  }

  const pageTitle = effectiveArea
    ? formatAreaLabel(effectiveArea)
    : BROWSE_TITLES[effectiveBrowse] || "All repos";

  const activeSortLabel =
    SORT_OPTIONS.find((o) => o.value === effectiveSort)?.label ||
    "Worth a look";

  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-16">
      <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
        {/* Main Feed Column */}
        <div className="min-w-0 flex-1">
          {/* Page Header */}
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                {pageTitle}
              </h1>
              <p className="mt-0.5 text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                {loading
                  ? "Loading catalog…"
                  : `${filteredRepos.length.toLocaleString()} repos, updated ${latestDate}`}
              </p>
            </div>

            <button
              type="button"
              onClick={syncRepos}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] disabled:opacity-50 dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
            >
              <span aria-hidden="true" className={syncing ? "animate-spin" : ""}>
                ↻
              </span>
              <span>{syncing ? "Syncing…" : "Sync Repos"}</span>
            </button>
          </div>

          {syncError && (
            <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              Sync error: {syncError}
            </div>
          )}

          {/* Controls Row: Sort Radio Sheet + Filters Toggle */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {/* Sort Radio Sheet Trigger */}
              <div className="relative" ref={sortSheetRef}>
                <button
                  type="button"
                  onClick={() => setSortSheetOpen((prev) => !prev)}
                  aria-expanded={sortSheetOpen}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                >
                  <span className="text-[#6b7280] dark:text-[#9ca3af]">
                    Sort:
                  </span>
                  <span>{activeSortLabel}</span>
                  <span aria-hidden="true" className="text-[10px]">
                    ▾
                  </span>
                </button>

                {sortSheetOpen && (
                  <div
                    role="radiogroup"
                    aria-label="Sort repositories"
                    className="absolute left-0 z-30 mt-1.5 w-56 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-1.5 shadow-lg dark:border-[#26292e] dark:bg-[#17191b]"
                  >
                    {SORT_OPTIONS.map((option) => {
                      const selected = effectiveSort === option.value;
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
                              ? "bg-[#dcfce7] font-semibold text-[#15803d] dark:bg-emerald-950/70 dark:text-emerald-400"
                              : "text-[#111827] hover:bg-[#f4f5f6] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                          }`}
                        >
                          <span>{option.label}</span>
                          <span
                            aria-hidden="true"
                            className={`h-3.5 w-3.5 rounded-full border flex items-center justify-center ${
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

              {/* Filters Panel Toggle */}
              <button
                type="button"
                onClick={() => setFiltersOpen((prev) => !prev)}
                aria-expanded={filtersOpen}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                  filtersOpen || activeFilterCount > 0
                    ? "border-[#15803d]/40 bg-[#dcfce7] text-[#15803d] dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                    : "border-[#e5e7eb] bg-[#ffffff] text-[#111827] hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                }`}
              >
                <span>≡ Filters</span>
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-[#15803d] px-1.5 py-0.5 font-mono text-[10px] leading-none text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {filters.alternativeTo && (
                <button
                  type="button"
                  onClick={() => setFilter("alternativeTo", "")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#15803d]/40 bg-[#dcfce7] px-3 text-xs font-medium text-[#15803d] dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                >
                  <span>Instead of {filters.alternativeTo}</span>
                  <span>✕</span>
                </button>
              )}
            </div>

            {(activeFilterCount > 0 ||
              searchQuery ||
              effectiveBrowse !== "all") && (
              <button
                type="button"
                onClick={() => {
                  clearFilters();
                  setSearchQuery("");
                  setBrowseMode("all");
                }}
                className="text-xs font-medium text-[#6b7280] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
              >
                Reset view
              </button>
            )}
          </div>

          <FiltersPanel />

          {/* Error State */}
          {error && !loading && (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 p-5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              <p className="font-semibold">Unable to load repository catalog.</p>
              <p className="mt-1">{error}</p>
              <button
                type="button"
                onClick={syncRepos}
                disabled={syncing}
                className="mt-3 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
              >
                {syncing ? "Syncing…" : "↻ Retry Sync"}
              </button>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading && !error && (
            <div className="space-y-4">
              <div className="h-48 animate-pulse rounded-2xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
              <div className="divide-y divide-[#e5e7eb] rounded-2xl border border-[#e5e7eb] bg-[#ffffff] dark:divide-[#26292e] dark:border-[#26292e] dark:bg-[#17191b]">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="flex gap-3 p-4">
                    <div className="h-10 w-10 shrink-0 animate-pulse rounded-lg bg-[#e5e7eb] dark:bg-[#26292e]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-44 animate-pulse rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
                      <div className="h-3.5 w-3/4 animate-pulse rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && filteredRepos.length === 0 && (
            <div className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] px-6 py-14 text-center dark:border-[#26292e] dark:bg-[#17191b]">
              <p className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
                No matching repositories
              </p>
              <p className="mt-1 text-xs text-[#6b7280] dark:text-[#9ca3af]">
                {effectiveBrowse === "saved" ||
                effectiveSort === "recently_saved"
                  ? "Click ☆ Save on any repository to bookmark it here."
                  : "Try adjusting your search or filter selections."}
              </p>
            </div>
          )}

          {/* #1 Hero Card + #2+ Grouped Card Chunks + Interspersed Discovery Cards */}
          {!loading && !error && heroRepo && (
            <>
              <HeroRepoCard repo={heroRepo} />

              <div className="space-y-4">
                {rowChunks.map((chunk, chunkIdx) => (
                  <div key={chunk.startRank} className="space-y-4">
                    <div className="divide-y divide-[#e5e7eb] overflow-hidden rounded-2xl border border-[#e5e7eb] bg-[#ffffff] dark:divide-[#26292e] dark:border-[#26292e] dark:bg-[#17191b]">
                      {chunk.items.map((repo, idx) => (
                        <RepoRow
                          key={repo.repo}
                          repo={repo}
                          rank={chunk.startRank + idx}
                        />
                      ))}
                    </div>

                    {settings.showDiscoveryCards && chunkIdx === 0 && (
                      <AlternativesDiscoveryCard />
                    )}
                    {settings.showDiscoveryCards && chunkIdx === 1 && (
                      <BeingDiscussedCard />
                    )}
                    {settings.showDiscoveryCards && chunkIdx === 2 && (
                      <CollectionDiscoveryCard />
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
                    className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] px-5 py-2.5 text-xs font-semibold text-[#111827] shadow-xs transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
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
