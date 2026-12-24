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
import {
  getAlternativePath,
  getRepoPath,
  loadLocalRepos,
  loadReposOrSync,
  normalizeRepo,
  triggerSyncApi,
} from "@/lib/repos";
import { buildCatalogSearchParams, parseCatalogUrlState } from "@/lib/urlState";

export { EMPTY_FILTERS };

const SAVED_KEY = "githunt:saved:v1";
const THEME_KEY = "githunt:theme:v1";
const SETTINGS_KEY = "githunt:settings:v1";

const EMPTY_OBJ = {};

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

function createLocalStorageStore(key, fallbackValue, isValid) {
  const listeners = new Set();
  let cachedRaw = undefined;
  let cachedSnapshot = fallbackValue;

  const subscribe = (listener) => {
    listeners.add(listener);
    const onStorage = (event) => {
      if (event.key === key) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  const getSnapshot = () => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === cachedRaw) return cachedSnapshot;
      cachedRaw = raw;
      if (!raw) {
        cachedSnapshot = fallbackValue;
        return cachedSnapshot;
      }
      const parsed = JSON.parse(raw);
      cachedSnapshot = isValid(parsed) ? parsed : fallbackValue;
      return cachedSnapshot;
    } catch {
      return fallbackValue;
    }
  };

  const getServerSnapshot = () => fallbackValue;

  const setSnapshot = (nextValue) => {
    try {
      const serialized = JSON.stringify(nextValue);
      window.localStorage.setItem(key, serialized);
      cachedRaw = serialized;
      cachedSnapshot = nextValue;
    } catch {
      cachedSnapshot = nextValue;
    }
    for (const listener of listeners) {
      listener();
    }
  };

  return { subscribe, getSnapshot, getServerSnapshot, setSnapshot };
}

const isPlainObject = (val) =>
  Boolean(val) && typeof val === "object" && !Array.isArray(val);

const savedStore = createLocalStorageStore(SAVED_KEY, EMPTY_OBJ, isPlainObject);
const settingsStore = createLocalStorageStore(
  SETTINGS_KEY,
  DEFAULT_SETTINGS,
  isPlainObject
);

const themeListeners = new Set();
function subscribeTheme(listener) {
  themeListeners.add(listener);
  const onStorage = (e) => {
    if (e.key === THEME_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    themeListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
function getThemeSnapshot() {
  try {
    const val = window.localStorage.getItem(THEME_KEY);
    if (val === "light" || val === "dark" || val === "system") return val;
  } catch {
    // ignore
  }
  return "light";
}
function getThemeServerSnapshot() {
  return "light";
}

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
  const router = useRouter();

  const [repos, setRepos] = useState([]);
  const [totalRepos, setTotalRepos] = useState(0);
  const [syncedAt, setSyncedAt] = useState(null);
  const [referenceNowMs, setReferenceNowMs] = useState(() =>
    Date.parse("2026-12-22T00:00:00Z")
  );
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [syncError, setSyncError] = useState(null);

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
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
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
    try {
      window.localStorage.setItem(THEME_KEY, nextTheme);
    } catch {
      // ignore
    }
    for (const listener of themeListeners) listener();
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

  useEffect(() => {
    const controller = new AbortController();

    loadReposOrSync(controller.signal)
      .then(({ repos: loadedRepos, total, syncedAt: loadedSyncedAt }) => {
        setRepos(loadedRepos);
        setTotalRepos(total);
        setSyncedAt(loadedSyncedAt);
        setReferenceNowMs(Date.now());
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setError(
          err?.message || "Failed to load repositories from /data/repos.json."
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const syncRepos = useCallback(async () => {
    setSyncing(true);
    setSyncError(null);
    try {
      const syncResult = await triggerSyncApi();
      if (syncResult.persisted === false && Array.isArray(syncResult.repos)) {
        const normalized = syncResult.repos.map(normalizeRepo);
        setRepos(normalized);
        setTotalRepos(syncResult.count || normalized.length);
        setSyncedAt(syncResult.synced_at || null);
      } else {
        const refreshed = await loadLocalRepos();
        setRepos(refreshed.repos);
        setTotalRepos(
          refreshed.total || syncResult.count || refreshed.repos.length
        );
        setSyncedAt(syncResult.synced_at || refreshed.syncedAt || null);
      }
      setReferenceNowMs(Date.now());
      setError(null);
    } catch (err) {
      setSyncError(err?.message || "Failed to sync repositories.");
    } finally {
      setSyncing(false);
    }
  }, []);

  const routeMode = useMemo(() => {
    if (pathname === "/trending") return "trending";
    if (pathname.startsWith("/alternatives")) return "alternatives";
    if (pathname.startsWith("/area/")) return "area";
    return "all";
  }, [pathname]);

  const effectiveBrowse =
    routeMode === "trending"
      ? "trending"
      : routeMode === "alternatives"
        ? "alternatives"
        : browseMode;

  const effectiveArea = useMemo(() => {
    if (routeMode === "area") {
      return decodeURIComponent(pathname.slice("/area/".length)).toLowerCase();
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
    (nextBrowse) => {
      if (nextBrowse === "alternatives") {
        router.push("/alternatives");
        return;
      }
      if (nextBrowse === "trending" && pathname !== "/trending") {
        router.push("/trending");
        return;
      }
      setBrowseModeState(nextBrowse);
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
          filters,
        },
        { push: true }
      );
    },
    [router, pathname, sortOverride, searchQuery, filters]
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
      filteredRepos,
      totalRepos,
      syncedAt,
      referenceNowMs,
      loading,
      syncing,
      error,
      syncError,
      syncRepos,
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
      filteredRepos,
      totalRepos,
      syncedAt,
      referenceNowMs,
      loading,
      syncing,
      error,
      syncError,
      syncRepos,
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
        <PathnameSync onPathnameChange={setPathname} />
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
