"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Button, { buttonClass } from "@/components/Button";
import GithuntLogo from "@/components/GithuntLogo";
import {
  InfoIcon,
  MailIcon,
  MenuIcon,
  MoonIcon,
  SearchIcon,
  SettingsIcon,
  SunIcon,
} from "@/components/Icons";
import { useRepos } from "@/components/RepoProvider";
import { useMediaQuery } from "@/hooks/useMediaQuery";

const SearchModal = dynamic(() => import("@/components/SearchModal"));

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
  const {
    pathname,
    theme,
    setTheme,
    resetView,
    setLeftDrawerOpen,
    setSettingsOpen,
    setNewsletterOpen,
  } = useRepos();
  const [searchOpen, setSearchOpen] = useState(false);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  const systemPrefersDark = useMediaQuery(
    "(prefers-color-scheme: dark)",
    false
  );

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
      if (!isCmdK && !isSlash) return;

      const tag = event.target?.tagName?.toLowerCase();
      if (
        isSlash &&
        (tag === "input" ||
          tag === "textarea" ||
          tag === "select" ||
          event.target?.isContentEditable)
      ) {
        return;
      }

      if (isSlash) {
        const heroInput = document.getElementById("home-search-q");
        if (heroInput) {
          const rect = heroInput.getBoundingClientRect();
          const isVisible =
            rect.width > 0 &&
            rect.height > 0 &&
            rect.top >= 56 &&
            rect.bottom <= window.innerHeight;
          if (isVisible) {
            event.preventDefault();
            heroInput.focus();
            return;
          }
        }
      }

      event.preventDefault();
      setSearchOpen(true);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleLogoClick = () => {
    if (pathname === "/") {
      resetView();
    }
  };

  const handleToggleTheme = () => {
    if (theme === "dark") {
      setTheme("light");
    } else if (theme === "light") {
      setTheme("dark");
    } else {
      setTheme(systemPrefersDark ? "light" : "dark");
    }
  };

  const isDarkUi = theme === "dark" || (theme === "system" && systemPrefersDark);

  return (
    <>
      <header className="sticky top-0 z-30 h-14 border-b border-[#e5e7eb] bg-[#ffffff]/95 backdrop-blur-sm dark:border-[#26292e] dark:bg-[#17191b]/95">
        <div className="mx-auto flex h-full max-w-[1160px] flex-nowrap items-center justify-between gap-3 px-3 sm:px-4">
          {/* Left: Menu + Githunt Logo */}
          <div className="flex shrink-0 flex-nowrap items-center gap-2 sm:gap-3">
            <Button
              variant="secondary"
              icon
              onClick={() => setLeftDrawerOpen(true)}
              aria-label="Open navigation menu"
            >
              <MenuIcon size={16} />
            </Button>

            <Link
              href="/"
              onClick={handleLogoClick}
              aria-label="Githunt home"
              className="inline-flex shrink-0 items-center rounded-lg py-1 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:focus-visible:outline-emerald-400"
            >
              <GithuntLogo size={26} />
            </Link>
          </div>

          {/* Right: Search icon button + Secondary utilities (sm+) + Theme toggle */}
          <div className="flex shrink-0 flex-nowrap items-center gap-1.5">
            <Button
              variant="secondary"
              icon
              onClick={() => setSearchOpen(true)}
              aria-label={`Search (${shortcutLabel})`}
              aria-expanded={searchOpen}
              aria-haspopup="dialog"
              aria-keyshortcuts="Control+k Meta+k /"
              title={`Search (${shortcutLabel})`}
            >
              <SearchIcon size={16} />
            </Button>

            <div className="hidden flex-nowrap items-center gap-1.5 sm:flex">
              <Button
                variant="secondary"
                icon
                onClick={() => setNewsletterOpen(true)}
                aria-label="Newsletter"
                title="Newsletter"
              >
                <MailIcon size={16} />
              </Button>

              <Link
                href="/how"
                aria-label="How Githunt works"
                title="How Githunt works"
                className={buttonClass({ variant: "secondary", icon: true })}
              >
                <InfoIcon size={16} />
              </Link>

              <Button
                variant="secondary"
                icon
                onClick={() => setSettingsOpen(true)}
                aria-label="Settings"
                title="Settings"
              >
                <SettingsIcon size={16} />
              </Button>
            </div>

            <Button
              variant="secondary"
              icon
              onClick={handleToggleTheme}
              aria-label={isDarkUi ? "Switch to light mode" : "Switch to dark mode"}
              title={isDarkUi ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDarkUi ? <SunIcon size={16} /> : <MoonIcon size={16} />}
            </Button>
          </div>
        </div>
      </header>

      {searchOpen && <SearchModal onClose={closeSearch} />}
    </>
  );
}
