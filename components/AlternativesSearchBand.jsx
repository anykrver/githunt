"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import Button, { buttonClass } from "@/components/Button";
import { ArrowRightIcon, ChevronDownIcon, SearchIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import { getScrollBehavior } from "@/lib/prefersReducedMotion";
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
  const { pathname, alternativesCatalog, setSearchQuery } = useRepos();
  const [query, setQuery] = useState("");
  const [marqueePaused, setMarqueePaused] = useState(false);
  const inputRef = useRef(null);
  const scrollRef = useRef(null);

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
    if (pathname === "/") {
      const feed = document.getElementById("catalog-feed");
      if (feed) {
        feed.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
        document.getElementById("catalog-feed-heading")?.focus({
          preventScroll: true,
        });
      }
      return;
    }
    router.push(`/?q=${encodeURIComponent(trimmed)}#catalog-feed`);
  };

  const handleScrollSwaps = (direction) => {
    scrollRef.current?.scrollBy({
      left: direction * 280,
      behavior: getScrollBehavior(),
    });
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

          <form
            onSubmit={handleSubmit}
            role="search"
            className="mt-7 text-left max-sm:mt-5"
          >
            <label htmlFor="global-search-band-q" className="sr-only">
              Search open source alternatives
            </label>
            <div className="relative flex h-14 items-center rounded-xl border border-[#e5e7eb] bg-[#ffffff] transition-colors focus-within:border-[#15803d] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#15803d] sm:h-16 dark:border-[#26292e] dark:bg-[#17191b] dark:focus-within:border-emerald-500 dark:focus-within:outline-emerald-400">
              <SearchIcon
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#4b5563] dark:text-[#9ca3af]"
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
                className="h-full min-w-0 flex-1 appearance-none bg-transparent pr-14 pl-11 text-base font-medium text-[#111827] outline-none placeholder:font-normal placeholder:text-[#6b7280] [&::-webkit-search-cancel-button]:hidden dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af]"
              />
              <Button
                type="submit"
                variant="ghost"
                icon
                aria-label="Search open source alternatives"
                className="mr-2 sm:mr-2.5"
              >
                <ArrowRightIcon size={16} />
              </Button>
            </div>
          </form>
        </div>

        <div
          role="region"
          aria-label="Open source swaps"
          className="relative mx-auto mt-7 max-w-[1128px] sm:px-12 max-sm:mt-5"
        >
          <div
            ref={scrollRef}
            className="marquee-edge-fade overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div
              className="githunt-marquee-track flex w-max items-center"
              style={marqueePaused ? { animationPlayState: "paused" } : undefined}
            >
              {[0, 1].map((dupIdx) => (
                <ul
                  key={dupIdx}
                  aria-hidden={dupIdx === 1 || undefined}
                  className="flex shrink-0 items-center gap-2.5 pr-2.5"
                >
                  {swapPairs.map((item) => (
                    <li
                      key={`${dupIdx}-${item.product}-${item.repo}`}
                      className="flex"
                    >
                      <Link
                        href={item.href}
                        tabIndex={dupIdx === 1 ? -1 : undefined}
                        className={buttonClass({ variant: "secondary" })}
                      >
                        <span className="text-[#4b5563] dark:text-[#9ca3af]">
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
                          decorative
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

          <div className="max-sm:hidden">
            <Button
              variant="secondary"
              icon
              onClick={() => handleScrollSwaps(-1)}
              aria-label="Scroll alternatives left"
              className="absolute left-0 top-1/2 z-10 -translate-y-1/2"
            >
              <ChevronDownIcon size={14} className="rotate-90" />
            </Button>
            <Button
              variant="secondary"
              icon
              onClick={() => handleScrollSwaps(1)}
              aria-label="Scroll alternatives right"
              className="absolute right-0 top-1/2 z-10 -translate-y-1/2"
            >
              <ChevronDownIcon size={14} className="-rotate-90" />
            </Button>
          </div>

          <div className="mt-3 flex justify-center">
            <Button
              variant="ghost"
              aria-pressed={marqueePaused}
              onClick={() => setMarqueePaused((prev) => !prev)}
              className="h-8 gap-1.5 px-3 text-xs text-[#4b5563] dark:text-[#9ca3af]"
            >
              <svg
                aria-hidden="true"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="shrink-0"
              >
                {marqueePaused ? (
                  <path d="M8 5v14l11-7z" />
                ) : (
                  <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                )}
              </svg>
              <span>
                {marqueePaused ? "Play" : "Pause"} marquee
                <span className="sr-only"> of scrolling alternatives</span>
              </span>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
