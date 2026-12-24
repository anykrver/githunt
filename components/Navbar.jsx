"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import GithuntLogo from "@/components/GithuntLogo";
import {
  CloseIcon,
  InfoIcon,
  MailIcon,
  MenuIcon,
  MoonIcon,
  SearchIcon,
  SettingsIcon,
  SunIcon,
} from "@/components/Icons";
import { useRepos } from "@/components/RepoProvider";

const subscribeNoop = () => () => {};
function getShortcutServerSnapshot() {
  return "Ctrl K";
}
function getShortcutClientSnapshot() {
  const platform =
    navigator.userAgentData?.platform ||
    navigator.platform ||
    navigator.userAgent ||
    "";
  return /mac|iphone|ipad|ipod/i.test(platform) ? "⌘K" : "Ctrl K";
}

export default function Navbar() {
  const router = useRouter();
  const {
    pathname,
    theme,
    setTheme,
    searchQuery,
    setSearchQuery,
    setLeftDrawerOpen,
    setSettingsOpen,
    setNewsletterOpen,
    setBrowseMode,
    clearFilters,
  } = useRepos();
  const searchInputRef = useRef(null);
  const shortcutLabel = useSyncExternalStore(
    subscribeNoop,
    getShortcutClientSnapshot,
    getShortcutServerSnapshot
  );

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

  const iconBtnClass =
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#ffffff] text-[#4b5563] transition-colors hover:bg-[#f4f5f6] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#9ca3af] dark:hover:bg-[#1f2226] dark:hover:text-[#f3f4f6]";

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#e5e7eb] bg-[#ffffff]/95 backdrop-blur-sm dark:border-[#26292e] dark:bg-[#17191b]/95">
      <div className="mx-auto flex h-full max-w-[1160px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
        {/* Left: Menu + Githunt Logo */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setLeftDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] text-[#4b5563] transition-colors hover:bg-[#e5e7eb] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:border-[#26292e] dark:bg-[#1f2226] dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6]"
          >
            <MenuIcon size={16} />
          </button>

          <Link
            href="/"
            onClick={handleLogoClick}
            aria-label="Githunt home"
            className="rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30"
          >
            <GithuntLogo size={26} />
          </Link>
        </div>

        {/* Center: Search Input */}
        <div className="relative min-w-0 flex-1 sm:max-w-lg">
          <SearchIcon
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7280] dark:text-[#9ca3af]"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => {
              const nextVal = e.target.value;
              setSearchQuery(nextVal);
              if (pathname !== "/" && !pathname?.startsWith("/area/")) {
                router.push(
                  nextVal.trim() ? `/?q=${encodeURIComponent(nextVal)}` : "/"
                );
              }
            }}
            placeholder={'Search repos, languages, or "Notion alternative"...'}
            aria-label="Search repositories"
            className="h-9 w-full min-w-0 cursor-text rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] pr-9 pl-9 text-xs text-[#111827] placeholder:text-[#6b7280] transition-colors hover:border-[#d1d5db] focus:border-[#15803d]/50 focus:bg-[#ffffff] focus:outline-none sm:pr-16 dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af] dark:hover:border-[#374151] dark:focus:border-emerald-700 dark:focus:bg-[#17191b]"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-[#6b7280] transition-colors hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
            >
              <CloseIcon size={13} />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded border border-[#e5e7eb] bg-[#ffffff] px-1.5 py-0.5 font-mono text-[10px] text-[#6b7280] sm:inline-block dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#9ca3af]">
              {shortcutLabel}
            </kbd>
          )}
        </div>

        {/* Right: Secondary Utilities (hidden on mobile -> in LeftDrawer) + Theme Toggle */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setNewsletterOpen(true)}
            aria-label="Newsletter"
            title="Newsletter"
            className={`hidden sm:flex ${iconBtnClass}`}
          >
            <MailIcon size={16} />
          </button>

          <Link
            href="/how"
            aria-label="How Githunt works"
            title="How Githunt works"
            className={`hidden sm:flex ${iconBtnClass}`}
          >
            <InfoIcon size={16} />
          </Link>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Settings"
            title="Settings"
            className={`hidden sm:flex ${iconBtnClass}`}
          >
            <SettingsIcon size={16} />
          </button>

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label="Toggle theme"
            title="Toggle light/dark theme"
            className={iconBtnClass}
          >
            {isDarkUi ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}
