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
  LICENSE_BUCKETS,
  loadLocalRepos,
  loadReposOrSync,
  normalizeRepo,
  triggerSyncApi,
} from "@/lib/repos";

const SAVED_KEY = "githunt:saved:v1";
const SUBMITTED_KEY = "githunt:submitted:v1";

const EMPTY_OBJ = {};
const EMPTY_ARR = [];

const EMPTY_FILTERS = {
  areas: [],
  subareas: [],
  forms: [],
  platforms: [],
  worksWith: [],
  licenses: [],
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
const submittedStore = createLocalStorageStore(
  SUBMITTED_KEY,
  EMPTY_ARR,
  Array.isArray
);

const RepoContext = createContext(null);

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
  const nextHref = `${url.pathname}${url.search}${url.hash}`;
  window.history.pushState(null, "", nextHref);
}

function collectFacetCounts(items, extractor) {
  const map = new Map();
  for (const item of items) {
    const values = extractor(item);
    for (const val of values) {
      if (!val) continue;
      map.set(val, (map.get(val) || 0) + 1);
    }
  }
  return Array.from(map.entries())
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

export function RepoProvider({ children }) {
  const [baseRepos, setBaseRepos] = useState([]);
  const [totalRepos, setTotalRepos] = useState(0);
  const [syncedAt, setSyncedAt] = useState(null);
  const [referenceNowMs, setReferenceNowMs] = useState(() =>
    Date.parse("2026-12-17T00:00:00Z")
  );
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [syncError, setSyncError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("worth");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [alternativeFilter, setAlternativeFilter] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activePageSlug, setActivePageSlug] = useState(null);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);

  const savedMap = useSyncExternalStore(
    savedStore.subscribe,
    savedStore.getSnapshot,
    savedStore.getServerSnapshot
  );

  const submittedRepos = useSyncExternalStore(
    submittedStore.subscribe,
    submittedStore.getSnapshot,
    submittedStore.getServerSnapshot
  );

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
        setBaseRepos(loadedRepos);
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
        setBaseRepos(normalized);
        setTotalRepos(syncResult.count || normalized.length);
        setSyncedAt(syncResult.synced_at || null);
      } else {
        const refreshed = await loadLocalRepos();
        setBaseRepos(refreshed.repos);
        setTotalRepos(
          refreshed.total || syncResult.count || refreshed.repos.length
        );
        setSyncedAt(syncResult.synced_at || refreshed.syncedAt || null);
      }
      setError(null);
    } catch (err) {
      setSyncError(err?.message || "Failed to sync repositories from starwire.");
    } finally {
      setSyncing(false);
    }
  }, []);

  const repos = useMemo(() => {
    if (submittedRepos.length === 0) return baseRepos;
    const seen = new Set(baseRepos.map((r) => r.repo.toLowerCase()));
    const extras = submittedRepos
      .map(normalizeRepo)
      .filter((r) => r.repo && !seen.has(r.repo.toLowerCase()));
    return [...extras, ...baseRepos];
  }, [baseRepos, submittedRepos]);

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

  const openRepo = useCallback((repoOrSlug) => {
    const slug =
      typeof repoOrSlug === "string" ? repoOrSlug : repoOrSlug?.repo || null;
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

  const closeRepo = useCallback(() => {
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

  const toggleFilter = useCallback((group, value) => {
    setFilters((prev) => {
      const list = prev[group] || [];
      const exists = list.includes(value);
      return {
        ...prev,
        [group]: exists ? list.filter((v) => v !== value) : [...list, value],
      };
    });
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
    setAlternativeFilter(null);
  }, []);

  const activeFilterCount = useMemo(() => {
    return (
      filters.areas.length +
      filters.subareas.length +
      filters.forms.length +
      filters.platforms.length +
      filters.worksWith.length +
      filters.licenses.length +
      (alternativeFilter ? 1 : 0)
    );
  }, [filters, alternativeFilter]);

  const facetOptions = useMemo(() => {
    const areaCounts = collectFacetCounts(repos, (r) =>
      r.area ? [r.area] : []
    ).map((item) => {
      const meta = getAreaMeta(item.value);
      return {
        ...item,
        label: `${meta.emoji} ${meta.label}`,
        order: meta.order,
      };
    });
    areaCounts.sort((a, b) => a.order - b.order || b.count - a.count);

    const licenseMap = new Map(LICENSE_BUCKETS.map((bucket) => [bucket, 0]));
    for (const r of repos) {
      const bucket = getLicenseBucket(r.license);
      licenseMap.set(bucket, (licenseMap.get(bucket) || 0) + 1);
    }

    return {
      areas: areaCounts,
      subareas: collectFacetCounts(repos, (r) => (r.subarea ? [r.subarea] : [])),
      forms: collectFacetCounts(repos, (r) => r.forms || []),
      platforms: collectFacetCounts(repos, (r) => r.platforms || []),
      worksWith: collectFacetCounts(repos, (r) => r.worksWith || []),
      licenses: Array.from(licenseMap.entries()).map(([value, count]) => ({
        value,
        count,
      })),
    };
  }, [repos]);

  const areas = useMemo(
    () =>
      facetOptions.areas.map((item) => {
        const meta = getAreaMeta(item.value);
        return {
          slug: item.value,
          label: meta.label,
          emoji: meta.emoji,
          count: item.count,
        };
      }),
    [facetOptions.areas]
  );

  const submitRepo = useCallback(
    ({ repo, description, area, language }) => {
      const cleanRepo = String(repo || "")
        .trim()
        .replace(/^https?:\/\/github\.com\//i, "")
        .replace(/\.git$/i, "")
        .replace(/^\/+|\/+$/g, "");
      if (!cleanRepo.includes("/")) {
        return { ok: false, error: "Enter repository as owner/repo." };
      }

      const today = new Date().toISOString().slice(0, 10);
      const record = normalizeRepo({
        repo: cleanRepo,
        line: String(description || "").trim(),
        description: String(description || "").trim(),
        stars: 0,
        starsThisWeek: 0,
        forks: 0,
        language: language || null,
        license: null,
        area: area || "dev",
        subarea: "community",
        forms: [],
        platforms: [],
        worksWith: [],
        tags: [],
        alternativeTo: [],
        topics: [],
        firstSeen: today,
        createdAt: new Date().toISOString(),
        pushedAt: new Date().toISOString(),
        picks: 1,
      });

      const current = submittedStore.getSnapshot();
      const filtered = current.filter(
        (item) => item.repo.toLowerCase() !== cleanRepo.toLowerCase()
      );
      submittedStore.setSnapshot([record, ...filtered]);
      openRepo(record);
      return { ok: true, repo: record };
    },
    [openRepo]
  );

  const value = useMemo(
    () => ({
      repos,
      totalRepos,
      syncedAt,
      referenceNowMs,
      areas,
      facetOptions,
      loading,
      syncing,
      error,
      syncError,
      syncRepos,
      searchQuery,
      setSearchQuery,
      sortBy,
      setSortBy,
      filters,
      setFilters,
      toggleFilter,
      clearFilters,
      activeFilterCount,
      alternativeFilter,
      setAlternativeFilter,
      filtersOpen,
      setFiltersOpen,
      savedMap,
      toggleSaved,
      isSaved,
      submitRepo,
      selectedRepo,
      openRepo,
      closeRepo,
      submitModalOpen,
      setSubmitModalOpen,
    }),
    [
      repos,
      totalRepos,
      syncedAt,
      referenceNowMs,
      areas,
      facetOptions,
      loading,
      syncing,
      error,
      syncError,
      syncRepos,
      searchQuery,
      sortBy,
      filters,
      toggleFilter,
      clearFilters,
      activeFilterCount,
      alternativeFilter,
      filtersOpen,
      savedMap,
      toggleSaved,
      isSaved,
      submitRepo,
      selectedRepo,
      openRepo,
      closeRepo,
      submitModalOpen,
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
