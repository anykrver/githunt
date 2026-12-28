"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { copyToClipboard } from "@/lib/clipboard";

/**
 * Manage clipboard copy actions with automatic confirmation reset and cleanup.
 *
 * @param {number} [resetDelayMs=1800]
 */
export function useClipboard(resetDelayMs = 1800) {
  const [copiedKey, setCopiedKey] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const copy = useCallback(
    async (value, key = "default") => {
      const ok = await copyToClipboard(value);
      if (!ok) return false;
      setCopiedKey(key);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, resetDelayMs);
      return true;
    },
    [resetDelayMs]
  );

  return { copiedKey, copy };
}
