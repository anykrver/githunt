"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import GithuntLogo from "@/components/GithuntLogo";
import {
  ArrowRightIcon,
  BookmarkIcon,
  BookIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  CompassIcon,
  GemIcon,
  InfoIcon,
  LayersIcon,
  LayoutGridIcon,
  MailIcon,
  MenuIcon,
  MonitorIcon,
  MoonIcon,
  PlusIcon,
  RepeatIcon,
  SearchIcon,
  SettingsIcon,
  ShieldIcon,
  SunIcon,
  SwapIcon,
  TrendUpIcon,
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

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:focus-visible:outline-[#34d399]";

const THEME_OPTIONS = [
  { value: "light", label: "Light", Icon: SunIcon },
  { value: "dark", label: "Dark", Icon: MoonIcon },
  { value: "system", label: "System", Icon: MonitorIcon },
];

export default function Navbar() {
  const {
    pathname,
    theme,
    setTheme,
    resetView,
    setSettingsOpen,
    setNewsletterOpen,
    setAuthOpen,
    setSubmitRepoOpen,
  } = useRepos();

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuState, setMobileMenuState] = useState({ open: false, pathname: "/" });
  const [dropdownState, setDropdownState] = useState(null); // { name: "collections" | "resources" | "theme", pathname: string } | null
  const headerRef = useRef(null);

  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const closeAllMenus = useCallback(() => {
    setDropdownState(null);
    setMobileMenuState({ open: false, pathname });
  }, [pathname]);

  const systemPrefersDark = useMediaQuery(
    "(prefers-color-scheme: dark)",
    false
  );
  const isDesktop = useMediaQuery("(min-width: 1024px)", false);

  const openDropdown =
    dropdownState && dropdownState.pathname === pathname
      ? dropdownState.name
      : null;
  const mobileMenuOpen =
    mobileMenuState.open && mobileMenuState.pathname === pathname && !isDesktop;

  const shortcutLabel = useSyncExternalStore(
    subscribeNoop,
    getShortcutClientSnapshot,
    getShortcutServerSnapshot
  );

  // Lock body scroll while mobile nav overlay is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  // Close dropdowns on outside click
  useEffect(() => {
    if (!openDropdown) return;
    const handlePointerDown = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setDropdownState(null);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [openDropdown]);

  // Keyboard shortcuts (Cmd/Ctrl+K, /, Escape)
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (openDropdown) {
          setDropdownState(null);
          return;
        }
        if (mobileMenuOpen) {
          setMobileMenuState({ open: false, pathname });
          return;
        }
      }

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
      setDropdownState(null);
      setMobileMenuState({ open: false, pathname });
      setSearchOpen(true);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openDropdown, mobileMenuOpen, pathname]);

  const handleLogoClick = () => {
    closeAllMenus();
    if (pathname === "/") {
      resetView();
    }
  };

  const toggleDropdown = (name) => {
    setDropdownState((prev) =>
      prev && prev.name === name && prev.pathname === pathname
        ? null
        : { name, pathname }
    );
  };

  const closeDropdown = () => setDropdownState(null);
  const closeMobileMenu = () => setMobileMenuState({ open: false, pathname });
  const toggleMobileMenu = () => {
    setDropdownState(null);
    setMobileMenuState((prev) => ({
      open: !(prev.open && prev.pathname === pathname),
      pathname,
    }));
  };

  const isDarkUi = theme === "dark" || (theme === "system" && systemPrefersDark);

  const isAlternativesActive =
    pathname === "/alternatives" || pathname.startsWith("/alternatives/");
  const isAreasActive =
    pathname === "/areas" || pathname.startsWith("/area/");
  const isTrendingActive = pathname === "/trending";
  const isCollectionsActive = pathname === "/collections";
  const isResourcesActive =
    pathname === "/how" ||
    pathname === "/blog" ||
    pathname.startsWith("/blog/") ||
    pathname === "/advertise" ||
    pathname === "/sitemap" ||
    pathname === "/privacy";

  const browseLinks = [
    {
      href: "/alternatives",
      label: "Alternatives",
      description: "Open-source replacements for paid SaaS",
      Icon: SwapIcon,
      active: isAlternativesActive,
    },
    {
      href: "/areas",
      label: "Areas",
      description: "Explore repositories grouped by domain",
      Icon: LayoutGridIcon,
      active: isAreasActive,
    },
  ];

  const collectionItems = [
    {
      href: "/trending",
      label: "Trending",
      description: "Fastest-rising repos this week",
      Icon: TrendUpIcon,
      active: isTrendingActive,
    },
    {
      href: "/?f=new_week",
      label: "Latest",
      description: "Recently launched projects",
      Icon: ClockIcon,
    },
    {
      href: "/?f=hidden_gems",
      label: "Hidden gems",
      description: "Underrated repos worth discovering",
      Icon: GemIcon,
    },
    {
      href: "/?f=multi_picked",
      label: "Multi-picked",
      description: "Featured more than once",
      Icon: RepeatIcon,
    },
    {
      href: "/collections",
      label: "All collections",
      description: "Curated stacks by workflow",
      Icon: LayersIcon,
      badge: "20",
      active: isCollectionsActive,
    },
    {
      href: "/?f=saved",
      label: "Saved",
      description: "Your bookmarked repositories",
      Icon: BookmarkIcon,
    },
  ];

  const resourceItems = [
    {
      type: "link",
      href: "/how",
      label: "How it works",
      description: "Ranking signals and curation method",
      Icon: InfoIcon,
      active: pathname === "/how",
    },
    {
      type: "link",
      href: "/blog",
      label: "Blog",
      description: "Guides and open-source comparisons",
      Icon: BookIcon,
      active: pathname === "/blog" || pathname.startsWith("/blog/"),
    },
    {
      type: "link",
      href: "/advertise",
      label: "Advertise",
      description: "Sponsor placements on Githunt",
      Icon: TrendUpIcon,
      active: pathname === "/advertise",
    },
    {
      type: "action",
      label: "Newsletter",
      description: "Weekly open-source digest",
      Icon: MailIcon,
      onClick: () => {
        closeAllMenus();
        setNewsletterOpen(true);
      },
    },
    {
      type: "action",
      label: "Settings",
      description: "Customize display and sidebar",
      Icon: SettingsIcon,
      onClick: () => {
        closeAllMenus();
        setSettingsOpen(true);
      },
    },
    {
      type: "link",
      href: "/sitemap",
      label: "Sitemap",
      description: "Index of all pages and areas",
      Icon: CompassIcon,
      active: pathname === "/sitemap",
    },
    {
      type: "link",
      href: "/privacy",
      label: "Privacy policy",
      description: "How we handle data and storage",
      Icon: ShieldIcon,
      active: pathname === "/privacy",
    },
  ];

  const navLinkClass = (active) =>
    `group inline-flex items-center gap-2 rounded-md p-0.5 -m-0.5 text-sm transition-colors ${FOCUS_RING} ${
      active
        ? "font-medium text-[#141414] dark:text-[#f5f5f4]"
        : "text-[#7C7C7C] hover:text-[#141414] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4]"
    }`;

  const navTriggerClass = (isOpen, isActive) =>
    `group inline-flex items-center gap-1 select-none rounded-md py-1 text-sm transition-colors cursor-pointer ${FOCUS_RING} ${
      isOpen || isActive
        ? "font-medium text-[#141414] dark:text-[#f5f5f4]"
        : "text-[#7C7C7C] hover:text-[#141414] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4]"
    }`;

  const actionButtonClass =
    `inline-flex h-9 items-center justify-center rounded-md border border-[#E0E0E0] bg-[#ffffff] px-3 text-[0.8125rem]/tight font-medium text-[#4C4C4C] transition-colors duration-150 hover:border-[#CCCCCC] hover:bg-[#F3F4FA] hover:text-[#141414] cursor-pointer whitespace-nowrap dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:text-[#d4d4d0] dark:hover:border-[#3f3f3b] dark:hover:bg-[#222220] dark:hover:text-[#f5f5f4] ${FOCUS_RING}`;

  const iconButtonClass =
    `inline-flex items-center justify-center rounded-md border border-transparent p-1.5 text-[#4C4C4C] transition-colors duration-150 hover:bg-[#F3F4FA] hover:text-[#141414] cursor-pointer dark:text-[#a3a39e] dark:hover:bg-[#222220] dark:hover:text-[#f5f5f4] ${FOCUS_RING}`;

  return (
    <>
      <header
        ref={headerRef}
        className="sticky top-0 z-40 h-14 border-b border-[#E0E0E0] bg-[#ffffff] dark:border-[#2d2d2a] dark:bg-[#121211]"
      >
        <div className="relative mx-auto flex h-full w-full max-w-[1160px] items-center gap-4 px-4 sm:px-6 md:gap-6 lg:gap-8 lg:px-8">
          {/* Left: Mobile Menu Toggle + Logo */}
          <div className="flex min-w-0 flex-row items-center gap-x-2">
            <button
              type="button"
              onClick={toggleMobileMenu}
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className={`-m-1 inline-flex items-center justify-center rounded-md p-1.5 text-[#141414] transition-colors hover:bg-[#f5f5f4] dark:text-[#f5f5f4] dark:hover:bg-[#222220] lg:hidden ${FOCUS_RING}`}
            >
              {mobileMenuOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
            </button>

            <Link
              href="/"
              onClick={handleLogoClick}
              aria-label="Githunt home"
              className={`group/logo inline-flex min-w-0 items-center rounded-md py-1 ${FOCUS_RING}`}
            >
              <GithuntLogo size={22} />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden flex-1 lg:block">
            <ul className="flex items-center gap-x-5 text-sm">
              <li>
                <Link
                  href="/alternatives"
                  className={navLinkClass(isAlternativesActive)}
                >
                  Alternatives
                </Link>
              </li>

              <li>
                <Link href="/areas" className={navLinkClass(isAreasActive)}>
                  Areas
                </Link>
              </li>

              {/* Collections Dropdown */}
              <li className="relative">
                <button
                  type="button"
                  aria-expanded={openDropdown === "collections"}
                  aria-haspopup="menu"
                  onClick={() => toggleDropdown("collections")}
                  className={navTriggerClass(
                    openDropdown === "collections",
                    isCollectionsActive
                  )}
                >
                  <span>Collections</span>
                  <ChevronDownIcon
                    size={14}
                    className={`opacity-60 transition-transform duration-200 ${
                      openDropdown === "collections" ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {openDropdown === "collections" && (
                  <div
                    role="menu"
                    aria-label="Collections menu"
                    className="absolute left-0 top-full z-40 mt-2.5 w-[300px] overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-1.5 shadow-sm shadow-black/5 dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:shadow-black/40"
                  >
                    {collectionItems.map((item) => {
                      const { Icon } = item;
                      return (
                        <Link
                          key={item.href}
                          role="menuitem"
                          href={item.href}
                          onClick={closeDropdown}
                          className={`group flex items-start gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-[#F3F4FA] dark:hover:bg-[#222220] ${FOCUS_RING}`}
                        >
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#E0E0E0] bg-[#FFFFFF] text-[#4C4C4C] transition-colors group-hover:text-[#141414] dark:border-[#2d2d2a] dark:bg-[#121416] dark:text-[#a3a39e] dark:group-hover:text-[#f5f5f4]">
                            <Icon size={15} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5 text-[0.8125rem] font-medium text-[#141414] dark:text-[#f5f5f4]">
                              <span className="truncate">{item.label}</span>
                              {item.badge && (
                                <span className="inline-flex items-center rounded-full bg-[#eef7f1] px-1.5 py-px text-[0.625rem] font-medium text-[#15803D] dark:bg-[#18281f] dark:text-[#34d399]">
                                  {item.badge}
                                </span>
                              )}
                            </span>
                            <span className="block truncate text-xs text-[#7C7C7C] dark:text-[#a3a39e]">
                              {item.description}
                            </span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </li>

              {/* Resources Dropdown */}
              <li className="relative">
                <button
                  type="button"
                  aria-expanded={openDropdown === "resources"}
                  aria-haspopup="menu"
                  onClick={() => toggleDropdown("resources")}
                  className={navTriggerClass(
                    openDropdown === "resources",
                    isResourcesActive
                  )}
                >
                  <span>Resources</span>
                  <ChevronDownIcon
                    size={14}
                    className={`opacity-60 transition-transform duration-200 ${
                      openDropdown === "resources" ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {openDropdown === "resources" && (
                  <div
                    role="menu"
                    aria-label="Resources menu"
                    className="absolute left-0 top-full z-40 mt-2.5 w-[280px] overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-1.5 shadow-sm shadow-black/5 dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:shadow-black/40"
                  >
                    {resourceItems.map((item) => {
                      const { Icon } = item;
                      const inner = (
                        <>
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#E0E0E0] bg-[#FFFFFF] text-[#4C4C4C] transition-colors group-hover:text-[#141414] dark:border-[#2d2d2a] dark:bg-[#121416] dark:text-[#a3a39e] dark:group-hover:text-[#f5f5f4]">
                            <Icon size={15} />
                          </span>
                          <span className="min-w-0 flex-1 text-left">
                            <span className="block truncate text-[0.8125rem] font-medium text-[#141414] dark:text-[#f5f5f4]">
                              {item.label}
                            </span>
                            <span className="block truncate text-xs text-[#7C7C7C] dark:text-[#a3a39e]">
                              {item.description}
                            </span>
                          </span>
                        </>
                      );

                      if (item.type === "action") {
                        return (
                          <button
                            key={item.label}
                            type="button"
                            role="menuitem"
                            onClick={item.onClick}
                            className={`group flex w-full cursor-pointer items-start gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-[#F3F4FA] dark:hover:bg-[#222220] ${FOCUS_RING}`}
                          >
                            {inner}
                          </button>
                        );
                      }

                      return (
                        <Link
                          key={item.href}
                          role="menuitem"
                          href={item.href}
                          onClick={closeDropdown}
                          className={`group flex items-start gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-[#F3F4FA] dark:hover:bg-[#222220] ${FOCUS_RING}`}
                        >
                          {inner}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </li>

              <li>
                <Link
                  href="/trending"
                  className={navLinkClass(isTrendingActive)}
                >
                  Trending
                </Link>
              </li>
            </ul>
          </nav>

          {/* Right Utilities */}
          <div className="flex flex-row items-center justify-end gap-x-2 max-lg:grow">
            <button
              type="button"
              onClick={() => {
                closeAllMenus();
                setSearchOpen(true);
              }}
              aria-label="Search"
              aria-expanded={searchOpen}
              aria-haspopup="dialog"
              aria-keyshortcuts="Control+k Meta+k /"
              title={`Search (${shortcutLabel})`}
              className={iconButtonClass}
            >
              <SearchIcon size={17} />
            </button>

            {/* Theme Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label="Toggle theme"
                aria-haspopup="menu"
                aria-expanded={openDropdown === "theme"}
                onClick={() => toggleDropdown("theme")}
                className={iconButtonClass}
              >
                {isDarkUi ? <MoonIcon size={17} /> : <SunIcon size={17} />}
              </button>

              {openDropdown === "theme" && (
                <div
                  role="menu"
                  aria-label="Theme"
                  className="absolute right-0 top-full z-40 mt-2.5 w-36 overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-1 shadow-sm shadow-black/5 dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:shadow-black/40"
                >
                  {THEME_OPTIONS.map(({ value, label, Icon }) => {
                    const active = theme === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        onClick={() => {
                          setTheme(value);
                          closeDropdown();
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[0.8125rem] transition-colors ${FOCUS_RING} ${
                          active
                            ? "bg-[#F3F4FA] font-medium text-[#141414] dark:bg-[#222220] dark:text-[#f5f5f4]"
                            : "text-[#4C4C4C] hover:bg-[#F3F4FA] hover:text-[#141414] dark:text-[#a3a39e] dark:hover:bg-[#222220] dark:hover:text-[#f5f5f4]"
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Icon size={14} />
                          <span>{label}</span>
                        </span>
                        {active && (
                          <CheckIcon
                            size={13}
                            className="text-[#15803D] dark:text-[#34d399]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                closeAllMenus();
                setSubmitRepoOpen(true);
              }}
              className={`${actionButtonClass} max-sm:hidden`}
            >
              Submit
            </button>

            <button
              type="button"
              onClick={() => {
                closeAllMenus();
                setAuthOpen(true);
              }}
              className={actionButtonClass}
            >
              Sign in
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Full-Screen Navigation Overlay (rendered outside <header> so backdrop-blur doesn't trap position: fixed) */}
      <nav
        id="mobile-nav-drawer"
        aria-label="Mobile navigation"
        inert={!mobileMenuOpen}
        className={`fixed inset-x-0 top-14 bottom-0 z-30 overflow-y-auto overscroll-contain bg-[#ffffff]/95 backdrop-blur-lg transition-opacity duration-200 dark:bg-[#121211]/95 lg:hidden ${
          mobileMenuOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
          <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-6">
            <div className="flex flex-col gap-7 py-6">
              {/* Browse */}
              <div className="flex flex-col gap-1.5">
                <p className="px-2 text-[0.6875rem] font-medium uppercase tracking-wider text-[#7C7C7C]/70 dark:text-[#a3a39e]/60">
                  Browse
                </p>
                <div className="grid gap-0.5 sm:grid-cols-2">
                  {browseLinks.map(({ href, label, Icon, active }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={closeMobileMenu}
                      className={`group flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-[#F3F4FA] active:bg-[#F3F4FA] dark:hover:bg-[#222220] dark:active:bg-[#222220] ${FOCUS_RING} ${
                        active
                          ? "text-[#141414] dark:text-[#f5f5f4]"
                          : "text-[#7C7C7C] hover:text-[#141414] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4]"
                      }`}
                    >
                      <Icon size={16} className="shrink-0 opacity-75" />
                      <span className="flex-1 truncate text-sm font-medium">
                        {label}
                      </span>
                      <ChevronRightIcon
                        size={16}
                        className="shrink-0 text-[#7C7C7C]/40 dark:text-[#a3a39e]/40"
                      />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Collections */}
              <div className="flex flex-col gap-1.5">
                <p className="px-2 text-[0.6875rem] font-medium uppercase tracking-wider text-[#7C7C7C]/70 dark:text-[#a3a39e]/60">
                  Collections
                </p>
                <div className="grid gap-0.5 sm:grid-cols-2">
                  {collectionItems.map(({ href, label, Icon, badge, active }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={closeMobileMenu}
                      className={`group flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-[#F3F4FA] active:bg-[#F3F4FA] dark:hover:bg-[#222220] dark:active:bg-[#222220] ${FOCUS_RING} ${
                        active
                          ? "text-[#141414] dark:text-[#f5f5f4]"
                          : "text-[#7C7C7C] hover:text-[#141414] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4]"
                      }`}
                    >
                      <Icon size={16} className="shrink-0 opacity-75" />
                      <span className="flex-1 truncate text-sm font-medium">
                        {label}
                      </span>
                      {badge && (
                        <span className="inline-flex items-center rounded-full bg-[#eef7f1] px-1.5 py-px text-[0.625rem] font-medium text-[#15803D] dark:bg-[#18281f] dark:text-[#34d399]">
                          {badge}
                        </span>
                      )}
                      <ChevronRightIcon
                        size={16}
                        className="shrink-0 text-[#7C7C7C]/40 dark:text-[#a3a39e]/40"
                      />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Resources */}
              <div className="flex flex-col gap-1.5">
                <p className="px-2 text-[0.6875rem] font-medium uppercase tracking-wider text-[#7C7C7C]/70 dark:text-[#a3a39e]/60">
                  Resources
                </p>
                <div className="grid gap-0.5 sm:grid-cols-2">
                  {resourceItems.map((item) => {
                    const { Icon } = item;
                    const rowClass = `group flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-[#F3F4FA] active:bg-[#F3F4FA] dark:hover:bg-[#222220] dark:active:bg-[#222220] ${FOCUS_RING} ${
                      item.active
                        ? "text-[#141414] dark:text-[#f5f5f4]"
                        : "text-[#7C7C7C] hover:text-[#141414] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4]"
                    }`;

                    if (item.type === "action") {
                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={item.onClick}
                          className={rowClass}
                        >
                          <Icon size={16} className="shrink-0 opacity-75" />
                          <span className="flex-1 truncate text-sm font-medium">
                            {item.label}
                          </span>
                          <ChevronRightIcon
                            size={16}
                            className="shrink-0 text-[#7C7C7C]/40 dark:text-[#a3a39e]/40"
                          />
                        </button>
                      );
                    }

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={closeMobileMenu}
                        className={rowClass}
                      >
                        <Icon size={16} className="shrink-0 opacity-75" />
                        <span className="flex-1 truncate text-sm font-medium">
                          {item.label}
                        </span>
                        <ChevronRightIcon
                          size={16}
                          className="shrink-0 text-[#7C7C7C]/40 dark:text-[#a3a39e]/40"
                        />
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="button"
                onClick={() => {
                  closeMobileMenu();
                  setSubmitRepoOpen(true);
                }}
                className={`inline-flex h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#15803D] px-4 text-sm font-medium text-white transition-colors hover:bg-[#166534] dark:bg-[#34d399] dark:text-[#09120c] dark:hover:bg-[#6ee7b7] ${FOCUS_RING}`}
              >
                <PlusIcon size={16} className="shrink-0 opacity-80" />
                <span className="flex-1 text-left">Submit</span>
                <ArrowRightIcon size={16} className="shrink-0 opacity-80" />
              </button>
            </div>
          </div>
        </nav>

      {searchOpen && <SearchModal onClose={closeSearch} />}
    </>
  );
}
