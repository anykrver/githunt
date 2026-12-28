"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  buildAlternativesCatalog,
  computeAreaCounts,
  computeBrowseCounts,
  computeContextualFacets,
  EMPTY_FILTERS,
  filterRepos,
  getAvailableSortOptions,
  sortRepos,
} from "@/lib/catalogEngine";
import { loadLocalMentions } from "@/lib/mentions";
import {
  DEFAULT_REFERENCE_DATE_ISO,
  getAlternativePath,
  getRepoPath,
  loadLocalRepos,
  safeDecodeURIComponent,
} from "@/lib/repos";
import {
  createLocalStorageStore,
  createStringStorageStore,
  STORAGE_KEYS,
} from "@/lib/storage";
import { buildCatalogSearchParams, parseCatalogUrlState } from "@/lib/urlState";

export { EMPTY_FILTERS };

const EMPTY_OBJ = {};
const VALID_THEMES = new Set(["light", "dark", "system"]);

export const DEFAULT_SETTINGS = {
  sidebarShows: "areas",
  hideAi: false,
  defaultSort: "trending",
  showTopics: true,
  showStarsGained: true,
  showPicksCount: true,
  showGithubListCard: true,
  showDiscoveryCards: true,
};

const isPlainObject = (val) =>
  Boolean(val) && typeof val === "object" && !Array.isArray(val);

const savedStore = createLocalStorageStore(
  STORAGE_KEYS.saved,
  EMPTY_OBJ,
  isPlainObject
);
const settingsStore = createLocalStorageStore(
  STORAGE_KEYS.settings,
  DEFAULT_SETTINGS,
  isPlainObject
);
const themeStore = createStringStorageStore(
  STORAGE_KEYS.theme,
  "light",
  (val) => VALID_THEMES.has(val)
);

function syncWindowUrl(nextState, { push = false } = {}) {
  if (typeof window === "undefined") return;
  const query = buildCatalogSearchParams({
    pathname: window.location.pathname,
    ...nextState,
  });
  const nextHref = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
  const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextHref === currentHref) return;
  if (push) {
    window.history.pushState(null, "", nextHref);
  } else {
    window.history.replaceState(null, "", nextHref);
  }
}

const RepoContext = createContext(null);

function PathnameSync({ onPathnameChange }) {
  const livePathname = usePathname() || "/";
  useEffect(() => {
    onPathnameChange(livePathname);
  }, [livePathname, onPathnameChange]);
  return null;
}

