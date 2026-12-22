"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useRepos } from "@/components/RepoProvider";
import { formatSlugTitle } from "@/lib/repos";

export default function AreasPage() {
  const { repos, globalAreas, loading, setFilter } = useRepos();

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

  return (
    <main className="mx-auto w-full max-w-[920px] flex-1 px-4 py-6">
      <div className="mb-4 flex items-center justify-between border-b border-[#e5e7eb] pb-3 dark:border-[#26292e]">
        <h1 className="text-xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
          Browse by Area
        </h1>
        <span className="font-mono text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
          {loading ? "Loading" : `${globalAreas.length} areas`}
        </span>
      </div>

      <div className="divide-y divide-[#e5e7eb] overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:divide-[#26292e] dark:border-[#26292e] dark:bg-[#17191b]">
        {globalAreas.map((area) => {
          const subMap = subareasByArea.get(area.value.toLowerCase());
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
            <section key={area.value} className="p-4">
              <div className="flex items-center justify-between gap-3">
                <Link
                  href={`/area/${encodeURIComponent(area.value)}`}
                  onClick={() => setFilter("area", "")}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#111827] hover:text-[#15803d] dark:text-[#f3f4f6] dark:hover:text-emerald-400"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#15803d] dark:bg-emerald-400"
                  />
                  <span>{area.label}</span>
                </Link>
                <span className="font-mono text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                  {area.count.toLocaleString()} repos
                </span>
              </div>

              {subList.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {subList.map((sub) => (
                    <Link
                      key={sub.slug}
                      href={`/area/${encodeURIComponent(area.value)}?sa=${encodeURIComponent(sub.slug)}`}
                      className="rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-2.5 py-0.5 text-[11px] text-[#6b7280] hover:text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
                    >
                      {sub.label}{" "}
                      <span className="font-mono tabular-nums">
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
    </main>
  );
}
