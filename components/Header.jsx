"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import { useRepos } from "@/components/RepoProvider";
import { formatSlugTitle, SORT_OPTIONS } from "@/lib/repos";

export default function Header() {
  const pathname = usePathname();
  const {
    repos,
    areas,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    activeSubarea,
    setActiveSubarea,
    setSubmitModalOpen,
  } = useRepos();
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const isCmdK =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      const isSlash =
        event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey;

      if (isCmdK) {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (isSlash) {
        const tag = event.target?.tagName?.toLowerCase();
        if (
          tag === "input" ||
          tag === "textarea" ||
          event.target?.isContentEditable
        ) {
          return;
        }
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const isAllActive = pathname === "/";
  const isTrendingActive = pathname === "/trending";
  const isAlternativesActive = pathname === "/alternatives";
  const isAreasIndexActive = pathname === "/areas";

  const activeAreaSlug = useMemo(() => {
    if (!pathname?.startsWith("/area/")) return null;
    return decodeURIComponent(pathname.slice("/area/".length)).toLowerCase();
  }, [pathname]);

  const subareas = useMemo(() => {
    if (!activeAreaSlug) return [];
    const counts = new Map();
    for (const item of repos) {
      if ((item.area || "").toLowerCase() !== activeAreaSlug) continue;
      if (!item.subarea) continue;
      counts.set(item.subarea, (counts.get(item.subarea) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([slug, count]) => ({
        slug,
        label: formatSlugTitle(slug),
        count,
      }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [repos, activeAreaSlug]);

  const resolvedSubarea = useMemo(() => {
    if (!activeAreaSlug || !activeSubarea) return null;
    const exists = subareas.some(
      (s) => s.slug.toLowerCase() === activeSubarea.toLowerCase()
    );
    return exists ? activeSubarea : null;
  }, [activeAreaSlug, activeSubarea, subareas]);

  return (
    <header className="sticky top-0 z-30 border-b border-[#1f1f23] bg-[#09090b]/95 backdrop-blur-sm">
      <div className="mx-auto max-w-[880px] px-4">
        {/* Top Row: Minimalist Githunt Mark + Tagline | Submit + RSS/JSON */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 pb-3">
          <Link
            href="/"
            onClick={() => setActiveSubarea(null)}
            className="group flex items-start gap-2.5 focus:outline-none sm:items-center"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#1f1f23] bg-[#111114] sm:mt-0">
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                className="h-3.5 w-3.5"
              >
                <path
                  d="M8 2.5L13.25 12H2.75L8 2.5Z"
                  stroke="#10b981"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className="min-w-0">
              <div className="text-[15px] font-semibold tracking-tight text-[#fafafa]">
                Githunt
              </div>
              <p className="text-xs text-[#71717a]">
                Open-source repos worth a look, gathered from across the web and
                refreshed every two days.
              </p>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-1.5 text-[11px] font-mono text-[#71717a] sm:flex">
              <a
                href="/rss.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-zinc-200"
              >
                RSS
              </a>
              <span aria-hidden="true">/</span>
              <a
                href="/data/repos.json"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-zinc-200"
              >
                JSON
              </a>
            </div>
            <button
              type="button"
              onClick={() => setSubmitModalOpen(true)}
              className="rounded-md border border-[#1f1f23] bg-[#111114] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 hover:text-white"
            >
              + Submit Repo
            </button>
          </div>
        </div>

        {/* Top View Tabs */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 overflow-x-auto border-b border-[#1f1f23] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {[
            { href: "/", label: "All Repos", active: isAllActive },
            {
              href: "/trending",
              label: "🔥 Trending",
              active: isTrendingActive,
            },
            {
              href: "/alternatives",
              label: "Alternatives",
              active: isAlternativesActive,
            },
            {
              href: "/areas",
              label: "Browse by Area",
              active: isAreasIndexActive,
            },
          ].map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              onClick={() => setActiveSubarea(null)}
              className={`relative shrink-0 py-2 text-xs font-medium transition-colors ${
                tab.active
                  ? "text-[#fafafa]"
                  : "text-[#71717a] hover:text-zinc-300"
              }`}
            >
              {tab.label}
              {tab.active && (
                <span className="absolute inset-x-0 -bottom-px h-0.5 bg-[#10b981]" />
              )}
            </Link>
          ))}
        </nav>

        {/* Horizontal Area Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link
            href="/"
            onClick={() => setActiveSubarea(null)}
            className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
              isAllActive
                ? "border-[#10b981]/50 bg-[#10b981]/10 text-[#10b981]"
                : "border-[#1f1f23] bg-[#09090b] text-[#a1a1aa] hover:border-zinc-700 hover:bg-[#111114] hover:text-zinc-100"
            }`}
          >
            All
          </Link>
          {areas.map((area) => {
            const href = `/area/${encodeURIComponent(area.slug)}`;
            const isAreaActive = activeAreaSlug === area.slug.toLowerCase();
            return (
              <Link
                key={area.slug}
                href={href}
                onClick={() => setActiveSubarea(null)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  isAreaActive
                    ? "border-[#10b981]/50 bg-[#10b981]/10 text-[#10b981]"
                    : "border-[#1f1f23] bg-[#09090b] text-[#a1a1aa] hover:border-zinc-700 hover:bg-[#111114] hover:text-zinc-100"
                }`}
              >
                <span aria-hidden="true">{area.emoji}</span>
                <span>{area.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Dynamic Subarea Pills (when an Area is selected) */}
        {activeAreaSlug && subareas.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setActiveSubarea(null)}
              className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                !resolvedSubarea
                  ? "border border-[#10b981]/50 bg-[#10b981]/10 text-[#10b981]"
                  : "border border-transparent text-[#71717a] hover:bg-[#111114] hover:text-zinc-200"
              }`}
            >
              All subareas
            </button>
            {subareas.map((sub) => {
              const isSubActive =
                resolvedSubarea?.toLowerCase() === sub.slug.toLowerCase();
              return (
                <button
                  key={sub.slug}
                  type="button"
                  onClick={() =>
                    setActiveSubarea(isSubActive ? null : sub.slug)
                  }
                  className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    isSubActive
                      ? "border border-[#10b981]/50 bg-[#10b981]/10 text-[#10b981]"
                      : "border border-transparent text-[#71717a] hover:bg-[#111114] hover:text-zinc-200"
                  }`}
                >
                  {sub.label} ({sub.count})
                </button>
              );
            })}
          </div>
        )}

        {/* Search & Sort Bar */}
        <div className="flex items-center gap-2 pb-3">
          <div className="relative flex-1">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#71717a]"
            >
              <path
                fillRule="evenodd"
                d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
                clipRule="evenodd"
              />
            </svg>
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search repos, topics, languages, or tools..."
              aria-label="Search repositories"
              className="h-8.5 w-full rounded-md border border-[#1f1f23] bg-[#09090b] pl-8 pr-14 text-xs text-[#fafafa] placeholder:text-[#71717a] transition-colors focus:border-zinc-600 focus:bg-[#111114] focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 text-[11px] text-[#71717a] hover:bg-[#1f1f23] hover:text-zinc-200"
              >
                Clear
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-[#1f1f23] bg-[#111114] px-1.5 py-0.5 font-mono text-[10px] text-[#71717a] sm:inline-block">
                ⌘K
              </kbd>
            )}
          </div>

          <label className="sr-only" htmlFor="repo-sort-select">
            Sort repositories
          </label>
          <select
            id="repo-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="h-8.5 shrink-0 rounded-md border border-[#1f1f23] bg-[#111114] px-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-700 focus:border-zinc-600 focus:outline-none"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
