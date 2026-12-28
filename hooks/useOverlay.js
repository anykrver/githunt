"use client";

import { useEffect } from "react";

/**
 * Invoke a callback when the Escape key is pressed while active.
 *
 * @param {boolean} active
 * @param {(event: KeyboardEvent) => void} onEscape
 */
export function useEscapeKey(active, onEscape) {
  useEffect(() => {
    if (!active) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onEscape(event);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [active, onEscape]);
}

/**
 * Invoke a callback when pointer interactions happen outside the referenced element.
 *
 * @param {boolean} active
 * @param {import("react").RefObject<HTMLElement | null>} ref
 * @param {(event: Event) => void} onOutside
 * @param {"mousedown" | "pointerdown"} [eventName="mousedown"]
 */
export function useClickOutside(
  active,
  ref,
  onOutside,
  eventName = "mousedown"
) {
  useEffect(() => {
    if (!active) return undefined;
    const handlePointer = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        onOutside(event);
      }
    };
    document.addEventListener(eventName, handlePointer);
    return () => document.removeEventListener(eventName, handlePointer);
  }, [active, ref, onOutside, eventName]);
}
