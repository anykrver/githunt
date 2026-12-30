"use client";

import Button from "@/components/Button";
import { useRepos } from "@/components/RepoProvider";
import { formatSlugTitle } from "@/lib/repos";

const SELECT_CLASS =
  "mt-1 h-9 w-full rounded-lg border border-[#E0E0E0] bg-[#F3F4FA] px-2.5 text-xs text-[#141414] transition-colors focus:border-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:border-[#2d2d2a] dark:bg-[#121211] dark:text-[#f5f5f4] dark:focus:border-[#34d399] dark:focus-visible:outline-[#34d399]";

function FilterSelect({
  id,
  label,
  emptyLabel,
  value,
  options,
  onChange,
  formatLabel = (v) => v,
  className = "",
}) {
  return (
    <div className={className || undefined}>
      <label
        htmlFor={id}
        className="block text-[11px] font-medium text-[#7C7C7C] dark:text-[#a3a39e]"
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={SELECT_CLASS}
      >
        <option value="">{emptyLabel}</option>
        {options.map((item) => (
          <option key={item.value} value={item.value}>
            {formatLabel(item.value)} ({item.count})
          </option>
        ))}
      </select>
    </div>
  );
}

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

  const filterConfigs = [
    ...(effectiveArea && facetOptions.subareas.length > 0
      ? [
          {
            id: "filter-subarea",
            key: "subarea",
            label: "Subarea",
            emptyLabel: "All subareas",
            options: facetOptions.subareas,
            formatLabel: formatSlugTitle,
            className: "sm:col-span-2",
          },
        ]
      : []),
    {
      id: "filter-form",
      key: "form",
      label: "Form",
      emptyLabel: "All forms",
      options: facetOptions.forms,
      formatLabel: formatSlugTitle,
    },
    {
      id: "filter-platform",
      key: "platform",
      label: "Platform",
      emptyLabel: "All platforms",
      options: facetOptions.platforms,
      formatLabel: formatSlugTitle,
    },
    {
      id: "filter-works-with",
      key: "worksWith",
      label: "Works with",
      emptyLabel: "Any integration",
      options: facetOptions.worksWith.slice(0, 35),
      formatLabel: formatSlugTitle,
    },
    {
      id: "filter-theme",
      key: "theme",
      label: "Theme",
      emptyLabel: "All themes & topics",
      options: facetOptions.themes,
    },
    {
      id: "filter-license",
      key: "license",
      label: "License",
      emptyLabel: "All licenses",
      options: facetOptions.licenses,
    },
    {
      id: "filter-setup",
      key: "setup",
      label: "Setup",
      emptyLabel: "Any setup",
      options: facetOptions.setups,
    },
    {
      id: "filter-language",
      key: "language",
      label: "Language",
      emptyLabel: "All languages",
      options: facetOptions.languages,
      className: "sm:col-span-2",
    },
  ];

  return (
    <section
      id="repository-filters-panel"
      aria-label="Repository filters"
      className="mb-4 rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-4 dark:border-[#2d2d2a] dark:bg-[#1a1a19]"
    >
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold text-[#141414] dark:text-[#f5f5f4]">
          Filter repositories
        </span>
        {activeFilterCount > 0 && (
          <Button
            variant="ghost"
            active
            onClick={() => clearFilters({ preserveArea: true })}
          >
            Clear all ({activeFilterCount})
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {filterConfigs.map((cfg) => (
          <FilterSelect
            key={cfg.key}
            id={cfg.id}
            label={cfg.label}
            emptyLabel={cfg.emptyLabel}
            value={filters[cfg.key]}
            options={cfg.options}
            formatLabel={cfg.formatLabel}
            onChange={(value) => setFilter(cfg.key, value)}
            className={cfg.className}
          />
        ))}
      </div>
    </section>
  );
}
