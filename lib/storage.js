/**
 * Centralized browser localStorage keys used across Githunt.
 * Keep in sync with the disclosures in app/privacy/page.js.
 */
export const STORAGE_KEYS = {
  saved: "githunt:saved:v1",
  theme: "githunt:theme:v1",
  settings: "githunt:settings:v1",
  newsletterEmail: "githunt:newsletter_email",
  submittedRepos: "githunt:submitted_repos:v1",
};

/**
 * Create a React useSyncExternalStore-compatible localStorage store with
 * cross-tab sync, JSON validation, and cached snapshot identity.
 *
 * @template T
 * @param {string} key
 * @param {T} fallbackValue
 * @param {(value: unknown) => boolean} [isValid]
 */
export function createLocalStorageStore(
  key,
  fallbackValue,
  isValid = (value) => value !== undefined && value !== null
) {
  const listeners = new Set();
  /** @type {string | null | undefined} */
  let cachedRaw = undefined;
  /** @type {T} */
  let cachedSnapshot = fallbackValue;

  const notify = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  /**
   * @param {() => void} listener
   */
  const subscribe = (listener) => {
    if (typeof window === "undefined") return () => {};
    listeners.add(listener);
    const onStorage = (event) => {
      if (!event.key || event.key === key) {
        cachedRaw = undefined;
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  /** @returns {T} */
  const getSnapshot = () => {
    if (typeof window === "undefined") return fallbackValue;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === cachedRaw) return cachedSnapshot;
      cachedRaw = raw;
      if (raw === null) {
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

  /** @returns {T} */
  const getServerSnapshot = () => fallbackValue;

  /** @param {T} nextValue */
  const setSnapshot = (nextValue) => {
    try {
      const serialized = JSON.stringify(nextValue);
      window.localStorage.setItem(key, serialized);
      cachedRaw = serialized;
      cachedSnapshot = nextValue;
    } catch {
      cachedSnapshot = nextValue;
    }
    notify();
  };

  return { subscribe, getSnapshot, getServerSnapshot, setSnapshot };
}

/**
 * Create a string-backed localStorage store for plain string values
 * (such as theme preferences or email addresses).
 *
 * @param {string} key
 * @param {string} fallbackValue
 * @param {(value: string) => boolean} [isValid]
 */
export function createStringStorageStore(
  key,
  fallbackValue = "",
  isValid = () => true
) {
  const listeners = new Set();

  /** @param {() => void} listener */
  const subscribe = (listener) => {
    if (typeof window === "undefined") return () => {};
    listeners.add(listener);
    const onStorage = (event) => {
      if (!event.key || event.key === key) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  };

  const getSnapshot = () => {
    if (typeof window === "undefined") return fallbackValue;
    try {
      const value = window.localStorage.getItem(key);
      if (value !== null && isValid(value)) return value;
    } catch {
      // ignore storage read errors
    }
    return fallbackValue;
  };

  const getServerSnapshot = () => fallbackValue;

  /** @param {string} nextValue */
  const setSnapshot = (nextValue) => {
    try {
      window.localStorage.setItem(key, nextValue);
    } catch {
      // ignore storage write errors
    }
    for (const listener of listeners) {
      listener();
    }
  };

  return { subscribe, getSnapshot, getServerSnapshot, setSnapshot };
}

/**
 * Read a JSON value from localStorage safely, returning fallback on error.
 *
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
export function readLocalStorageJson(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Write a JSON value to localStorage safely.
 *
 * @param {string} key
 * @param {unknown} value
 * @returns {boolean}
 */
export function writeLocalStorageJson(key, value) {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
