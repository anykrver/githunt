"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Subscribe safely to a CSS media query with SSR fallback support.
 *
 * @param {string} query
 * @param {boolean} [serverFallback=false]
 * @returns {boolean}
 */
export function useMediaQuery(query, serverFallback = false) {
  const subscribe = useCallback(
    (listener) => {
      if (typeof window === "undefined" || !window.matchMedia) return () => {};
      const mq = window.matchMedia(query);
      mq.addEventListener("change", listener);
      return () => mq.removeEventListener("change", listener);
    },
    [query]
  );

  const getSnapshot = useCallback(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return serverFallback;
    }
    return window.matchMedia(query).matches;
  }, [query, serverFallback]);

  const getServerSnapshot = useCallback(() => serverFallback, [serverFallback]);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
