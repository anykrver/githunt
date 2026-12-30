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
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4C4C4C] dark:text-[#a3a39e]"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="h-9 w-full rounded-lg border border-[#E0E0E0] bg-[#ffffff] pr-9 pl-9 text-xs text-[#141414] placeholder:text-[#4C4C4C] transition-colors focus:border-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:text-[#f5f5f4] dark:placeholder:text-[#a3a39e] dark:focus:border-[#34d399] dark:focus-visible:outline-[#34d399]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label={clearLabel}
          className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#4C4C4C] transition-colors hover:bg-[#F3F4FA] hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#a3a39e] dark:hover:bg-[#2d2d2a] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
        >
          <CloseIcon size={14} />
        </button>
      )}
    </div>
  );
}
