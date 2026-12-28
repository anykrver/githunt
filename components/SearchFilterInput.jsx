"use client";

import { CloseIcon, SearchIcon } from "@/components/Icons";

/**
 * Reusable search filter input with clear button for directory views.
 */
export default function SearchFilterInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
  clearLabel = "Clear filter",
  className = "",
}) {
  return (
    <div className={`relative min-w-[240px] max-w-md flex-1 ${className}`.trim()}>
      <SearchIcon
        size={15}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4b5563] dark:text-[#9ca3af]"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="h-9 w-full rounded-lg border border-[#e5e7eb] bg-[#ffffff] pr-9 pl-9 text-xs text-[#111827] placeholder:text-[#4b5563] transition-colors focus:border-[#15803d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af] dark:focus:border-emerald-500 dark:focus-visible:outline-emerald-400"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={clearLabel}
          className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#4b5563] transition-colors hover:bg-[#f4f5f6] hover:text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6] dark:focus-visible:outline-emerald-400"
        >
          <CloseIcon size={14} />
        </button>
      )}
    </div>
  );
}
