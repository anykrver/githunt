"use client";

import { useEffect } from "react";
import { useRepos } from "@/components/RepoProvider";
import { formatSlugTitle } from "@/lib/repos";

function FilterGroup({
  title,
  items,
  selected,
  onToggle,
  formatLabel = (v) => formatSlugTitle(v),
  limit = 24,
}) {
  if (!items || items.length === 0) return null;

  return (
    <section className="border-b border-[#1f1f23] py-4 last:border-b-0">
      <div className="mb-2.5 flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#71717a]">
          {title}
        </h3>
        {selected.length > 0 && (
          <span className="font-mono text-[11px] text-[#10b981]">
            {selected.length} selected
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {items.slice(0, limit).map((item) => {
          const checked = selected.includes(item.value);
          return (
            <label
              key={item.value}
              className={`flex cursor-pointer items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-xs transition-colors ${
                checked
                  ? "border-[#10b981]/50 bg-[#10b981]/10 text-zinc-100"
                  : "border-[#1f1f23] bg-[#111114] text-[#a1a1aa] hover:border-zinc-700 hover:text-zinc-200"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(item.value)}
                  className="h-3.5 w-3.5 accent-[#10b981]"
                />
                <span className="truncate">
                  {item.label || formatLabel(item.value)}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[10px] text-[#71717a] tabular-nums">
                {item.count}
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
}

export default function FiltersDrawer() {
  const {
    filtersOpen,
    setFiltersOpen,
    filters,
    toggleFilter,
    clearFilters,
    activeFilterCount,
    facetOptions,
    alternativeFilter,
    setAlternativeFilter,
  } = useRepos();

  useEffect(() => {
    if (!filtersOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setFiltersOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [filtersOpen, setFiltersOpen]);

  if (!filtersOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="filters-drawer-title"
      onClick={() => setFiltersOpen(false)}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[460px] flex-col border-l border-[#1f1f23] bg-[#09090b] text-zinc-100"
      >
        <div className="flex items-center justify-between border-b border-[#1f1f23] px-5 py-4">
          <div>
            <h2
              id="filters-drawer-title"
              className="text-sm font-semibold text-[#fafafa]"
            >
              Filters
            </h2>
            <p className="text-xs text-[#71717a]">
              Narrow down repositories across facets
            </p>
          </div>
          <div className="flex items-center gap-2">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded border border-[#1f1f23] bg-[#111114] px-2.5 py-1 text-xs text-[#a1a1aa] hover:text-white"
              >
                Clear ({activeFilterCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              aria-label="Close filters"
              className="flex h-8 w-8 items-center justify-center rounded border border-[#1f1f23] bg-[#111114] text-xs text-[#a1a1aa] hover:text-white"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-2">
          {alternativeFilter && (
            <div className="mt-3 flex items-center justify-between rounded border border-[#10b981]/50 bg-[#10b981]/10 px-3 py-2 text-xs text-[#10b981]">
              <span>Alternative to: {alternativeFilter}</span>
              <button
                type="button"
                onClick={() => setAlternativeFilter(null)}
                className="font-mono text-[11px] underline"
              >
                Clear
              </button>
            </div>
          )}

          <FilterGroup
            title="Area"
            items={facetOptions.areas}
            selected={filters.areas}
            onToggle={(v) => toggleFilter("areas", v)}
            limit={20}
          />
          <FilterGroup
            title="Subarea"
            items={facetOptions.subareas}
            selected={filters.subareas}
            onToggle={(v) => toggleFilter("subareas", v)}
            limit={24}
          />
          <FilterGroup
            title="Form"
            items={facetOptions.forms}
            selected={filters.forms}
            onToggle={(v) => toggleFilter("forms", v)}
            limit={16}
          />
          <FilterGroup
            title="Platform"
            items={facetOptions.platforms}
            selected={filters.platforms}
            onToggle={(v) => toggleFilter("platforms", v)}
            limit={12}
          />
          <FilterGroup
            title="Works with"
            items={facetOptions.worksWith}
            selected={filters.worksWith}
            onToggle={(v) => toggleFilter("worksWith", v)}
            limit={20}
          />
          <FilterGroup
            title="License"
            items={facetOptions.licenses}
            selected={filters.licenses}
            onToggle={(v) => toggleFilter("licenses", v)}
            formatLabel={(v) => v}
            limit={6}
          />
        </div>

        <div className="border-t border-[#1f1f23] px-5 py-3">
          <button
            type="button"
            onClick={() => setFiltersOpen(false)}
            className="w-full rounded-md border border-[#10b981]/60 bg-[#10b981]/15 py-2 text-xs font-semibold text-[#10b981] transition-colors hover:bg-[#10b981]/25"
          >
            Apply Filters
          </button>
        </div>
      </aside>
    </div>
  );
}
