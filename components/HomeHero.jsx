"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { BrandLogo, getBrandTint } from "@/components/BrandLogos";
import { RAW_COLLECTIONS } from "@/lib/collections";
import {
  ArrowDownIcon,
  ChevronDownIcon,
  CloseIcon,
  SearchIcon,
} from "@/components/Icons";
import RotatingSearchPlaceholder from "@/components/RotatingSearchPlaceholder";
import { useRepos } from "@/components/RepoProvider";
import SearchSuggestionList from "@/components/SearchSuggestionList";
import { useClickOutside } from "@/hooks/useOverlay";
import { getSearchSuggestions } from "@/lib/catalogEngine";
import { getScrollBehavior } from "@/lib/prefersReducedMotion";
import { getAlternativePath, slugify } from "@/lib/repos";

// Curated tools that exist in Githunt's catalog and have verified brand SVGs.
const FEATURED_GUIDE_NAMES = [
  "Claude Code",
  "Jira",
  "Notion",
  "Slack",
  "Linear",
  "ChatGPT",
  "Spotify",
  "Figma",
  "Postman",
  "YouTube",
  "Discord",
  "Airtable",
  "Shopify",
  "Firebase",
  "Heroku",
  "Vercel",
];

const READY_MADE_STACKS = [
  { id: "freelancers", label: "Freelancers" },
  { id: "small-business", label: "Small businesses" },
  { id: "designers", label: "Designers" },
  { id: "households", label: "Households" },
  { id: "privacy-minded", label: "Privacy-minded" },
];

