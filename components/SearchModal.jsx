"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { BrandLogo, hasBrandLogo } from "@/components/BrandLogos";
import {
  ArrowRightIcon,
  CloseIcon,
  SearchIcon,
  StarIcon,
  SwapIcon,
} from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  formatCompactNumber,
  getAlternativePath,
  getRepoPath,
  splitRepoName,
} from "@/lib/repos";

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

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevActive = document.activeElement;
    document.body.style.overflow = "hidden";
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      if (prevActive && typeof prevActive.focus === "function") {
        prevActive.focus();
      }
    };
  }, [onClose]);

  const results = useMemo(() => {
    const trimmed = draft.trim().toLowerCase();
    if (!trimmed) {
      const quickAlts = alternativesCatalog.slice(0, 6).map((item) => ({
        kind: "alternative",
        id: `modal-alt-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        label: item.name,
        meta: `${item.count || 0} ${item.count === 1 ? "repo" : "repos"}`,
        href: getAlternativePath(item.name),
      }));
      return { alternatives: quickAlts, repos: [], flat: quickAlts, isEmpty: true };
    }

    const matchingAlts = alternativesCatalog
      .filter((item) => item?.name?.toLowerCase().includes(trimmed))
      .slice(0, 4)
      .map((item) => ({
        kind: "alternative",
        id: `modal-alt-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        label: item.name,
        meta: `${item.count || 0} ${item.count === 1 ? "alternative" : "alternatives"}`,
        href: getAlternativePath(item.name),
      }));

    const matchingRepos = repos
      .filter(
        (r) =>
          r.repo.toLowerCase().includes(trimmed) ||
          (r.line || "").toLowerCase().includes(trimmed) ||
          (r.alternativeTo || []).some((a) =>
            a.toLowerCase().includes(trimmed)
          ) ||
          (r.language || "").toLowerCase().includes(trimmed)
      )
      .slice(0, 6)
      .map((r) => {
        const { owner, name } = splitRepoName(r.repo);
        return {
          kind: "repo",
          id: `modal-repo-${r.repo.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
          label: name,
          owner,
          ownerId: r.ownerId,
          line: r.line || r.description || "",
          stars: r.stars || 0,
          href: getRepoPath(r.repo),
        };
      });

    return {
      alternatives: matchingAlts,
      repos: matchingRepos,
      flat: [...matchingAlts, ...matchingRepos],
      isEmpty: false,
    };
  }, [draft, alternativesCatalog, repos]);

  const activeOption =
    activeIndex >= 0 && activeIndex < results.flat.length
      ? results.flat[activeIndex]
      : null;

  const applyFilter = (value) => {
    const trimmed = value.trim();
    setSearchQuery(trimmed);
    onClose();
    if (pathname !== "/" && !pathname?.startsWith("/area/")) {
      router.push(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/");
      return;
    }
    const feed = document.getElementById("catalog-feed");
    if (feed) {
      feed.scrollIntoView({ behavior: "smooth", block: "start" });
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[12vh] backdrop-blur-[1px] max-sm:px-3 max-sm:pt-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[600px] overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#ffffff] shadow-xl dark:border-[#26292e] dark:bg-[#17191b]"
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
            aria-expanded="true"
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
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#6b7280] hover:bg-[#f4f5f6] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6]"
            >
              <CloseIcon size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-2 py-1 font-mono text-[11px] leading-none text-[#6b7280] transition-colors hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
          >
            Esc
          </button>
        </form>

        <ul
          id={listboxId}
          role="listbox"
          aria-label="Search results"
          className="max-h-[min(380px,60svh)] overflow-y-auto py-2"
        >
          {results.alternatives.length > 0 && (
            <li role="presentation" className="px-3.5 pb-1 pt-1">
              <span className="text-[11px] font-medium text-[#6b7280] dark:text-[#9ca3af]">
                {results.isEmpty ? "Popular alternatives" : "Alternatives to"}
              </span>
            </li>
          )}
          {results.alternatives.map((item) => {
            const idx = results.flat.indexOf(item);
            const selected = idx === activeIndex;
            return (
              <li
                key={item.id}
                id={item.id}
                role="option"
                aria-selected={selected}
              >
                <Link
                  href={item.href}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={onClose}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2 text-sm transition-colors ${
                    selected
                      ? "bg-[#eef7f1] text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400"
                      : "text-[#111827] hover:bg-[#f4f5f6] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {hasBrandLogo(item.label) ? (
                      <BrandLogo name={item.label} size={15} />
                    ) : (
                      <SwapIcon
                        size={14}
                        className="shrink-0 text-[#15803d] dark:text-emerald-400"
                      />
                    )}
                    <span className="truncate font-medium">{item.label}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                    <span>{item.meta}</span>
                    <ArrowRightIcon size={12} />
                  </span>
                </Link>
              </li>
            );
          })}

          {results.repos.length > 0 && (
            <li
              role="presentation"
              className={`px-3.5 pb-1 ${
                results.alternatives.length > 0
                  ? "mt-1.5 border-t border-[#e5e7eb] pt-2.5 dark:border-[#26292e]"
                  : "pt-1"
              }`}
            >
              <span className="text-[11px] font-medium text-[#6b7280] dark:text-[#9ca3af]">
                Repositories
              </span>
            </li>
          )}
          {results.repos.map((item) => {
            const idx = results.flat.indexOf(item);
            const selected = idx === activeIndex;
            return (
              <li
                key={item.id}
                id={item.id}
                role="option"
                aria-selected={selected}
              >
                <Link
                  href={item.href}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={onClose}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2 text-sm transition-colors ${
                    selected
                      ? "bg-[#eef7f1] dark:bg-[#18281f]"
                      : "hover:bg-[#f4f5f6] dark:hover:bg-[#1f2226]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <OwnerAvatar
                      owner={item.owner}
                      ownerId={item.ownerId}
                      size={24}
                      className="h-6 w-6 rounded-md"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-[#111827] dark:text-[#f3f4f6]">
                        {item.label}{" "}
                        <span className="font-normal text-[#6b7280] dark:text-[#9ca3af]">
                          by {item.owner}
                        </span>
                      </span>
                      {item.line && (
                        <span className="block truncate text-xs text-[#6b7280] dark:text-[#9ca3af]">
                          {item.line}
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                    <StarIcon size={12} filled className="text-[#ca8a04]" />
                    {formatCompactNumber(item.stars)}
                  </span>
                </Link>
              </li>
            );
          })}

          {!results.isEmpty && results.flat.length === 0 && (
            <li className="px-4 py-8 text-center text-xs text-[#6b7280] dark:text-[#9ca3af]">
              No instant matches. Press Enter to filter the full directory.
            </li>
          )}
        </ul>

        {draft.trim() && (
          <div className="flex items-center justify-between border-t border-[#e5e7eb] bg-[#f9fafb] px-3.5 py-2 text-xs text-[#6b7280] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
            <button
              type="button"
              onClick={() => applyFilter(draft)}
              className="font-medium text-[#15803d] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:text-emerald-400"
            >
              Filter directory for &ldquo;{draft.trim()}&rdquo; →
            </button>
            <span className="hidden font-mono text-[10px] sm:inline">
              ↑↓ · Enter · Esc
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
