"use client";

import { useRepos } from "@/components/RepoProvider";
import { formatSlugTitle } from "@/lib/repos";

export default function FiltersPanel() {
  const {
    filtersOpen,
    filters,
    effectiveArea,
    setFilter,
    clearFilters,
    activeFilterCount,
    facetOptions,
  } = useRepos();

  if (!filtersOpen) return null;

  const selectClass =
    "mt-1 h-9 w-full rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-2.5 text-xs text-[#111827] focus:outline-none dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6]";

  return (
    <section
      aria-label="Repository filters"
      className="mb-4 rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]"
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
          Filter repositories
        </span>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={() => clearFilters({ preserveArea: true })}
            className="text-xs font-medium text-[#15803d] hover:underline dark:text-emerald-400"
          >
            Clear all ({activeFilterCount})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {effectiveArea && facetOptions.subareas.length > 0 && (
          <div className="sm:col-span-2">
            <label
              htmlFor="filter-subarea"
              className="block text-[11px] font-medium text-[#6b7280] dark:text-[#9ca3af]"
            >
              Subarea
            </label>
            <select
              id="filter-subarea"
              value={filters.subarea}
              onChange={(e) => setFilter("subarea", e.target.value)}
              className={selectClass}
            >
              <option value="">All subareas</option>
              {facetOptions.subareas.map((item) => (
                <option key={item.value} value={item.value}>
                  {formatSlugTitle(item.value)} ({item.count})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label
            htmlFor="filter-form"
            className="block text-[11px] font-medium text-[#6b7280] dark:text-[#9ca3af]"
          >
            Form
          </label>
          <select
            id="filter-form"
            value={filters.form}
            onChange={(e) => setFilter("form", e.target.value)}
            className={selectClass}
          >
            <option value="">All forms</option>
            {facetOptions.forms.map((item) => (
              <option key={item.value} value={item.value}>
                {formatSlugTitle(item.value)} ({item.count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-platform"
            className="block text-[11px] font-medium text-[#6b7280] dark:text-[#9ca3af]"
          >
            Platform
          </label>
          <select
            id="filter-platform"
            value={filters.platform}
            onChange={(e) => setFilter("platform", e.target.value)}
            className={selectClass}
          >
            <option value="">All platforms</option>
            {facetOptions.platforms.map((item) => (
              <option key={item.value} value={item.value}>
                {formatSlugTitle(item.value)} ({item.count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-works-with"
            className="block text-[11px] font-medium text-[#6b7280] dark:text-[#9ca3af]"
          >
            Works with
          </label>
          <select
            id="filter-works-with"
            value={filters.worksWith}
            onChange={(e) => setFilter("worksWith", e.target.value)}
            className={selectClass}
          >
            <option value="">Any integration</option>
            {facetOptions.worksWith.slice(0, 35).map((item) => (
              <option key={item.value} value={item.value}>
                {formatSlugTitle(item.value)} ({item.count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-theme"
            className="block text-[11px] font-medium text-[#6b7280] dark:text-[#9ca3af]"
          >
            Theme
          </label>
          <select
            id="filter-theme"
            value={filters.theme}
            onChange={(e) => setFilter("theme", e.target.value)}
            className={selectClass}
          >
            <option value="">All themes & topics</option>
            {facetOptions.themes.map((item) => (
              <option key={item.value} value={item.value}>
                {item.value} ({item.count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-license"
            className="block text-[11px] font-medium text-[#6b7280] dark:text-[#9ca3af]"
          >
            License
          </label>
          <select
            id="filter-license"
            value={filters.license}
            onChange={(e) => setFilter("license", e.target.value)}
            className={selectClass}
          >
            <option value="">All licenses</option>
            {facetOptions.licenses.map((item) => (
              <option key={item.value} value={item.value}>
                {item.value} ({item.count})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-setup"
            className="block text-[11px] font-medium text-[#6b7280] dark:text-[#9ca3af]"
          >
            Setup
          </label>
          <select
            id="filter-setup"
            value={filters.setup}
            onChange={(e) => setFilter("setup", e.target.value)}
            className={selectClass}
          >
            <option value="">Any setup</option>
            {facetOptions.setups.map((item) => (
              <option key={item.value} value={item.value}>
                {item.value} ({item.count})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="filter-language"
            className="block text-[11px] font-medium text-[#6b7280] dark:text-[#9ca3af]"
          >
            Language
          </label>
          <select
            id="filter-language"
            value={filters.language}
            onChange={(e) => setFilter("language", e.target.value)}
            className={selectClass}
          >
            <option value="">All languages</option>
            {facetOptions.languages.map((item) => (
              <option key={item.value} value={item.value}>
                {item.value} ({item.count})
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
}
