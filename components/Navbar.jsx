"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useRepos } from "@/components/RepoProvider";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    theme,
    setTheme,
    searchQuery,
    setSearchQuery,
    setLeftDrawerOpen,
    setSettingsOpen,
    setNewsletterOpen,
    setBrowseMode,
    clearFilters,
    closeFullPage,
    selectedRepo,
  } = useRepos();
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const isCmdK =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      const isSlash =
        event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey;
      if (isCmdK || isSlash) {
        const tag = event.target?.tagName?.toLowerCase();
        if (
          isSlash &&
          (tag === "input" ||
            tag === "textarea" ||
            event.target?.isContentEditable)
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

  const handleLogoClick = () => {
    setBrowseMode("all");
    clearFilters();
    setSearchQuery("");
    if (selectedRepo) closeFullPage();
  };

  const handleToggleTheme = () => {
    if (theme === "dark") {
      setTheme("light");
    } else if (theme === "light") {
      setTheme("dark");
    } else {
      const prefersDark =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;
      setTheme(prefersDark ? "light" : "dark");
    }
  };

  const isDarkUi = theme === "dark";

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#e5e7eb] bg-[#ffffff]/95 backdrop-blur-sm dark:border-[#26292e] dark:bg-[#17191b]/95">
      <div className="mx-auto flex h-full max-w-[1160px] items-center justify-between gap-3 px-4">
        {/* Left: Hamburger + Logo */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setLeftDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] text-base text-[#111827] transition-colors hover:bg-[#e5e7eb] dark:border-[#26292e] dark:bg-[#1f2226] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
          >
            ≡
          </button>

          <Link
            href="/"
            onClick={handleLogoClick}
            className="flex items-center gap-2 focus:outline-none"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ca8a04] text-xs font-bold text-white shadow-xs">
              ★
            </span>
            <span className="text-[15px] font-bold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
              Githunt
            </span>
          </Link>
        </div>

        {/* Center: Pill Search Input */}
        <div className="relative max-w-md flex-1">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b7280] dark:text-[#9ca3af]"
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
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (selectedRepo) closeFullPage();
              if (pathname !== "/" && !pathname?.startsWith("/area/")) {
                router.push("/");
              }
            }}
            placeholder="Search repos, topics, languages..."
            aria-label="Search repositories"
            className="h-9 w-full rounded-full bg-[#eaeced] pr-10 pl-9 text-xs text-[#111827] placeholder:text-[#6b7280] transition-colors focus:ring-2 focus:ring-[#15803d]/30 focus:outline-none dark:bg-[#1f2226] dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#6b7280] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
            >
              ✕
            </button>
          )}
        </div>

        {/* Right: 4 Icon Buttons */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setNewsletterOpen(true)}
            aria-label="Newsletter"
            title="Newsletter"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#ffffff] text-sm text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
          >
            ✉
          </button>

          <Link
            href="/how"
            aria-label="How Githunt works"
            title="How Githunt works"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#ffffff] text-sm text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
          >
            ⓘ
          </Link>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Settings"
            title="Settings"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#ffffff] text-sm text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
          >
            ⚙
          </button>

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label="Toggle theme"
            title="Toggle light/dark theme"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#ffffff] text-sm text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
          >
            {isDarkUi ? "☀" : "☾"}
          </button>
        </div>
      </div>
    </header>
  );
}
