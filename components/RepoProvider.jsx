"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  getAreaMeta,
  getLicenseBucket,
  getSetupEffort,
  LICENSE_BUCKETS,
  loadLocalRepos,
  loadReposOrSync,
  normalizeRepo,
  SETUP_EFFORTS,
  triggerSyncApi,
} from "@/lib/repos";

const SAVED_KEY = "githunt:saved:v1";
const THEME_KEY = "githunt:theme:v1";
const SETTINGS_KEY = "githunt:settings:v1";

const EMPTY_OBJ = {};

export const DEFAULT_SETTINGS = {
  sidebarShows: "areas",
  hideAi: false,
  defaultSort: "worth",
  showTopics: true,
  showStarsGained: true,
  showPicksCount: true,
  showGithubListCard: true,
  showDiscoveryCards: true,
};

export const EMPTY_FILTERS = {
  form: "",
  platform: "",
  worksWith: "",
  theme: "",
  license: "",
  setup: "",
  language: "",
  area: "",
  subarea: "",
  alternativeTo: "",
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

function collectCounts(items, extractor) {
  const map = new Map();
  for (const item of items) {
    for (const val of extractor(item)) {
      if (!val) continue;
      map.set(val, (map.get(val) || 0) + 1);
    }
  }
  return Array.from(map.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

function readPageParamFromLocation() {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const page = params.get("page");
  return page ? page.trim() : null;
}

function writePageParamToUrl(repoSlug) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (repoSlug) {
    url.searchParams.set("page", repoSlug);
  } else {
    url.searchParams.delete("page");
  }
  window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

const RepoContext = createContext(null);

export function RepoProvider({ children }) {
  const [repos, setRepos] = useState([]);
  const [totalRepos, setTotalRepos] = useState(0);
  const [syncedAt, setSyncedAt] = useState(null);
  const [referenceNowMs, setReferenceNowMs] = useState(() =>
    Date.parse("2026-12-17T00:00:00Z")
  );
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [syncError, setSyncError] = useState(null);

  const [browseMode, setBrowseMode] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOverride, setSortOverride] = useState(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newsletterOpen, setNewsletterOpen] = useState(false);

  const [previewRepo, setPreviewRepo] = useState(null);
  const [activePageSlug, setActivePageSlug] = useState(null);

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

  const sortBy = sortOverride || settings.defaultSort || "worth";

  const setSortBy = useCallback((nextSort) => {
    setSortOverride(nextSort);
  }, []);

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
    const syncFromUrl = () => {
      setActivePageSlug(readPageParamFromLocation());
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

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

  const selectedRepo = useMemo(() => {
    if (!activePageSlug) return null;
    const lower = activePageSlug.toLowerCase();
    const matched = repos.find((item) => item.repo.toLowerCase() === lower);
    if (matched) return matched;
    if (!loading && activePageSlug.includes("/")) {
      return normalizeRepo({ repo: activePageSlug });
    }
    return null;
  }, [activePageSlug, repos, loading]);

  const openPreview = useCallback((repo) => {
    if (!repo) return;
    setPreviewRepo(repo);
  }, []);

  const closePreview = useCallback(() => {
    setPreviewRepo(null);
  }, []);

  const openFullPage = useCallback((repoOrSlug) => {
    const slug =
      typeof repoOrSlug === "string" ? repoOrSlug : repoOrSlug?.repo || null;
    setPreviewRepo(null);
    if (!slug) {
      setActivePageSlug(null);
      writePageParamToUrl(null);
      return;
    }
    setActivePageSlug(slug);
    writePageParamToUrl(slug);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  const closeFullPage = useCallback(() => {
    setActivePageSlug(null);
    writePageParamToUrl(null);
  }, []);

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
    setSortOverride(null);
  }, [setTheme]);

  const setFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
  }, []);

  const activeFilterCount = useMemo(
    () => Object.values(filters).filter(Boolean).length,
    [filters]
  );

  const facetOptions = useMemo(() => {
    const areaCounts = collectCounts(repos, (r) => (r.area ? [r.area] : [])).map(
      (item) => {
        const meta = getAreaMeta(item.value);
        return {
          ...item,
          label: meta.label,
          emoji: meta.emoji,
          order: meta.order,
        };
      }
    );
    areaCounts.sort((a, b) => a.order - b.order || b.count - a.count);

    const licenseMap = new Map(LICENSE_BUCKETS.map((b) => [b, 0]));
    const setupMap = new Map(SETUP_EFFORTS.map((s) => [s, 0]));
    for (const r of repos) {
      const lb = getLicenseBucket(r.license);
      licenseMap.set(lb, (licenseMap.get(lb) || 0) + 1);
      const se = getSetupEffort(r);
      setupMap.set(se, (setupMap.get(se) || 0) + 1);
    }

    return {
      areas: areaCounts,
      forms: collectCounts(repos, (r) => r.forms || []),
      platforms: collectCounts(repos, (r) => r.platforms || []),
      worksWith: collectCounts(repos, (r) => r.worksWith || []),
      themes: collectCounts(repos, (r) => [
        ...(r.tags || []),
        ...(r.topics || []),
      ]).slice(0, 60),
      languages: collectCounts(repos, (r) =>
        r.language ? [r.language] : []
      ).slice(0, 40),
      licenses: Array.from(licenseMap.entries()).map(([value, count]) => ({
        value,
        count,
      })),
      setups: Array.from(setupMap.entries()).map(([value, count]) => ({
        value,
        count,
      })),
    };
  }, [repos]);

  const browseCounts = useMemo(() => {
    let trending = 0;
    let hiddenGems = 0;
    let newWeek = 0;
    let multiPicked = 0;
    let alternatives = 0;
    let collections = 0;

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;

    for (const r of repos) {
      if (r.starsThisWeek >= 50 || r.trending) trending += 1;
      if (r.stars < 1000 && r.starsThisWeek > 0) hiddenGems += 1;
      const seenTs = r.firstSeen ? Date.parse(r.firstSeen) : NaN;
      const createdTs = r.createdAt ? Date.parse(r.createdAt) : NaN;
      if (
        !Number.isNaN(seenTs) &&
        !Number.isNaN(createdTs) &&
        referenceNowMs - seenTs <= sevenDaysMs &&
        referenceNowMs - createdTs <= ninetyDaysMs
      ) {
        newWeek += 1;
      }
      if (r.picks > 1) multiPicked += 1;
      if ((r.alternativeTo || []).length > 0) alternatives += 1;
      if (r.stars >= 100 && r.picks > 1) collections += 1;
    }

    return {
      all: repos.length,
      trending,
      hidden_gems: hiddenGems,
      new_week: newWeek,
      multi_picked: multiPicked,
      alternatives,
      collections,
      saved: Object.keys(savedMap).length,
    };
  }, [repos, referenceNowMs, savedMap]);

  const value = useMemo(
    () => ({
      repos,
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
      browseMode,
      setBrowseMode,
      browseCounts,
      searchQuery,
      setSearchQuery,
      sortBy,
      setSortBy,
      filters,
      setFilter,
      clearFilters,
      activeFilterCount,
      filtersOpen,
      setFiltersOpen,
      leftDrawerOpen,
      setLeftDrawerOpen,
      settingsOpen,
      setSettingsOpen,
      newsletterOpen,
      setNewsletterOpen,
      facetOptions,
      savedMap,
      toggleSaved,
      isSaved,
      previewRepo,
      openPreview,
      closePreview,
      selectedRepo,
      openFullPage,
      closeFullPage,
    }),
    [
      repos,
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
      browseMode,
      browseCounts,
      searchQuery,
      sortBy,
      setSortBy,
      filters,
      setFilter,
      clearFilters,
      activeFilterCount,
      filtersOpen,
      leftDrawerOpen,
      settingsOpen,
      newsletterOpen,
      facetOptions,
      savedMap,
      toggleSaved,
      isSaved,
      previewRepo,
      openPreview,
      closePreview,
      selectedRepo,
      openFullPage,
      closeFullPage,
    ]
  );

  return <RepoContext.Provider value={value}>{children}</RepoContext.Provider>;
}

export function useRepos() {
  const ctx = useContext(RepoContext);
  if (!ctx) {
    throw new Error("useRepos must be used within a RepoProvider");
  }
  return ctx;
}