export default function HomeHero({
  initialTotalCount = 0,
  initialAlternativesCount = 0,
  initialTopAlternatives = [],
}) {
  const router = useRouter();
  const {
    repos,
    alternativesCatalog,
    searchQuery,
    setSearchQuery,
    totalRepos,
  } = useRepos();

  const [query, setQuery] = useState(searchQuery || "");
  const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  if (searchQuery !== prevSearchQuery) {
    setPrevSearchQuery(searchQuery);
    setQuery(searchQuery || "");
    setMenuOpen(false);
    setActiveIndex(-1);
  }

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const listboxId = useId();

  useClickOutside(menuOpen, containerRef, () => {
    setMenuOpen(false);
    setActiveIndex(-1);
  });

  const repoCount = repos.length || totalRepos || initialTotalCount || 0;
  const altSource =
    alternativesCatalog.length > 0
      ? alternativesCatalog
      : initialTopAlternatives;
  const altCount = alternativesCatalog.length || initialAlternativesCount || 0;

  const guideCapsules = useMemo(() => {
    if (!altSource || altSource.length === 0) return [];
    const byLower = new Map();
    for (const entry of altSource) {
      if (!entry?.name) continue;
      byLower.set(entry.name.toLowerCase(), entry);
    }

    const picked = [];
    for (const targetName of FEATURED_GUIDE_NAMES) {
      const match = byLower.get(targetName.toLowerCase());
      if (match) {
        picked.push({
          name: match.name,
          count: match.count || 0,
          tint: getBrandTint(match.name),
        });
      }
    }
    return picked;
  }, [altSource]);

  const midpoint = Math.ceil(guideCapsules.length / 2);
  const firstRowCapsules = guideCapsules.slice(0, midpoint);
  const secondRowCapsules = guideCapsules.slice(midpoint);

  const suggestions = useMemo(
    () =>
      getSearchSuggestions({
        query,
        repos,
        alternativesCatalog: altSource,
        altLimit: 3,
        repoLimit: 4,
        idPrefix: "home",
      }),
    [query, altSource, repos]
  );

  const showDropdown =
    menuOpen && query.trim().length > 0 && suggestions.flat.length > 0;
  const activeOption =
    showDropdown && activeIndex >= 0 ? suggestions.flat[activeIndex] : null;

  useEffect(() => {
    if (!activeOption) return;
    document
      .getElementById(activeOption.id)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeOption]);

  const scrollToFeed = () => {
    const feed = document.getElementById("catalog-feed");
    if (!feed) return;
    feed.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
    const heading = document.getElementById("catalog-feed-heading");
    if (heading) {
      heading.focus({ preventScroll: true });
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (activeOption) {
      setMenuOpen(false);
      setActiveIndex(-1);
      router.push(activeOption.href);
      return;
    }
    const trimmed = query.trim();
    setMenuOpen(false);
    setActiveIndex(-1);
    setSearchQuery(trimmed);
    scrollToFeed();
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      if (showDropdown || menuOpen) {
        event.preventDefault();
        setMenuOpen(false);
        setActiveIndex(-1);
      }
      return;
    }
    if (!showDropdown) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev < suggestions.flat.length - 1 ? prev + 1 : 0
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : suggestions.flat.length - 1
      );
    }
  };

  const liveAnnouncement = showDropdown
    ? `${suggestions.flat.length} suggestions available. Use up and down arrow keys to navigate.`
    : query.trim().length > 0 && menuOpen
      ? "Press Enter to search the repository directory."
      : "";

  const renderCapsule = (item) => {
    const hasTint = Boolean(item.tint);
    const label =
      item.count > 0
        ? `${item.name} — ${item.count} open-source ${item.count === 1 ? "alternative" : "alternatives"}`
        : `Open-source alternatives to ${item.name}`;

    return (
      <span key={item.name} data-cap="" className="inline-flex max-w-full">
        <Link
          href={getAlternativePath(item.name)}
          data-capsule={slugify(item.name)}
          data-tint={hasTint ? "color" : "neutral"}
          title={label}
          aria-label={label}
          style={hasTint ? { "--tint": item.tint } : undefined}
          className="surface-card surface-tint tint-capsule inline-flex h-9 max-w-full flex-none items-center gap-2 rounded-full pl-2.5 pr-3 text-[13px] font-medium whitespace-nowrap text-[#4C4C4C] transition-colors hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] max-sm:text-[12.5px] dark:text-[#d4d4d0] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
        >
          <span className="flex h-[18px] w-[18px] flex-none items-center justify-center">
            <BrandLogo name={item.name} size={17} />
          </span>
          <span className="min-w-0 truncate">{item.name}</span>
        </Link>
      </span>
    );
  };

  return (
    <section
      aria-labelledby="home-title"
      data-home-fold=""
      className="page-head hero-soft-gradient relative flex min-h-[calc(100svh-var(--site-bar-h))] flex-col border-b border-[#E0E0E0] dark:border-[#2d2d2a]"
    >
      <div className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col items-center justify-center px-4 pb-6 pt-8 text-center sm:px-6 sm:pb-10 sm:pt-14">
        {/* Live Catalog Pill (flat hairline pill) */}
        {repoCount > 0 && (
          <Link
            href="/alternatives"
            className="surface-card group inline-flex h-8 max-w-full items-center gap-2 rounded-full px-3.5 text-[13px] leading-none whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] max-sm:gap-1.5 max-sm:px-3 max-sm:text-[12px] dark:focus-visible:outline-[#34d399]"
          >
            <span
              aria-hidden="true"
              className="size-1.5 flex-none rounded-full bg-[#15803D] dark:bg-[#34d399]"
            />
            <span className="whitespace-nowrap font-medium text-[#141414] tabular-nums dark:text-[#f5f5f4]">
              {repoCount.toLocaleString()} repos
            </span>
            {altCount > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="text-[#a3a39e] dark:text-[#7C7C7C]"
                >
                  ·
                </span>
                <span className="min-w-0 truncate text-[#7C7C7C] tabular-nums dark:text-[#a3a39e]">
                  {altCount.toLocaleString()} tools mapped
                </span>
              </>
            )}
            <ChevronDownIcon
              size={13}
              className="flex-none -rotate-90 text-[#7C7C7C] transition-transform duration-150 group-hover:translate-x-0.5 max-sm:hidden dark:text-[#a3a39e]"
            />
          </Link>
        )}

        {/* Display Headline (48px, weight 550, leading 1, tracking -0.025em) */}
        <h1
          id="home-title"
          className="mt-6 max-w-[780px] text-balance text-[36px] font-[550] leading-none tracking-[-0.025em] text-[#141414] sm:text-[48px] dark:text-[#f5f5f4]"
        >
          <span className="text-[#15803D] dark:text-[#34d399]">
            Open Source Alternatives
          </span>{" "}
          to Paid Software
        </h1>

        <p className="mt-4 max-w-[600px] text-base leading-relaxed text-[#4C4C4C] dark:text-[#a3a39e]">
          Discover trending GitHub repositories and calm, self-hosted replacements for everyday software.
        </p>

        {/* Search Combobox + Alternative Guide Capsules */}
        <div className="mt-8 w-full max-sm:mt-6">
          <div aria-live="polite" className="sr-only">
            {liveAnnouncement}
          </div>

          <div
            ref={containerRef}
            className="relative z-20 mx-auto w-full max-w-[680px]"
          >
            <form onSubmit={handleSubmit} role="search" className="relative">
              <label htmlFor="home-search-q" className="sr-only">
                Search open source alternatives
              </label>
              <div className="group/search relative flex h-11 items-center rounded-md border border-[#E0E0E0] bg-[#ffffff] transition-colors duration-150 hover:border-[#CCCCCC] focus-within:border-[#15803D] focus-within:outline-2 focus-within:outline-offset-0 focus-within:outline-[#15803D]/25 dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:hover:border-[#3f3f3b] dark:focus-within:border-[#34d399] dark:focus-within:outline-[#34d399]/25">
                <span className="pointer-events-none absolute left-3.5 top-1/2 flex size-4 -translate-y-1/2 items-center justify-center">
                  <SearchIcon
                    size={16}
                    className="text-[#7C7C7C] transition-colors group-focus-within/search:text-[#15803D] dark:text-[#a3a39e] dark:group-focus-within/search:text-[#34d399]"
                  />
                </span>
                <input
                  ref={inputRef}
                  id="home-search-q"
                  role="combobox"
                  aria-expanded={showDropdown}
                  aria-controls={showDropdown ? listboxId : undefined}
                  aria-autocomplete="list"
                  aria-activedescendant={
                    activeOption ? activeOption.id : undefined
                  }
                  aria-keyshortcuts="/"
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={120}
                  placeholder=""
                  type="search"
                  name="q"
                  value={query}
                  onFocus={() => {
                    if (query.trim()) setMenuOpen(true);
                  }}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setQuery(nextVal);
                    setMenuOpen(Boolean(nextVal.trim()));
                    setActiveIndex(-1);
                  }}
                  onKeyDown={handleKeyDown}
                  className="h-full min-w-0 flex-1 appearance-none bg-transparent pl-10 pr-10 text-[15px] font-normal text-[#141414] outline-none [&::-webkit-search-cancel-button]:hidden dark:text-[#f5f5f4]"
                />
                <RotatingSearchPlaceholder
                  visible={!query}
                  className="absolute inset-y-0 left-10 right-12 text-[14.5px] max-sm:right-4"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setMenuOpen(false);
                      setActiveIndex(-1);
                      inputRef.current?.focus();
                    }}
                    aria-label="Clear search query"
                    className="mr-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#7C7C7C] transition-colors hover:bg-[#F3F4FA] hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#a3a39e] dark:hover:bg-[#222220] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
                  >
                    <CloseIcon size={15} />
                  </button>
                ) : (
                  <kbd
                    aria-hidden="true"
                    className="mr-2.5 rounded border border-[#E0E0E0] bg-[#F3F4FA] px-1.5 py-0.5 text-[11px] font-medium text-[#7C7C7C] max-sm:hidden dark:border-[#2d2d2a] dark:bg-[#121211] dark:text-[#a3a39e]"
                  >
                    /
                  </kbd>
                )}
              </div>
              <button type="submit" className="sr-only">
                Search
              </button>
            </form>

            {/* Instant Search Autocomplete Listbox */}
            {showDropdown && (
              <div className="absolute left-0 right-0 top-[calc(100%+6px)] overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#ffffff] text-left dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
                <SearchSuggestionList
                  listboxId={listboxId}
                  ariaLabel="Search suggestions"
                  suggestions={suggestions}
                  activeIndex={activeIndex}
                  onHoverIndex={setActiveIndex}
                  onSelectOption={(item) => {
                    setMenuOpen(false);
                    router.push(item.href);
                  }}
                  altHeading="Alternatives to"
                  wrapAltIcon
                  className="max-h-[min(290px,calc(100svh-420px))] py-1.5"
                />

                <div className="flex items-center justify-between border-t border-[#E0E0E0] bg-[#FFFFFF] px-3.5 py-2 text-xs text-[#7C7C7C] dark:border-[#2d2d2a] dark:bg-[#121211] dark:text-[#a3a39e]">
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = query.trim();
                      setMenuOpen(false);
                      setSearchQuery(trimmed);
                      scrollToFeed();
                    }}
                    className="rounded font-medium text-[#15803D] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#34d399] dark:focus-visible:outline-[#34d399]"
                  >
                    Filter directory for &ldquo;{query.trim()}&rdquo; →
                  </button>
                  <span className="hidden text-[11px] sm:inline">
                    ↑↓ · Enter · Esc
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Alternative Guide Capsules with real brand marks */}
          {guideCapsules.length > 0 && (
            <nav
              aria-label="Popular alternative guides"
              className="mt-9 text-center max-sm:mt-7"
            >
              <div data-fold-capsules="" className="mx-auto max-w-[980px]">
                <span className="mb-3 block text-xs font-medium text-[#7C7C7C] dark:text-[#a3a39e]">
                  Alternative guides
                </span>
                <div className="home-caps-track -mx-4 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] sm:mx-0 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
                  <div className="mx-auto flex w-max flex-col items-start gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
                    <div data-caps-row="" className="flex gap-2 sm:contents">
                      {firstRowCapsules.map(renderCapsule)}
                    </div>
                    {secondRowCapsules.length > 0 && (
                      <div data-caps-row="" className="flex gap-2 sm:contents">
                        {secondRowCapsules.map(renderCapsule)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </nav>
          )}

          {/* Ready-made Stack Collections */}
          <nav
            aria-label="Ready-made stacks"
            className="mx-auto mt-5 flex max-w-[760px] flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[12.5px] text-[#4C4C4C] max-sm:mt-4 max-sm:px-2 max-sm:text-[12px] dark:text-[#a3a39e]"
          >
            <span className="whitespace-nowrap">Ready-made stacks:</span>
            {READY_MADE_STACKS.map((stack) => (
              <Link
                key={stack.id}
                href={`/collections?col=${encodeURIComponent(stack.id)}`}
                className="inline-flex min-h-6 items-center whitespace-nowrap rounded-sm px-0.5 font-medium text-[#4C4C4C] underline decoration-[#CCCCCC] underline-offset-4 transition-colors hover:text-[#15803D] hover:decoration-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#d4d4d0] dark:decoration-[#3f3f3b] dark:hover:text-[#34d399] dark:hover:decoration-[#34d399] dark:focus-visible:outline-[#34d399]"
              >
                {stack.label}
              </Link>
            ))}
            <Link
              href="/collections"
              className="inline-flex min-h-6 items-center whitespace-nowrap rounded-sm px-0.5 font-medium text-[#15803D] underline decoration-[#15803D]/40 underline-offset-4 transition-colors hover:decoration-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#34d399] dark:decoration-[#34d399]/40 dark:hover:decoration-[#34d399] dark:focus-visible:outline-[#34d399]"
            >
              All {RAW_COLLECTIONS.length}
            </Link>
          </nav>
        </div>
      </div>

      {/* Scroll-Down Cue */}
      <div className="flex h-12 shrink-0 items-center justify-center">
        <button
          type="button"
          onClick={scrollToFeed}
          aria-label="Scroll down to repository directory"
          className="flex size-9 items-center justify-center rounded-full border border-transparent text-[#7C7C7C] transition-colors duration-150 hover:border-[#E0E0E0] hover:bg-[#ffffff] hover:text-[#141414] focus-visible:border-[#15803D] focus-visible:text-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#a3a39e] dark:hover:border-[#2d2d2a] dark:hover:bg-[#1a1a19] dark:hover:text-[#f5f5f4] dark:focus-visible:border-[#34d399] dark:focus-visible:text-[#34d399] dark:focus-visible:outline-[#34d399]"
        >
          <ArrowDownIcon size={18} />
        </button>
      </div>
    </section>
  );
}
