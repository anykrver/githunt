"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { BrandLogo, getBrandTint, hasBrandLogo } from "@/components/BrandLogos";
import { RAW_COLLECTIONS } from "@/lib/collections";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  CloseIcon,
  SearchIcon,
  StarIcon,
  SwapIcon,
} from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import RotatingSearchPlaceholder from "@/components/RotatingSearchPlaceholder";
import { useRepos } from "@/components/RepoProvider";
import {
  formatCompactNumber,
  getAlternativePath,
  getRepoPath,
  splitRepoName,
} from "@/lib/repos";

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
  const { repos, alternativesCatalog, setSearchQuery, totalRepos } = useRepos();

  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const listboxId = useId();

  useEffect(() => {
    const onPointerDown = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
        setActiveIndex(-1);
      }
    };
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, []);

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

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return { alternatives: [], repos: [], flat: [] };

    const matchingAlts = altSource
      .filter((item) => item?.name?.toLowerCase().includes(trimmed))
      .slice(0, 3)
      .map((item) => ({
        kind: "alternative",
        id: `alt-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        label: item.name,
        meta: `${item.count || 0} ${item.count === 1 ? "alternative" : "alternatives"}`,
        href: getAlternativePath(item.name),
      }));

    const matchingRepos = repos
      .filter(
        (r) =>
          r.repo.toLowerCase().includes(trimmed) ||
          (r.line || "").toLowerCase().includes(trimmed) ||
          (r.alternativeTo || []).some((a) =>
            a.toLowerCase().includes(trimmed)
          ) ||
          (r.language || "").toLowerCase().includes(trimmed)
      )
      .slice(0, 4)
      .map((r) => {
        const { owner, name } = splitRepoName(r.repo);
        return {
          kind: "repo",
          id: `repo-${r.repo.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
          label: name,
          owner,
          ownerId: r.ownerId,
          fullRepo: r.repo,
          line: r.line || r.description || "",
          stars: r.stars || 0,
          href: getRepoPath(r.repo),
        };
      });

    return {
      alternatives: matchingAlts,
      repos: matchingRepos,
      flat: [...matchingAlts, ...matchingRepos],
    };
  }, [query, altSource, repos]);

  const showDropdown =
    menuOpen && query.trim().length > 0 && suggestions.flat.length > 0;
  const activeOption =
    showDropdown && activeIndex >= 0 ? suggestions.flat[activeIndex] : null;

  const scrollToFeed = () => {
    const feed = document.getElementById("catalog-feed");
    if (!feed) return;
    feed.scrollIntoView({ behavior: "smooth", block: "start" });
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
      setMenuOpen(false);
      setActiveIndex(-1);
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
          data-capsule={item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}
          data-tint={hasTint ? "color" : "neutral"}
          title={label}
          aria-label={label}
          style={hasTint ? { "--tint": item.tint } : undefined}
          className="surface-card surface-tint tint-capsule inline-flex h-[38px] max-w-full flex-none items-center gap-2 rounded-[10px] pl-2.5 pr-3 text-[13.5px] font-medium whitespace-nowrap text-[#374151] transition-colors hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 max-sm:h-9 max-sm:text-[13px] dark:text-[#d1d5db] dark:hover:text-[#f3f4f6]"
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
      className="page-head hero-soft-gradient relative border-b border-[#e5e7eb] dark:border-[#26292e]"
    >
      <div className="mx-auto flex min-h-[min(calc(100svh-var(--site-bar-h)-128px),600px)] max-w-[1160px] flex-col items-center justify-center px-4 pb-4 pt-8 text-center sm:min-h-[min(calc(100svh-var(--site-bar-h)-112px),720px)] sm:px-6 sm:pb-6 sm:pt-12">
        {/* Live Catalog Pill (quiet hairline, no glow halo) */}
        {repoCount > 0 && (
          <Link
            href="/alternatives"
            className="surface-card group inline-flex h-8 max-w-full items-center gap-2 rounded-full px-3.5 text-[13px] leading-none whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 max-sm:gap-1.5 max-sm:px-3 max-sm:text-[12px]"
          >
            <span
              aria-hidden="true"
              className="size-1.5 flex-none rounded-full bg-[#15803d] dark:bg-emerald-400"
            />
            <span className="whitespace-nowrap font-medium text-[#111827] tabular-nums dark:text-[#f3f4f6]">
              {repoCount.toLocaleString()} repos
            </span>
            {altCount > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="text-[#9ca3af] dark:text-[#6b7280]"
                >
                  ·
                </span>
                <span className="min-w-0 truncate text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                  {altCount.toLocaleString()} tools mapped
                </span>
              </>
            )}
            <ChevronDownIcon
              size={13}
              className="flex-none -rotate-90 text-[#6b7280] transition-transform duration-150 group-hover:translate-x-0.5 max-sm:hidden dark:text-[#9ca3af]"
            />
          </Link>
        )}

        {/* Display Headline */}
        <h1
          id="home-title"
          className="mt-5 max-w-[880px] text-balance text-[38px] font-semibold leading-[1.04] tracking-[-0.035em] text-[#111827] min-[420px]:text-[42px] md:text-[54px] lg:text-[64px] max-sm:max-w-[360px] dark:text-[#f3f4f6]"
        >
          <span className="text-[#15803d] dark:text-emerald-400">
            Open Source Alternatives
          </span>{" "}
          to Paid Software
        </h1>

        {/* Search Combobox + Alternative Guide Capsules */}
        <div className="mt-7 w-full max-sm:mt-6">
          <div aria-live="polite" className="sr-only">
            {liveAnnouncement}
          </div>

          <div
            ref={containerRef}
            className="relative z-20 mx-auto w-full max-w-[720px]"
          >
            <form onSubmit={handleSubmit} role="search" className="relative">
              <label htmlFor="home-search-q" className="sr-only">
                Search open source alternatives
              </label>
              <div className="group/search relative flex h-[60px] items-center rounded-xl border border-[#d1d5db] bg-[#ffffff] transition-colors duration-150 hover:border-[#9ca3af] focus-within:border-[#15803d] focus-within:ring-2 focus-within:ring-[#15803d]/20 max-sm:h-14 dark:border-[#374151] dark:bg-[#17191b] dark:hover:border-[#4b5563] dark:focus-within:border-emerald-500 dark:focus-within:ring-emerald-500/20">
                <span className="pointer-events-none absolute left-4 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center max-sm:left-3.5">
                  <SearchIcon
                    size={18}
                    className="text-[#6b7280] transition-colors group-focus-within/search:text-[#15803d] dark:text-[#9ca3af] dark:group-focus-within/search:text-emerald-400"
                  />
                </span>
                <input
                  ref={inputRef}
                  id="home-search-q"
                  role="combobox"
                  aria-expanded={showDropdown}
                  aria-controls={listboxId}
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
                  className="h-full min-w-0 flex-1 appearance-none bg-transparent pl-12 pr-12 text-[17px] font-medium text-[#111827] outline-none max-sm:pl-11 max-sm:pr-11 max-sm:text-[16px] [&::-webkit-search-cancel-button]:hidden dark:text-[#f3f4f6]"
                />
                <RotatingSearchPlaceholder
                  visible={!query}
                  className="absolute inset-y-0 left-12 right-14 text-[16px] max-sm:left-11 max-sm:right-4 max-sm:text-[14.5px]"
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
                    className="mr-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6b7280] transition-colors hover:bg-[#f4f5f6] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6]"
                  >
                    <CloseIcon size={16} />
                  </button>
                ) : (
                  <kbd
                    aria-hidden="true"
                    className="mr-3.5 rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-2 py-0.5 font-mono text-[12px] font-medium text-[#6b7280] max-sm:hidden dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]"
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
              <div className="absolute left-0 right-0 top-[calc(100%+8px)] overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#ffffff] text-left shadow-lg dark:border-[#26292e] dark:bg-[#17191b]">
                <ul
                  id={listboxId}
                  role="listbox"
                  aria-label="Search suggestions"
                  className="max-h-[min(290px,calc(100svh-420px))] overflow-y-auto py-1.5"
                >
                  {suggestions.alternatives.length > 0 && (
                    <li role="presentation" className="px-3.5 pb-1 pt-1">
                      <span className="text-[11px] font-medium text-[#6b7280] dark:text-[#9ca3af]">
                        Alternatives to
                      </span>
                    </li>
                  )}
                  {suggestions.alternatives.map((item) => {
                    const idx = suggestions.flat.indexOf(item);
                    const isSelected = idx === activeIndex;
                    return (
                      <li
                        key={item.id}
                        id={item.id}
                        role="option"
                        aria-selected={isSelected}
                      >
                        <Link
                          href={item.href}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => setMenuOpen(false)}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2 text-sm transition-colors ${
                            isSelected
                              ? "bg-[#eef7f1] text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400"
                              : "text-[#111827] hover:bg-[#f4f5f6] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-6 w-6 flex-none items-center justify-center rounded-md border border-[#e5e7eb] bg-[#f4f5f6] text-[#15803d] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-emerald-400">
                              {hasBrandLogo(item.label) ? (
                                <BrandLogo name={item.label} size={14} />
                              ) : (
                                <SwapIcon size={13} />
                              )}
                            </span>
                            <span className="truncate font-medium">
                              {item.label}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                            <span>{item.meta}</span>
                            <ArrowRightIcon size={12} />
                          </span>
                        </Link>
                      </li>
                    );
                  })}

                  {suggestions.repos.length > 0 && (
                    <li
                      role="presentation"
                      className={`px-3.5 pb-1 ${
                        suggestions.alternatives.length > 0
                          ? "mt-1.5 border-t border-[#e5e7eb] pt-2.5 dark:border-[#26292e]"
                          : "pt-1"
                      }`}
                    >
                      <span className="text-[11px] font-medium text-[#6b7280] dark:text-[#9ca3af]">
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
                      >
                        <Link
                          href={item.href}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => setMenuOpen(false)}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2 text-sm transition-colors ${
                            isSelected
                              ? "bg-[#eef7f1] dark:bg-[#18281f]"
                              : "hover:bg-[#f4f5f6] dark:hover:bg-[#1f2226]"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <OwnerAvatar
                              owner={item.owner}
                              ownerId={item.ownerId}
                              size={24}
                              className="h-6 w-6 rounded-md"
                            />
                            <span className="min-w-0">
                              <span className="block truncate font-medium text-[#111827] dark:text-[#f3f4f6]">
                                {item.label}{" "}
                                <span className="font-normal text-[#6b7280] dark:text-[#9ca3af]">
                                  by {item.owner}
                                </span>
                              </span>
                              {item.line && (
                                <span className="block truncate text-xs text-[#6b7280] dark:text-[#9ca3af]">
                                  {item.line}
                                </span>
                              )}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1 font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                            <StarIcon
                              size={12}
                              filled
                              className="text-[#ca8a04]"
                            />
                            {formatCompactNumber(item.stars)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                <div className="flex items-center justify-between border-t border-[#e5e7eb] bg-[#f9fafb] px-3.5 py-2 text-xs text-[#6b7280] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = query.trim();
                      setMenuOpen(false);
                      setSearchQuery(trimmed);
                      scrollToFeed();
                    }}
                    className="font-medium text-[#15803d] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:text-emerald-400"
                  >
                    Filter directory for &ldquo;{query.trim()}&rdquo; →
                  </button>
                  <span className="hidden font-mono text-[10px] sm:inline">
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
                <span className="mb-3 block text-xs font-medium text-[#6b7280] dark:text-[#9ca3af]">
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
            className="mx-auto mt-5 flex max-w-[760px] flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-[12.5px] text-[#6b7280] max-sm:mt-4 max-sm:px-2 max-sm:text-[12px] dark:text-[#9ca3af]"
          >
            <span className="whitespace-nowrap">Ready-made stacks:</span>
            {READY_MADE_STACKS.map((stack) => (
              <Link
                key={stack.id}
                href={`/?col=${encodeURIComponent(stack.id)}`}
                className="whitespace-nowrap rounded-sm font-medium text-[#374151] underline decoration-[#d1d5db] underline-offset-4 transition-colors hover:text-[#15803d] hover:decoration-[#15803d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:text-[#d1d5db] dark:decoration-[#374151] dark:hover:text-emerald-400 dark:hover:decoration-emerald-400"
              >
                {stack.label}
              </Link>
            ))}
            <Link
              href="/?col=all"
              className="whitespace-nowrap rounded-sm font-medium text-[#15803d] underline decoration-[#15803d]/40 underline-offset-4 transition-colors hover:decoration-[#15803d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:text-emerald-400 dark:decoration-emerald-400/40 dark:hover:decoration-emerald-400"
            >
              All {RAW_COLLECTIONS.length}
            </Link>
          </nav>
        </div>
      </div>

      {/* Scroll-Down Cue */}
      <div className="flex h-[88px] items-center justify-center sm:h-[112px]">
        <button
          type="button"
          onClick={scrollToFeed}
          aria-label="Scroll down to repository directory"
          className="flex size-10 items-center justify-center rounded-full border border-transparent text-[#6b7280] transition-colors duration-150 hover:border-[#e5e7eb] hover:bg-[#ffffff] hover:text-[#111827] focus-visible:border-[#15803d]/40 focus-visible:text-[#15803d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:text-[#9ca3af] dark:hover:border-[#26292e] dark:hover:bg-[#17191b] dark:hover:text-[#f3f4f6] dark:focus-visible:text-emerald-400"
        >
          <ArrowDownIcon size={20} />
        </button>
      </div>
    </section>
  );
}
