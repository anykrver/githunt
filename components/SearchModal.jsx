"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CloseIcon, SearchIcon } from "@/components/Icons";
import Modal from "@/components/Modal";
import { useRepos } from "@/components/RepoProvider";
import SearchSuggestionList from "@/components/SearchSuggestionList";
import { getSearchSuggestions } from "@/lib/catalogEngine";
import { getScrollBehavior } from "@/lib/prefersReducedMotion";

export default function SearchModal({ onClose }) {
  const router = useRouter();
  const {
    pathname,
    repos,
    alternativesCatalog,
    searchQuery,
    setSearchQuery,
  } = useRepos();

  const [draft, setDraft] = useState(searchQuery || "");
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef(null);
  const listboxId = useId();
  const titleId = useId();

  const results = useMemo(
    () =>
      getSearchSuggestions({
        query: draft,
        repos,
        alternativesCatalog,
        altLimit: 4,
        repoLimit: 6,
        idPrefix: "modal",
        includeDefaultAlts: true,
        defaultAltLimit: 6,
      }),
    [draft, alternativesCatalog, repos]
  );

  const activeOption =
    activeIndex >= 0 && activeIndex < results.flat.length
      ? results.flat[activeIndex]
      : null;

  useEffect(() => {
    if (!activeOption) return;
    document
      .getElementById(activeOption.id)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeOption]);

  const applyFilter = (value) => {
    const trimmed = value.trim();
    onClose();
    if (pathname !== "/" && !pathname?.startsWith("/area/")) {
      router.push(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/");
      return;
    }
    setSearchQuery(trimmed);
    const feed = document.getElementById("catalog-feed");
    if (feed) {
      feed.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (activeOption) {
      onClose();
      router.push(activeOption.href);
      return;
    }
    applyFilter(draft);
  };

  const handleInputKeyDown = (event) => {
    if (results.flat.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev < results.flat.length - 1 ? prev + 1 : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : results.flat.length - 1));
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      labelledBy={titleId}
      align="top"
      initialFocusRef={inputRef}
      panelClassName="max-w-[600px] overflow-hidden"
    >
        <h2 id={titleId} className="sr-only">
          Search Githunt
        </h2>

        <form
          role="search"
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-b border-[#e5e7eb] px-3.5 dark:border-[#26292e]"
        >
          <SearchIcon
            size={17}
            className="shrink-0 text-[#6b7280] dark:text-[#9ca3af]"
          />
          <label htmlFor="modal-search-q" className="sr-only">
            Search open-source repositories and SaaS alternatives
          </label>
          <input
            ref={inputRef}
            id="modal-search-q"
            role="combobox"
            aria-expanded={results.flat.length > 0}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={activeOption ? activeOption.id : undefined}
            type="search"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setActiveIndex(-1);
            }}
            onKeyDown={handleInputKeyDown}
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder='Try "Figma replacement that runs locally"...'
            className="h-13 min-w-0 flex-1 appearance-none bg-transparent text-sm font-medium text-[#111827] outline-none placeholder:font-normal placeholder:text-[#6b7280] [&::-webkit-search-cancel-button]:hidden dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af]"
          />
          {draft && (
            <button
              type="button"
              onClick={() => {
                setDraft("");
                setActiveIndex(-1);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#4b5563] hover:bg-[#f4f5f6] hover:text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6] dark:focus-visible:outline-emerald-400"
            >
              <CloseIcon size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-7 items-center rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-2 py-1 font-mono text-[11px] leading-none text-[#4b5563] transition-colors hover:text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6] dark:focus-visible:outline-emerald-400"
          >
            <span aria-hidden="true">Esc</span>
            <span className="sr-only">Close search</span>
          </button>
        </form>

        <SearchSuggestionList
          listboxId={listboxId}
          ariaLabel="Search results"
          suggestions={results}
          activeIndex={activeIndex}
          onHoverIndex={setActiveIndex}
          onSelectOption={(item) => {
            onClose();
            router.push(item.href);
          }}
          altHeading={
            results.isEmpty ? "Popular alternatives" : "Alternatives to"
          }
          emptyMessage={
            !results.isEmpty
              ? "No instant matches. Press Enter to filter the full directory."
              : null
          }
          className="max-h-[min(380px,60svh)] py-2"
        />

        {draft.trim() && (
          <div className="flex items-center justify-between border-t border-[#e5e7eb] bg-[#f9fafb] px-3.5 py-2 text-xs text-[#6b7280] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
            <button
              type="button"
              onClick={() => applyFilter(draft)}
              className="rounded font-medium text-[#15803d] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:text-emerald-400 dark:focus-visible:outline-emerald-400"
            >
              Filter directory for &ldquo;{draft.trim()}&rdquo; →
            </button>
            <span className="hidden font-mono text-[10px] sm:inline">
              ↑↓ · Enter · Esc
            </span>
          </div>
        )}
    </Modal>
  );
}