export function RepoProvider({ children }) {
  const [pathname, setPathname] = useState("/");
  const [pathnameReady, setPathnameReady] = useState(false);
  const router = useRouter();

  const handlePathnameChange = useCallback((nextPath) => {
    setPathname(nextPath);
    setPathnameReady(true);
  }, []);

  const [repos, setRepos] = useState([]);
  const [mentions, setMentions] = useState({ updated: null, repos: {} });
  const [totalRepos, setTotalRepos] = useState(0);
  const [syncedAt, setSyncedAt] = useState(null);
  const [referenceNowMs, setReferenceNowMs] = useState(() =>
    Date.parse(DEFAULT_REFERENCE_DATE_ISO)
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);

  const retryLoad = useCallback(() => {
    setError(null);
    setLoading(true);
    setReloadCount((c) => c + 1);
  }, []);

  const [browseMode, setBrowseModeState] = useState("all");
  const [searchQuery, setSearchQueryState] = useState("");
  const [sortOverride, setSortOverrideState] = useState(null);
  const [filters, setFiltersState] = useState(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newsletterOpen, setNewsletterOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [submitRepoOpen, setSubmitRepoOpen] = useState(false);

  const theme = useSyncExternalStore(
    themeStore.subscribe,
    themeStore.getSnapshot,
    themeStore.getServerSnapshot
  );

  const savedMap = useSyncExternalStore(
    savedStore.subscribe,
    savedStore.getSnapshot,
    savedStore.getServerSnapshot
  );

  const rawSettings = useSyncExternalStore(
    settingsStore.subscribe,
    settingsStore.getSnapshot,
    settingsStore.getServerSnapshot
  );

  const settings = useMemo(
    () => ({ ...DEFAULT_SETTINGS, ...rawSettings }),
    [rawSettings]
  );

  const applyUrlState = useCallback(() => {
    if (typeof window === "undefined") return;
    const parsed = parseCatalogUrlState(
      window.location.search,
      window.location.pathname
    );

    if (parsed.activePageSlug && parsed.activePageSlug.includes("/")) {
      router.replace(getRepoPath(parsed.activePageSlug));
      return;
    }

    if (
      parsed.filters.alternativeTo &&
      !window.location.pathname.startsWith("/alternatives/")
    ) {
      router.replace(getAlternativePath(parsed.filters.alternativeTo));
      return;
    }

    setBrowseModeState(parsed.browseMode);
    setSortOverrideState(parsed.sortOverride);
    setSearchQueryState(parsed.searchQuery);
    setFiltersState(parsed.filters);
  }, [router]);

  useEffect(() => {
    const syncInitial = () => applyUrlState();
    syncInitial();
    window.addEventListener("popstate", syncInitial);
    return () => window.removeEventListener("popstate", syncInitial);
  }, [applyUrlState]);

  useEffect(() => {
    const syncRoute = () => applyUrlState();
    syncRoute();
  }, [pathname, applyUrlState]);

  const setTheme = useCallback((nextTheme) => {
    themeStore.setSnapshot(VALID_THEMES.has(nextTheme) ? nextTheme : "light");
  }, []);

  useEffect(() => {
    const applyTheme = () => {
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;
      const shouldBeDark =
        theme === "dark" || (theme === "system" && prefersDark);
      document.documentElement.classList.toggle("dark", shouldBeDark);
    };
    applyTheme();
    if (theme === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", applyTheme);
      return () => mq.removeEventListener("change", applyTheme);
    }
    return undefined;
  }, [theme]);

  const isDirectoryPath = useMemo(() => {
    return (
      pathname === "/" ||
      pathname === "/trending" ||
      pathname.startsWith("/area/")
    );
  }, [pathname]);

  useEffect(() => {
    if (!pathnameReady || repos.length > 0) return undefined;
    const controller = new AbortController();
    let cancelled = false;
    let idleHandle = null;
    let timerHandle = null;

    const startLoad = () => {
      if (cancelled) return;
      loadLocalRepos(controller.signal)
        .then(({ repos: loadedRepos, total, syncedAt: loadedSyncedAt }) => {
          if (controller.signal.aborted || cancelled) return;
          if (loadedRepos.length > 0) {
            setRepos(loadedRepos);
            setTotalRepos(total);
            setSyncedAt(loadedSyncedAt);
            setReferenceNowMs(Date.now());
            setError(null);
          }
          setLoading(false);
        })
        .catch((err) => {
          if (err?.name === "AbortError" || cancelled) return;
          setError(
            err?.message || "Failed to load repositories from /data/repos.json."
          );
          setLoading(false);
        });
    };

    if (isDirectoryPath || pathname.startsWith("/alternatives")) {
      startLoad();
    } else if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      idleHandle = window.requestIdleCallback(startLoad, { timeout: 1500 });
    } else {
      timerHandle = window.setTimeout(startLoad, 150);
    }

    return () => {
      cancelled = true;
      if (idleHandle !== null && typeof window !== "undefined" && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleHandle);
      }
      if (timerHandle !== null) {
        window.clearTimeout(timerHandle);
      }
      controller.abort();
    };
  }, [pathnameReady, isDirectoryPath, pathname, repos.length, reloadCount]);

  useEffect(() => {
    if (!pathnameReady || !isDirectoryPath) return undefined;
    if (mentions.updated || Object.keys(mentions.repos || {}).length > 0) {
      return undefined;
    }
    const controller = new AbortController();
    loadLocalMentions(controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) {
          setMentions(loaded);
        }
      })
      .catch(() => {
        // Mentions are optional enhancement data for BeingDiscussedCard.
      });
    return () => controller.abort();
  }, [pathnameReady, isDirectoryPath, mentions]);

  const routeMode = useMemo(() => {
    if (pathname === "/trending") return "trending";
    if (pathname.startsWith("/alternatives")) return "alternatives";
    if (pathname.startsWith("/area/")) return "area";
    if (pathname === "/collections") return "collections";
    if (
      pathname === "/areas" ||
      pathname === "/how" ||
      pathname === "/privacy" ||
      pathname === "/sitemap" ||
      pathname.startsWith("/repo/")
    ) {
      return "other";
    }
    return "all";
  }, [pathname]);

  const effectiveBrowse =
    routeMode === "trending"
      ? "trending"
      : routeMode === "alternatives"
        ? "alternatives"
        : routeMode === "collections"
          ? "collections"
          : routeMode === "other"
            ? ""
            : browseMode;

  const effectiveArea = useMemo(() => {
    if (routeMode === "area") {
      return safeDecodeURIComponent(
        pathname.slice("/area/".length)
      ).toLowerCase();
    }
    return filters.area ? filters.area.toLowerCase() : null;
  }, [routeMode, pathname, filters.area]);

  const effectiveSort = useMemo(() => {
    if (sortOverride) {
      if (sortOverride === "best_match" && !searchQuery.trim()) {
        return effectiveBrowse === "trending"
          ? "trending"
          : settings.defaultSort || "trending";
      }
      return sortOverride;
    }
    if (searchQuery.trim()) return "best_match";
    if (effectiveBrowse === "trending") return "trending";
    if (effectiveBrowse === "new_week") return "newest_picks";
    return settings.defaultSort || "trending";
  }, [sortOverride, searchQuery, effectiveBrowse, settings.defaultSort]);

  const availableSortOptions = useMemo(
    () => getAvailableSortOptions(searchQuery),
    [searchQuery]
  );

  const setSortBy = useCallback(
    (nextSort) => {
      setSortOverrideState(nextSort);
      syncWindowUrl({
        browseMode,
        sortOverride: nextSort,
        searchQuery,
        filters,
      });
    },
    [browseMode, searchQuery, filters]
  );

  const setBrowseMode = useCallback(
    (nextBrowse, { resetFilters = false } = {}) => {
      if (nextBrowse === "alternatives") {
        router.push("/alternatives");
        return;
      }
      if (nextBrowse === "trending" && pathname !== "/trending") {
        router.push("/trending");
        return;
      }
      if (nextBrowse === "collections") {
        router.push("/collections");
        return;
      }
      setBrowseModeState(nextBrowse);
      const nextFilters = resetFilters ? EMPTY_FILTERS : filters;
      if (resetFilters) {
        setFiltersState(EMPTY_FILTERS);
      }
      if (pathname !== "/") {
        router.push(
          nextBrowse === "all" ? "/" : `/?f=${encodeURIComponent(nextBrowse)}`
        );
        return;
      }
      syncWindowUrl(
        {
          browseMode: nextBrowse,
          sortOverride,
          searchQuery,
          filters: nextFilters,
        },
        { push: true }
      );
    },
    [router, pathname, sortOverride, searchQuery, filters]
  );

  const selectFacetExclusive = useCallback(
    (key, value) => {
      if (key === "alternativeTo") {
        router.push(value ? getAlternativePath(value) : "/alternatives");
        return;
      }
      if (pathname !== "/") {
        const query = buildCatalogSearchParams({
          pathname: "/",
          filters: { ...EMPTY_FILTERS, [key]: value },
        });
        router.push(query ? `/?${query}` : "/");
        return;
      }
      const nextFilters = { ...EMPTY_FILTERS, [key]: value };
      setBrowseModeState("all");
      setFiltersState(nextFilters);
      syncWindowUrl(
        {
          browseMode: "all",
          sortOverride,
          searchQuery,
          filters: nextFilters,
        },
        { push: true }
      );
    },
    [router, pathname, sortOverride, searchQuery]
  );

  const setSearchQuery = useCallback(
    (nextQuery) => {
      setSearchQueryState(nextQuery);
      const nextSortOverride =
        !String(nextQuery || "").trim() && sortOverride === "best_match"
          ? null
          : sortOverride;
      if (nextSortOverride !== sortOverride) {
        setSortOverrideState(nextSortOverride);
      }
      syncWindowUrl({
        browseMode,
        sortOverride: nextSortOverride,
        searchQuery: nextQuery,
        filters,
      });
    },
    [browseMode, sortOverride, filters]
  );

  const setFilter = useCallback(
    (key, value) => {
      if (key === "alternativeTo") {
        router.push(value ? getAlternativePath(value) : "/alternatives");
        return;
      }
      setFiltersState((prev) => {
        const next = { ...prev, [key]: value };
        if (key === "area" && value !== prev.area) {
          next.subarea = "";
        }
        syncWindowUrl({
          browseMode,
          sortOverride,
          searchQuery,
          filters: next,
        });
        return next;
      });
    },
    [router, browseMode, sortOverride, searchQuery]
  );

  const clearFilters = useCallback(
    ({ preserveArea = false } = {}) => {
      setFiltersState((prev) => {
        const next = preserveArea
          ? { ...EMPTY_FILTERS, area: prev.area }
          : EMPTY_FILTERS;
        syncWindowUrl({
          browseMode,
          sortOverride,
          searchQuery,
          filters: next,
        });
        return next;
      });
    },
    [browseMode, sortOverride, searchQuery]
  );

  const resetView = useCallback(() => {
    setFiltersState(EMPTY_FILTERS);
    setSearchQueryState("");
    setBrowseModeState("all");
    setSortOverrideState(null);
    syncWindowUrl({
      browseMode: "all",
      sortOverride: null,
      searchQuery: "",
      filters: EMPTY_FILTERS,
    });
  }, []);

  const activeFilterCount = useMemo(() => {
    return Object.entries(filters).filter(([key, val]) => {
      if (key === "area" && routeMode === "area") return false;
      return Boolean(val);
    }).length;
  }, [filters, routeMode]);

  const toggleSaved = useCallback((repoName) => {
    if (!repoName) return;
    const current = savedStore.getSnapshot();
    const next = { ...current };
    if (next[repoName]) {
      delete next[repoName];
    } else {
      next[repoName] = Date.now();
    }
    savedStore.setSnapshot(next);
  }, []);

  const isSaved = useCallback(
    (repoName) => Boolean(savedMap[repoName]),
    [savedMap]
  );

  const updateSettings = useCallback((patch) => {
    const current = { ...DEFAULT_SETTINGS, ...settingsStore.getSnapshot() };
    settingsStore.setSnapshot({ ...current, ...patch });
  }, []);

  const resetSettings = useCallback(() => {
    settingsStore.setSnapshot(DEFAULT_SETTINGS);
    setTheme("light");
    setSortOverrideState(null);
  }, [setTheme]);

  const catalogFilterState = useMemo(
    () => ({
      hideAi: settings.hideAi,
      effectiveArea,
      browseMode: effectiveBrowse,
      filters,
      searchQuery,
      referenceNowMs,
      savedMap,
    }),
    [
      settings.hideAi,
      effectiveArea,
      effectiveBrowse,
      filters,
      searchQuery,
      referenceNowMs,
      savedMap,
    ]
  );

  const filteredRepos = useMemo(() => {
    const matched = filterRepos(repos, catalogFilterState);
    return sortRepos(matched, effectiveSort, {
      searchQuery,
      referenceNowMs,
      savedMap,
    });
  }, [
    repos,
    catalogFilterState,
    effectiveSort,
    searchQuery,
    referenceNowMs,
    savedMap,
  ]);

  const facetOptions = useMemo(
    () => computeContextualFacets(repos, catalogFilterState),
    [repos, catalogFilterState]
  );

  const globalAreas = useMemo(
    () => computeAreaCounts(repos, { hideAi: settings.hideAi }),
    [repos, settings.hideAi]
  );

  const alternativesCatalog = useMemo(
    () => buildAlternativesCatalog(repos, { hideAi: settings.hideAi }),
    [repos, settings.hideAi]
  );

  const browseCounts = useMemo(
    () =>
      computeBrowseCounts(repos, {
        hideAi: settings.hideAi,
        savedMap,
        referenceNowMs,
      }),
    [repos, settings.hideAi, savedMap, referenceNowMs]
  );

  const value = useMemo(
    () => ({
      repos,
      mentions,
      filteredRepos,
      totalRepos,
      syncedAt,
      referenceNowMs,
      loading,
      error,
      retryLoad,
      theme,
      setTheme,
      settings,
      updateSettings,
      resetSettings,
      pathname,
      routeMode,
      browseMode,
      effectiveBrowse,
      effectiveArea,
      setBrowseMode,
      browseCounts,
      searchQuery,
      setSearchQuery,
      sortBy: effectiveSort,
      sortOverride,
      availableSortOptions,
      setSortBy,
      filters,
      setFilter,
      selectFacetExclusive,
      clearFilters,
      resetView,
      activeFilterCount,
      facetOptions,
      globalAreas,
      alternativesCatalog,
      filtersOpen,
      setFiltersOpen,
      leftDrawerOpen,
      setLeftDrawerOpen,
      settingsOpen,
      setSettingsOpen,
      newsletterOpen,
      setNewsletterOpen,
      authOpen,
      setAuthOpen,
      submitRepoOpen,
      setSubmitRepoOpen,
      savedMap,
      toggleSaved,
      isSaved,
    }),
    [
      repos,
      mentions,
      filteredRepos,
      totalRepos,
      syncedAt,
      referenceNowMs,
      loading,
      error,
      retryLoad,
      theme,
      setTheme,
      settings,
      updateSettings,
      resetSettings,
      pathname,
      routeMode,
      browseMode,
      effectiveBrowse,
      effectiveArea,
      setBrowseMode,
      browseCounts,
      searchQuery,
      setSearchQuery,
      effectiveSort,
      sortOverride,
      availableSortOptions,
      setSortBy,
      filters,
      setFilter,
      selectFacetExclusive,
      clearFilters,
      resetView,
      activeFilterCount,
      facetOptions,
      globalAreas,
      alternativesCatalog,
      filtersOpen,
      leftDrawerOpen,
      settingsOpen,
      newsletterOpen,
      authOpen,
      submitRepoOpen,
      savedMap,
      toggleSaved,
      isSaved,
    ]
  );

  return (
    <RepoContext.Provider value={value}>
      <Suspense fallback={null}>
        <PathnameSync onPathnameChange={handlePathnameChange} />
      </Suspense>
      {children}
    </RepoContext.Provider>
  );
}

export function useRepos() {
  const ctx = useContext(RepoContext);
  if (!ctx) {
    throw new Error("useRepos must be used within a RepoProvider");
  }
  return ctx;
}
