"use client";

import { BrandLogo, hasBrandLogo } from "@/components/BrandLogos";
import { ArrowRightIcon, StarIcon, SwapIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { formatCompactNumber } from "@/lib/repos";

/**
 * Grouped instant-search suggestion listbox shared by HomeHero and SearchModal.
 * Uses clickable <li role="option"> rows so no interactive links are nested
 * inside ARIA option elements.
 */
export default function SearchSuggestionList({
  listboxId,
  ariaLabel = "Search suggestions",
  suggestions,
  activeIndex,
  onHoverIndex,
  onSelectOption,
  altHeading,
  wrapAltIcon = false,
  emptyMessage = null,
  className = "",
}) {
  return (
    <ul
      id={listboxId}
      role="listbox"
      aria-label={ariaLabel}
      className={`overflow-y-auto ${className}`.trim()}
    >
      {suggestions.alternatives.length > 0 && (
        <li role="presentation" className="px-3.5 pb-1 pt-1">
          <span className="text-[11px] font-medium text-[#7C7C7C] dark:text-[#a3a39e]">
            {altHeading}
          </span>
        </li>
      )}

      {suggestions.alternatives.map((item) => {
        const idx = suggestions.flat.indexOf(item);
        const isSelected = idx === activeIndex;
        const iconEl = hasBrandLogo(item.label) ? (
          <BrandLogo name={item.label} size={wrapAltIcon ? 14 : 15} />
        ) : (
          <SwapIcon
            size={wrapAltIcon ? 13 : 14}
            className={
              wrapAltIcon
                ? undefined
                : "shrink-0 text-[#15803D] dark:text-[#34d399]"
            }
          />
        );

        return (
          <li
            key={item.id}
            id={item.id}
            role="option"
            aria-selected={isSelected}
            onMouseEnter={() => onHoverIndex(idx)}
            onClick={() => onSelectOption(item)}
            className={`flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-sm transition-colors ${
              isSelected
                ? "bg-[#eef7f1] text-[#15803D] dark:bg-[#18281f] dark:text-[#34d399]"
                : "text-[#141414] hover:bg-[#F3F4FA] dark:text-[#f5f5f4] dark:hover:bg-[#222220]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {wrapAltIcon ? (
                <span className="flex h-6 w-6 flex-none items-center justify-center rounded-md border border-[#E0E0E0] bg-[#F3F4FA] text-[#15803D] dark:border-[#2d2d2a] dark:bg-[#121211] dark:text-[#34d399]">
                  {iconEl}
                </span>
              ) : (
                iconEl
              )}
              <span className="truncate font-medium">{item.label}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-[#4C4C4C] tabular-nums dark:text-[#a3a39e]">
              <span>{item.meta}</span>
              <ArrowRightIcon size={12} />
            </span>
          </li>
        );
      })}

      {suggestions.repos.length > 0 && (
        <li
          role="presentation"
          className={`px-3.5 pb-1 ${
            suggestions.alternatives.length > 0
              ? "mt-1.5 border-t border-[#E0E0E0] pt-2.5 dark:border-[#2d2d2a]"
              : "pt-1"
          }`}
        >
          <span className="text-[11px] font-medium text-[#7C7C7C] dark:text-[#a3a39e]">
            Repositories
          </span>
        </li>
      )}

      {suggestions.repos.map((item) => {
        const idx = suggestions.flat.indexOf(item);
        const isSelected = idx === activeIndex;
        return (
          <li
            key={item.id}
            id={item.id}
            role="option"
            aria-selected={isSelected}
            onMouseEnter={() => onHoverIndex(idx)}
            onClick={() => onSelectOption(item)}
            className={`flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-sm transition-colors ${
              isSelected
                ? "bg-[#eef7f1] dark:bg-[#18281f]"
                : "hover:bg-[#F3F4FA] dark:hover:bg-[#222220]"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <OwnerAvatar
                owner={item.owner}
                ownerId={item.ownerId}
                size={24}
                decorative
                className="h-6 w-6 rounded-md"
              />
              <span className="min-w-0">
                <span className="block truncate font-medium text-[#141414] dark:text-[#f5f5f4]">
                  {item.label}{" "}
                  <span className="font-normal text-[#4C4C4C] dark:text-[#a3a39e]">
                    by {item.owner}
                  </span>
                </span>
                {item.line && (
                  <span className="block truncate text-xs text-[#4C4C4C] dark:text-[#a3a39e]">
                    {item.line}
                  </span>
                )}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1 font-mono text-[11px] text-[#4C4C4C] tabular-nums dark:text-[#a3a39e]">
              <StarIcon size={12} filled className="text-[#ca8a04]" />
              {formatCompactNumber(item.stars)}
            </span>
          </li>
        );
      })}

      {emptyMessage && suggestions.flat.length === 0 && (
        <li
          role="presentation"
          className="px-4 py-8 text-center text-xs text-[#4C4C4C] dark:text-[#a3a39e]"
        >
          {emptyMessage}
        </li>
      )}
    </ul>
  );
}
