"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

export const SEARCH_PROMPT_EXAMPLES = [
  "offline website builder",
  "Figma replacement that runs locally",
  "self-hosted Notion alternative",
  "open-source Slack for teams",
  "local password manager",
  "self-hosted Google Analytics",
  "free Loom screen recorder",
  "local ChatGPT desktop app",
  "open-source Jira tracker",
  "self-hosted Airtable database",
];

function subscribeReducedMotion(callback) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return true;
}

export default function RotatingSearchPlaceholder({
  visible = true,
  className = "",
}) {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const [state, setState] = useState({
    phraseIndex: 0,
    charCount: SEARCH_PROMPT_EXAMPLES[0].length,
    deleting: false,
  });

  useEffect(() => {
    if (!visible || reducedMotion) return undefined;

    const currentPhrase = SEARCH_PROMPT_EXAMPLES[state.phraseIndex];
    let delay = state.deleting ? 28 : 48;

    if (!state.deleting && state.charCount === currentPhrase.length) {
      delay = 2200;
    } else if (state.deleting && state.charCount === 0) {
      delay = 280;
    }

    const timer = window.setTimeout(() => {
      setState((prev) => {
        const phrase = SEARCH_PROMPT_EXAMPLES[prev.phraseIndex];
        if (!prev.deleting) {
          if (prev.charCount < phrase.length) {
            return { ...prev, charCount: prev.charCount + 1 };
          }
          return { ...prev, deleting: true };
        }
        if (prev.charCount > 0) {
          return { ...prev, charCount: prev.charCount - 1 };
        }
        return {
          phraseIndex: (prev.phraseIndex + 1) % SEARCH_PROMPT_EXAMPLES.length,
          charCount: 0,
          deleting: false,
        };
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [visible, reducedMotion, state]);

  if (!visible) return null;

  const displayPhrase = reducedMotion
    ? SEARCH_PROMPT_EXAMPLES[0]
    : SEARCH_PROMPT_EXAMPLES[state.phraseIndex].slice(0, state.charCount);

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none flex min-w-0 items-center truncate text-left font-normal text-[#6b7280] select-none dark:text-[#9ca3af] ${className}`}
    >
      <span className="shrink-0">Try&nbsp;</span>
      <span className="truncate text-[#4b5563] dark:text-[#d1d5db]">
        &ldquo;{displayPhrase}&rdquo;
      </span>
      {!reducedMotion && (
        <span className="ml-0.5 inline-block h-[1.1em] w-[1.5px] shrink-0 bg-[#15803d]/70 group-focus-within/search:opacity-0 dark:bg-emerald-400/70" />
      )}
    </span>
  );
}
