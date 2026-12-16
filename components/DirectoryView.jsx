"use client";

import { useMemo, useState } from "react";
import RepoDrawer from "@/components/RepoDrawer";
import { useRepos } from "@/components/RepoProvider";
import RepoRow from "@/components/RepoRow";
import SubmitRepoModal from "@/components/SubmitRepoModal";
import {
  computeSearchRelevance,
  computeWorthScore,
  formatAreaLabel,
  formatRelativeTime,
  formatSlugTitle,
  isAlternativeRepo,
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
    loading,
    syncing,
    error,
    syncError,
    syncRepos,
    searchQuery,
    setSearchQuery,
    sortBy,
    activeSubarea,
    setActiveSubarea,
  } = useRepos();

  const effectiveSort = useMemo(() => {
    if (mode === "trending" && sortBy === "worth") return "trending";
    if (searchQuery.trim() && sortBy === "worth") return "best_match";
    return sortBy;
  }, [mode, sortBy, searchQuery]);

  const filterKey = `${mode}|${areaSlug || ""}|${activeSubarea || ""}|${searchQuery}|${effectiveSort}`;
  const [pagination, setPagination] = useState({
    key: filterKey,
    count: PAGE_SIZE,
  });
  const visibleCount =
    pagination.key === filterKey ? pagination.count : PAGE_SIZE;

  const normalizedArea = areaSlug
    ? decodeURIComponent(areaSlug).toLowerCase()
    : null;

  const referenceTimeMs = useMemo(() => {
    let maxTs = 0;
    for (const item of repos) {
      const candidate = item.picked_at || item.pushed_at;
      if (!candidate) continue;
      const ts = Date.parse(candidate);
      if (!Number.isNaN(ts) && ts > maxTs) maxTs = ts;
    }
    return maxTs || Date.parse("2026-12-16T00:00:00Z");
  }, [repos]);

  const filteredRepos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = repos.filter((item) => {
      if (mode === "area" && normalizedArea) {
        if ((item.area || "").toLowerCase() !== normalizedArea) {
          return false;
        }
        if (
          activeSubarea &&
          (item.subarea || "").toLowerCase() !== activeSubarea.toLowerCase()
        ) {
          return false;
        }
      } else if (mode === "alternatives") {
        if (!isAlternativeRepo(item)) {
          return false;
        }
      }

      if (!query) return true;

      if (item.repo.toLowerCase().includes(query)) return true;
      if (item.description && item.description.toLowerCase().includes(query)) {
        return true;
      }
      if (item.language && item.language.toLowerCase().includes(query)) {
        return true;
      }
      if (item.area && item.area.toLowerCase().includes(query)) {
        return true;
      }
      if (item.subarea && item.subarea.toLowerCase().includes(query)) {
        return true;
      }
      if (
        Array.isArray(item.topics) &&
        item.topics.some((topic) => topic.toLowerCase().includes(query))
      ) {
        return true;
      }
      return false;
    });

    const sorted = [...matched];
    if (effectiveSort === "trending") {
      sorted.sort(
        (a, b) =>
          b.heat - a.heat ||
          b.stars_week - a.stars_week ||
          b.stars - a.stars
      );
    } else if (effectiveSort === "stars_week") {
      sorted.sort(
        (a, b) => b.stars_week - a.stars_week || b.heat - a.heat
      );
    } else if (effectiveSort === "most_picked") {
      sorted.sort(
        (a, b) => b.stars - a.stars || b.picks - a.picks || b.heat - a.heat
      );
    } else if (effectiveSort === "best_match" && query) {
      sorted.sort((a, b) => {
        const scoreDiff =
          computeSearchRelevance(b, query) - computeSearchRelevance(a, query);
        if (scoreDiff !== 0) return scoreDiff;
        return b.heat - a.heat || b.stars - a.stars;
      });
    } else {
      sorted.sort((a, b) => {
        const scoreDiff =
          computeWorthScore(b, referenceTimeMs) -
          computeWorthScore(a, referenceTimeMs);
        if (scoreDiff !== 0) return scoreDiff;
        return b.heat - a.heat;
      });
    }

    return sorted;
  }, [
    repos,
    mode,
    normalizedArea,
    activeSubarea,
    searchQuery,
    effectiveSort,
    referenceTimeMs,
  ]);

  const visibleRepos = useMemo(
    () => filteredRepos.slice(0, visibleCount),
    [filteredRepos, visibleCount]
  );

  const sectionLabel = useMemo(() => {
    if (mode === "trending") return "Trending";
    if (mode === "alternatives") return "Open-Source Alternatives";
    if (mode === "area" && normalizedArea) {
      const base = formatAreaLabel(normalizedArea);
      return activeSubarea ? `${base} › ${formatSlugTitle(activeSubarea)}` : base;
    }
    return "All Repos";
  }, [mode, normalizedArea, activeSubarea]);

  const displayTotal = totalRepos || repos.length;

  return (
    <main className="mx-auto w-full max-w-[880px] flex-1 px-4 pt-3 pb-16">
      {/* Subtle Sync Status Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#1f1f23] bg-[#111114]/70 px-3 py-2 text-xs text-[#71717a]">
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
        <div className="mb-3 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          Sync error: {syncError}
        </div>
      )}

      {/* Minimal Section Line */}
      <div className="flex items-center justify-between border-b border-[#1f1f23] pb-2.5 text-xs text-[#71717a]">
        <div className="flex items-center gap-2">
          <span className="font-medium text-zinc-300">{sectionLabel}</span>
          {activeSubarea && mode === "area" && (
            <button
              type="button"
              onClick={() => setActiveSubarea(null)}
              className="text-[11px] text-[#71717a] hover:text-zinc-200"
            >
              (clear subarea)
            </button>
          )}
        </div>
        <span className="font-mono tabular-nums">
          {loading
            ? "Loading…"
            : `Showing ${visibleRepos.length.toLocaleString()} of ${filteredRepos.length.toLocaleString()} ${
                filteredRepos.length === 1 ? "repo" : "repos"
              }`}
        </span>
      </div>

      {/* Explicit Fetch Error State */}
      {error && !loading && (
        <div className="mt-6 rounded-md border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-200">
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

      {/* Loading Skeleton */}
      {loading && !error && (
        <div className="divide-y divide-[#1f1f23]">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div key={idx} className="flex gap-3.5 py-4">
              <div className="h-9 w-9 shrink-0 animate-pulse rounded-md bg-[#111114]" />
              <div className="flex-1">
                <div className="h-4 w-48 animate-pulse rounded bg-[#111114]" />
                <div className="mt-2 h-3.5 w-3/4 animate-pulse rounded bg-[#111114]" />
                <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-[#111114]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredRepos.length === 0 && (
        <div className="border-b border-[#1f1f23] py-14 text-center">
          <p className="text-sm font-medium text-zinc-200">
            No matching repositories
          </p>
          <p className="mt-1 text-xs text-[#71717a]">
            Try clearing your search or switching category.
          </p>
          {(searchQuery || activeSubarea) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveSubarea(null);
              }}
              className="mt-4 rounded-md border border-[#1f1f23] bg-[#111114] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-zinc-700 hover:text-white"
            >
              Reset filters
            </button>
          )}
        </div>
      )}

      {/* Directory Rows */}
      {!loading && !error && visibleRepos.length > 0 && (
        <>
          <div>
            {visibleRepos.map((repo) => (
              <RepoRow key={repo.repo} repo={repo} />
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
                Load More ({(filteredRepos.length - visibleCount).toLocaleString()}{" "}
                remaining)
              </button>
            </div>
          )}
        </>
      )}

      <RepoDrawer />
      <SubmitRepoModal />
    </main>
  );
}
