"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRightIcon, SearchIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import { getAlternativePath, splitRepoName } from "@/lib/repos";

const FALLBACK_SWAPS = [
  { product: "Muse", repo: "openclaw/openclaw" },
  { product: "Notion", repo: "toeverything/AFFiNE" },
  { product: "Vercel", repo: "coollabsio/coolify" },
  { product: "v0", repo: "stackblitz/bolt.new" },
  { product: "Obsidian", repo: "logseq/logseq" },
  { product: "Slack", repo: "mattermost/mattermost" },
  { product: "Linear", repo: "makeplane/plane" },
  { product: "GitHub Copilot", repo: "continuedev/continue" },
];

export default function AlternativesSearchBand() {
  const router = useRouter();
  const { alternativesCatalog, setSearchQuery } = useRepos();
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== "/") return;
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || event.target?.isContentEditable) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const swapPairs = useMemo(() => {
    if (!alternativesCatalog?.length) {
      return FALLBACK_SWAPS.map((item) => ({
        product: item.product,
        repo: item.repo,
        owner: splitRepoName(item.repo).owner,
        ownerId: null,
        repoName: splitRepoName(item.repo).name,
        href: getAlternativePath(item.product),
      }));
    }
    return alternativesCatalog
      .filter((entry) => entry.repos?.length > 0)
      .slice(0, 18)
      .map((entry) => {
        const topRepo = entry.repos[0];
        const { owner, name } = splitRepoName(topRepo.repo);
        return {
          product: entry.name,
          repo: topRepo.repo,
          owner,
          ownerId: topRepo.ownerId,
          repoName: name,
          href: getAlternativePath(entry.name),
        };
      });
  }, [alternativesCatalog]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/alternatives");
      return;
    }
    setSearchQuery(trimmed);
    router.push(`/?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <section
      id="search-band"
      aria-labelledby="search-band-title"
      className="border-t border-[#e5e7eb] pt-16 pb-10 max-sm:pt-12 max-sm:pb-8 dark:border-[#26292e]"
    >
      <div className="mx-auto w-full max-w-[1160px] px-4">
        <div className="mx-auto max-w-[680px] text-center">
          <h2
            id="search-band-title"
            className="text-balance text-2xl font-semibold leading-tight tracking-tight text-[#111827] sm:text-4xl dark:text-[#f3f4f6]"
          >
            Find open source alternatives to paid software
          </h2>

          <form onSubmit={handleSubmit} role="search" className="mt-7 text-left max-sm:mt-5">
            <label htmlFor="global-search-band-q" className="sr-only">
              Search open source alternatives
            </label>
            <div className="relative flex h-14 items-center rounded-xl border border-[#e5e7eb] bg-[#ffffff] transition-colors focus-within:border-[#15803d]/60 sm:h-16 dark:border-[#26292e] dark:bg-[#17191b] dark:focus-within:border-emerald-600">
              <SearchIcon
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6b7280] dark:text-[#9ca3af]"
              />
              <input
                ref={inputRef}
                id="global-search-band-q"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                enterKeyHint="search"
                autoComplete="off"
                spellCheck={false}
                maxLength={120}
                placeholder="Notion, Slack, Cursor, OpenAI..."
                className="h-full min-w-0 flex-1 appearance-none bg-transparent pr-12 pl-11 text-base font-medium text-[#111827] outline-none placeholder:font-normal placeholder:text-[#6b7280] [&::-webkit-search-cancel-button]:hidden dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af]"
              />
              <kbd
                aria-hidden="true"
                className="mr-3.5 hidden rounded border border-[#e5e7eb] bg-[#f4f5f6] px-2 py-0.5 font-mono text-[11px] text-[#6b7280] sm:inline-block dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]"
              >
                /
              </kbd>
            </div>
          </form>
        </div>

        <div
          aria-label="Open source swaps"
          className="mt-7 overflow-hidden py-1 max-sm:mt-5"
        >
          <div className="githunt-marquee-track flex w-max gap-2.5">
            {[0, 1].map((dupIdx) => (
              <ul
                key={dupIdx}
                aria-hidden={dupIdx === 1 || undefined}
                className="flex shrink-0 items-center gap-2.5"
              >
                {swapPairs.map((item) => (
                  <li key={`${dupIdx}-${item.product}-${item.repo}`} className="flex">
                    <Link
                      href={item.href}
                      tabIndex={dupIdx === 1 ? -1 : undefined}
                      className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 text-xs font-medium transition-colors hover:border-[#d1d5db] hover:bg-[#f9fafb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/40 dark:border-[#26292e] dark:bg-[#17191b] dark:hover:border-[#374151] dark:hover:bg-[#1f2226]"
                    >
                      <span className="text-[#6b7280] dark:text-[#9ca3af]">
                        {item.product}
                      </span>
                      <span className="sr-only"> to </span>
                      <ArrowRightIcon
                        size={13}
                        className="text-[#15803d] dark:text-emerald-400"
                      />
                      <OwnerAvatar
                        owner={item.owner}
                        ownerId={item.ownerId}
                        size={20}
                        className="rounded"
                      />
                      <span className="text-[#111827] dark:text-[#f3f4f6]">
                        {item.repoName}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
