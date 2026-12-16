"use client";

import Link from "next/link";
import { useMemo } from "react";
import FiltersDrawer from "@/components/FiltersDrawer";
import RepoPageView from "@/components/RepoPageView";
import { useRepos } from "@/components/RepoProvider";
import SubmitRepoModal from "@/components/SubmitRepoModal";
import { formatSlugTitle } from "@/lib/repos";

export default function AreasPage() {
  const { repos, areas, loading, selectedRepo, setFilters } = useRepos();

  const subareasByArea = useMemo(() => {
    const map = new Map();
    for (const item of repos) {
      if (!item.area || !item.subarea) continue;
      const areaKey = item.area.toLowerCase();
      if (!map.has(areaKey)) map.set(areaKey, new Map());
      const subMap = map.get(areaKey);
      subMap.set(item.subarea, (subMap.get(item.subarea) || 0) + 1);
    }
    return map;
  }, [repos]);

  if (selectedRepo) {
    return (
      <>
        <RepoPageView repo={selectedRepo} />
        <FiltersDrawer />
        <SubmitRepoModal />
      </>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-4 pb-16">
      <div className="flex items-center justify-between border-b border-[#1f1f23] pb-2.5 text-xs text-[#71717a]">
        <span className="font-medium text-zinc-300">Browse by Area</span>
        <span className="font-mono tabular-nums">
          {loading ? "Loading…" : `${areas.length} areas`}
        </span>
      </div>

      {loading ? (
        <div className="divide-y divide-[#1f1f23]">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="py-4">
              <div className="h-4 w-44 animate-pulse rounded bg-[#111114]" />
              <div className="mt-2 h-3 w-2/3 animate-pulse rounded bg-[#111114]" />
            </div>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-[#1f1f23] border-b border-[#1f1f23]">
          {areas.map((area) => {
            const subMap = subareasByArea.get(area.slug.toLowerCase());
            const subList = subMap
              ? Array.from(subMap.entries())
                  .map(([slug, count]) => ({
                    slug,
                    label: formatSlugTitle(slug),
                    count,
                  }))
                  .sort((a, b) => b.count - a.count)
              : [];

            return (
              <section
                key={area.slug}
                className="py-4 transition-colors hover:bg-[#111114]/60 sm:px-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href={`/area/${encodeURIComponent(area.slug)}`}
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, subareas: [] }))
                    }
                    className="inline-flex items-center gap-2 text-[15px] font-semibold text-[#fafafa] hover:text-[#10b981]"
                  >
                    <span aria-hidden="true">{area.emoji}</span>
                    <span>{area.label}</span>
                  </Link>
                  <span className="font-mono text-xs text-[#71717a] tabular-nums">
                    {area.count.toLocaleString()} repos
                  </span>
                </div>

                {subList.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {subList.map((sub) => (
                      <Link
                        key={sub.slug}
                        href={`/area/${encodeURIComponent(area.slug)}`}
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            subareas: [sub.slug],
                          }))
                        }
                        className="rounded border border-[#1f1f23] bg-[#09090b] px-2 py-0.5 text-[11px] text-[#a1a1aa] transition-colors hover:border-zinc-700 hover:bg-[#111114] hover:text-zinc-100"
                      >
                        {sub.label}{" "}
                        <span className="font-mono text-[#71717a]">
                          {sub.count}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <FiltersDrawer />
      <SubmitRepoModal />
    </main>
  );
}
