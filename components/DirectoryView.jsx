"use client";

import { useMemo, useState } from "react";
import DiscoveryCards from "@/components/DiscoveryCards";
import FiltersDrawer from "@/components/FiltersDrawer";
import HeroRepoCard from "@/components/HeroRepoCard";
import RepoPageView from "@/components/RepoPageView";
import { useRepos } from "@/components/RepoProvider";
import RepoRow from "@/components/RepoRow";
import SubmitRepoModal from "@/components/SubmitRepoModal";
import {
  calculateHeat,
  computeWorthScore,
  formatAreaLabel,
  formatRelativeTime,
  getLicenseBucket,
} from "@/lib/repos";

const PAGE_SIZE = 50;

function formatSyncedTimestamp(syncedAt) {
  if (!syncedAt) return "just now";
  try {
    const formatted = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(syncedAt));
    return `${formatted} (${formatRelativeTime(syncedAt)})`;
  } catch {
    return String(syncedAt);
  }
}

export default function DirectoryView({ mode = "all", areaSlug = null }) {
  const {
    repos,
    totalRepos,
    syncedAt,
    referenceNowMs,
    loading,
    syncing,
    error,
    syncError,
    syncRepos,
    searchQuery,
    setSearchQuery,
    sortBy,
    filters,
    clearFilters,
    activeFilterCount,
    alternativeFilter,
    setAlternativeFilter,
    savedMap,
    selectedRepo,
  } = useRepos();

  const effectiveSort = useMemo(() => {
    if (mode === "trending" && sortBy === "worth") return "trending";
    return sortBy;
  }, [mode, sortBy]);

  const filterKey = JSON.stringify({
    mode,
    areaSlug,
    searchQuery,
    effectiveSort,
    filters,
    alternativeFilter,
  });

  const [pagination, setPagination] = useState({
    key: filterKey,
    count: PAGE_SIZE,
  });
  const visibleCount =
    pagination.key === filterKey ? pagination.count : PAGE_SIZE;

  const normalizedArea = areaSlug
    ? decodeURIComponent(areaSlug).toLowerCase()
    : null;

  const filteredRepos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const nowMs = referenceNowMs;

    const matched = repos.filter((item) => {
      if (mode === "area" && normalizedArea) {
        if ((item.area || "").toLowerCase() !== normalizedArea) return false;
      } else if (mode === "alternatives") {
        if (
          (!item.alternativeTo || item.alternativeTo.length === 0) &&
          !(item.line || "").toLowerCase().includes("alternative") &&
          !(item.description || "").toLowerCase().includes("alternative")
        ) {
          return false;
        }
      }

      if (effectiveSort === "trending") {
        if (item.starsThisWeek < 50 && !item.trending) return false;
      } else if (effectiveSort === "hidden_gems") {
        if (item.stars >= 1000) return false;
      } else if (effectiveSort === "recently_saved") {
        if (!savedMap[item.repo]) return false;
      }

      if (
        filters.areas.length > 0 &&
        !filters.areas.includes(item.area || "")
      ) {
        return false;
      }
      if (
        filters.subareas.length > 0 &&
        !filters.subareas.includes(item.subarea || "")
      ) {
        return false;
      }
      if (
        filters.forms.length > 0 &&
        !filters.forms.some((f) => (item.forms || []).includes(f))
      ) {
        return false;
      }
      if (
        filters.platforms.length > 0 &&
        !filters.platforms.some((p) => (item.platforms || []).includes(p))
      ) {
        return false;
      }
      if (
        filters.worksWith.length > 0 &&
        !filters.worksWith.some((w) => (item.worksWith || []).includes(w))
      ) {
        return false;
      }
      if (
        filters.licenses.length > 0 &&
        !filters.licenses.includes(getLicenseBucket(item.license))
      ) {
        return false;
      }

      if (alternativeFilter) {
        const altLower = alternativeFilter.toLowerCase();
        const matchesAlt = (item.alternativeTo || []).some(
          (a) => a.toLowerCase() === altLower
        );
        if (!matchesAlt) return false;
      }

      if (!query) return true;

      if (item.repo.toLowerCase().includes(query)) return true;
      if ((item.line || "").toLowerCase().includes(query)) return true;
      if ((item.description || "").toLowerCase().includes(query)) return true;
      if ((item.language || "").toLowerCase().includes(query)) return true;
      if ((item.area || "").toLowerCase().includes(query)) return true;
      if ((item.subarea || "").toLowerCase().includes(query)) return true;
      if ((item.forms || []).some((f) => f.toLowerCase().includes(query))) {
        return true;
      }
      if ((item.platforms || []).some((p) => p.toLowerCase().includes(query))) {
        return true;
      }
      if ((item.worksWith || []).some((w) => w.toLowerCase().includes(query))) {
        return true;
      }
      if ((item.tags || []).some((t) => t.toLowerCase().includes(query))) {
        return true;
      }
      if ((item.topics || []).some((t) => t.toLowerCase().includes(query))) {
        return true;
      }
      if (
        (item.alternativeTo || []).some((a) => a.toLowerCase().includes(query))
      ) {
        return true;
      }
      return false;
    });

    const sorted = [...matched];
    if (effectiveSort === "trending" || effectiveSort === "hidden_gems") {
      sorted.sort(
        (a, b) =>
          calculateHeat(b.starsThisWeek, b.stars) -
            calculateHeat(a.starsThisWeek, a.stars) ||
          b.starsThisWeek - a.starsThisWeek
      );
    } else if (effectiveSort === "stars_today") {
      sorted.sort(
        (a, b) => b.starsThisWeek - a.starsThisWeek || b.stars - a.stars
      );
    } else if (effectiveSort === "most_picked") {
      sorted.sort((a, b) => b.picks - a.picks || b.stars - a.stars);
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
      sorted.sort((a, b) => {
        const dB = b.pushedAt || "";
        const dA = a.pushedAt || "";
        if (dB !== dA) return dB.localeCompare(dA);
        return b.stars - a.stars;
      });
    } else if (effectiveSort === "recently_saved") {
      sorted.sort((a, b) => (savedMap[b.repo] || 0) - (savedMap[a.repo] || 0));
    } else {
      sorted.sort(
        (a, b) => computeWorthScore(b, nowMs) - computeWorthScore(a, nowMs)
      );
    }

    return sorted;
  }, [
    repos,
    mode,
    normalizedArea,
    searchQuery,
    effectiveSort,
    filters,
    alternativeFilter,
    savedMap,
    referenceNowMs,
  ]);

  if (selectedRepo) {
    return (
      <>
        <RepoPageView repo={selectedRepo} />
        <FiltersDrawer />
        <SubmitRepoModal />
      </>
    );
  }

  const visibleRepos = filteredRepos.slice(0, visibleCount);
  const heroRepo = visibleRepos[0] || null;
  const listRepos = visibleRepos.slice(1);
  const splitIndex = Math.min(5, listRepos.length);
  const firstChunk = listRepos.slice(0, splitIndex);
  const restChunk = listRepos.slice(splitIndex);

  const sectionLabel =
    mode === "trending"
      ? "Trending"
      : mode === "alternatives"
        ? "Open-Source Alternatives"
        : mode === "area" && normalizedArea
          ? formatAreaLabel(normalizedArea)
          : "Worth a look";

  const displayTotal = totalRepos || repos.length;

  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-4 pb-16">
      {/* Subtle Sync Status Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#1f1f23] bg-[#111114]/70 px-3 py-2 text-xs text-[#71717a]">
        <div className="min-w-0 truncate">
          {loading ? (
            <span>Loading starwire catalog…</span>
          ) : error ? (
            <span className="text-rose-400">{error}</span>
          ) : (
            <span>
              Synced{" "}
              <span className="font-mono text-zinc-200 tabular-nums">
                {displayTotal.toLocaleString()}
              </span>{" "}
              repos from starwire · Last updated{" "}
              <span className="text-zinc-300">
                {formatSyncedTimestamp(syncedAt)}
              </span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={syncRepos}
          disabled={syncing}
          className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[#1f1f23] bg-[#09090b] px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true" className={syncing ? "animate-spin" : ""}>
            ↻
          </span>
          <span>{syncing ? "Syncing…" : "Sync Repos"}</span>
        </button>
      </div>

      {syncError && (
        <div className="mb-4 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          Sync error: {syncError}
        </div>
      )}

      {/* Active Alternative Filter Chip */}
      {alternativeFilter && (
        <div className="mb-3 flex items-center justify-between rounded-md border border-[#10b981]/50 bg-[#10b981]/10 px-3 py-2 text-xs text-[#10b981]">
          <span>
            Showing open-source alternatives to{" "}
            <strong className="font-semibold">{alternativeFilter}</strong>
          </span>
          <button
            type="button"
            onClick={() => setAlternativeFilter(null)}
            className="font-mono text-[11px] underline"
          >
            Clear
          </button>
        </div>
      )}

      {/* Main Content + Desktop Right Rail */}
      <div className="flex flex-col gap-8 xl:flex-row xl:items-start">
        {/* Left/Center Main List */}
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex items-center justify-between border-b border-[#1f1f23] pb-2 text-xs text-[#71717a]">
            <span className="font-medium text-zinc-300">{sectionLabel}</span>
            <span className="font-mono tabular-nums">
              {loading
                ? "Loading…"
                : `Showing ${visibleRepos.length.toLocaleString()} of ${filteredRepos.length.toLocaleString()} repos`}
            </span>
          </div>

          {error && !loading && (
            <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
              <p className="font-medium">Could not load repositories.</p>
              <p className="mt-1 text-rose-300/80">{error}</p>
              <button
                type="button"
                onClick={syncRepos}
                disabled={syncing}
                className="mt-3 rounded border border-rose-400/40 bg-rose-500/20 px-3 py-1.5 font-mono text-[11px] font-medium text-rose-100 hover:bg-rose-500/30"
              >
                {syncing ? "Syncing…" : "↻ Retry Sync"}
              </button>
            </div>
          )}

          {loading && !error && (
            <div className="space-y-3">
              <div className="h-44 animate-pulse rounded-md border border-[#1f1f23] bg-[#111114]" />
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex gap-3 border-b border-[#1f1f23] py-3.5"
                >
                  <div className="h-8 w-8 shrink-0 animate-pulse rounded-md bg-[#111114]" />
                  <div className="flex-1">
                    <div className="h-4 w-48 animate-pulse rounded bg-[#111114]" />
                    <div className="mt-2 h-3.5 w-3/4 animate-pulse rounded bg-[#111114]" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && !error && filteredRepos.length === 0 && (
            <div className="border-b border-[#1f1f23] py-14 text-center">
              <p className="text-sm font-medium text-zinc-200">
                No matching repositories
              </p>
              <p className="mt-1 text-xs text-[#71717a]">
                {effectiveSort === "recently_saved"
                  ? "Bookmark repositories with ☆ Save to see them here."
                  : "Try adjusting your search query or filters."}
              </p>
              {(searchQuery || activeFilterCount > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    clearFilters();
                  }}
                  className="mt-4 rounded-md border border-[#1f1f23] bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-700 hover:text-white"
                >
                  Reset filters
                </button>
              )}
            </div>
          )}

          {!loading && !error && heroRepo && (
            <>
              <HeroRepoCard repo={heroRepo} />

              <div>
                {firstChunk.map((repo, idx) => (
                  <RepoRow key={repo.repo} repo={repo} rank={idx + 2} />
                ))}
              </div>

              {/* Inline Discovery Cards on Mobile/Tablet (< xl) */}
              <div className="my-5 xl:hidden">
                <DiscoveryCards />
              </div>

              <div>
                {restChunk.map((repo, idx) => (
                  <RepoRow
                    key={repo.repo}
                    repo={repo}
                    rank={splitIndex + idx + 2}
                  />
                ))}
              </div>

              {visibleCount < filteredRepos.length && (
                <div className="pt-5 text-center">
                  <button
                    type="button"
                    onClick={() =>
                      setPagination({
                        key: filterKey,
                        count: visibleCount + PAGE_SIZE,
                      })
                    }
                    className="rounded-md border border-[#1f1f23] bg-[#111114] px-4 py-2 font-mono text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white"
                  >
                    Load More (
                    {(filteredRepos.length - visibleCount).toLocaleString()}{" "}
                    remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Rail Discovery Cards on Desktop (xl+) */}
        {!loading && !error && (
          <aside className="hidden xl:block xl:w-[310px] xl:shrink-0">
            <DiscoveryCards />
          </aside>
        )}
      </div>

      <FiltersDrawer />
      <SubmitRepoModal />
    </main>
  );
}
