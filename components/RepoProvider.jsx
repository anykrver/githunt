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
  calculateHeat,
  getAreaMeta,
  loadLocalRepos,
  loadReposOrSync,
  normalizeRepo,
  triggerSyncApi,
} from "@/lib/repos";

const UPVOTES_KEY = "githunt:upvotes:v1";
const COMMENTS_KEY = "githunt:comments:v1";
const SUBMITTED_KEY = "githunt:submitted:v1";

const EMPTY_OBJ = {};
const EMPTY_ARR = [];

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

const upvotesStore = createLocalStorageStore(
  UPVOTES_KEY,
  EMPTY_OBJ,
  isPlainObject
);
const commentsStore = createLocalStorageStore(
  COMMENTS_KEY,
  EMPTY_OBJ,
  isPlainObject
);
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

function writePageParamToUrl(repoSlug, replace = false) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (repoSlug) {
    url.searchParams.set("page", repoSlug);
  } else {
    url.searchParams.delete("page");
  }
  const nextHref = `${url.pathname}${url.search}${url.hash}`;
  if (replace) {
    window.history.replaceState(null, "", nextHref);
  } else {
    window.history.pushState(null, "", nextHref);
  }
}

export function RepoProvider({ children }) {
  const [baseRepos, setBaseRepos] = useState([]);
  const [totalRepos, setTotalRepos] = useState(0);
  const [syncedAt, setSyncedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(null);
  const [syncError, setSyncError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("worth");
  const [activeSubarea, setActiveSubarea] = useState(null);
  const [activePageSlug, setActivePageSlug] = useState(null);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);

  const upvotes = useSyncExternalStore(
    upvotesStore.subscribe,
    upvotesStore.getSnapshot,
    upvotesStore.getServerSnapshot
  );

  const commentsByRepo = useSyncExternalStore(
    commentsStore.subscribe,
    commentsStore.getSnapshot,
    commentsStore.getServerSnapshot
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
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setError(err?.message || "Failed to load repositories from /data/repos.json.");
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
        setBaseRepos(syncResult.repos);
        setTotalRepos(syncResult.count || syncResult.repos.length);
        setSyncedAt(syncResult.synced_at || null);
      } else {
        const refreshed = await loadLocalRepos();
        setBaseRepos(refreshed.repos);
        setTotalRepos(
          refreshed.total || syncResult.count || refreshed.repos.length
        );
        setSyncedAt(refreshed.syncedAt || syncResult.synced_at || null);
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
  }, []);

  const closeRepo = useCallback(() => {
    setActivePageSlug(null);
    writePageParamToUrl(null);
  }, []);

  const setSelectedRepo = useCallback(
    (repoOrNull) => {
      if (!repoOrNull) {
        closeRepo();
      } else {
        openRepo(repoOrNull);
      }
    },
    [closeRepo, openRepo]
  );

  const toggleUpvote = useCallback((repoName) => {
    if (!repoName) return;
    const current = upvotesStore.getSnapshot();
    const next = { ...current };
    if (next[repoName]) {
      delete next[repoName];
    } else {
      next[repoName] = true;
    }
    upvotesStore.setSnapshot(next);
  }, []);

  const isUpvoted = useCallback(
    (repoName) => Boolean(upvotes[repoName]),
    [upvotes]
  );

  const addComment = useCallback((repoName, text) => {
    const trimmed = String(text || "").trim();
    if (!repoName || !trimmed) return;
    const current = commentsStore.getSnapshot();
    const existing = Array.isArray(current[repoName]) ? current[repoName] : [];
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    commentsStore.setSnapshot({
      ...current,
      [repoName]: [entry, ...existing],
    });
  }, []);

  const deleteComment = useCallback((repoName, commentId) => {
    if (!repoName || !commentId) return;
    const current = commentsStore.getSnapshot();
    const existing = Array.isArray(current[repoName]) ? current[repoName] : [];
    commentsStore.setSnapshot({
      ...current,
      [repoName]: existing.filter((item) => item.id !== commentId),
    });
  }, []);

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
        description: String(description || "").trim(),
        stars: 0,
        stars_week: 0,
        forks: 0,
        language: language || null,
        license: null,
        area: area || "dev",
        subarea: "community",
        topics: [],
        picked_at: today,
        pushed_at: new Date().toISOString(),
        picks: 1,
        heat: calculateHeat(0, 0),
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

  const areas = useMemo(() => {
    const counts = new Map();
    for (const item of repos) {
      if (!item.area) continue;
      counts.set(item.area, (counts.get(item.area) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([slug, count]) => {
        const meta = getAreaMeta(slug);
        return {
          slug,
          label: meta.label,
          emoji: meta.emoji,
          order: meta.order,
          count,
        };
      })
      .sort((a, b) => a.order - b.order || b.count - a.count);
  }, [repos]);

  const value = useMemo(
    () => ({
      repos,
      totalRepos,
      syncedAt,
      areas,
      loading,
      syncing,
      error,
      syncError,
      syncRepos,
      searchQuery,
      setSearchQuery,
      sortBy,
      setSortBy,
      activeSubarea,
      setActiveSubarea,
      upvotes,
      toggleUpvote,
      isUpvoted,
      commentsByRepo,
      addComment,
      deleteComment,
      submitRepo,
      selectedRepo,
      setSelectedRepo,
      openRepo,
      closeRepo,
      submitModalOpen,
      setSubmitModalOpen,
    }),
    [
      repos,
      totalRepos,
      syncedAt,
      areas,
      loading,
      syncing,
      error,
      syncError,
      syncRepos,
      searchQuery,
      sortBy,
      activeSubarea,
      upvotes,
      toggleUpvote,
      isUpvoted,
      commentsByRepo,
      addComment,
      deleteComment,
      submitRepo,
      selectedRepo,
      setSelectedRepo,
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
