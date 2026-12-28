"use client";

import Link from "next/link";
import { buttonClass } from "@/components/Button";
import { StarIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import RankDeltaBadge from "@/components/RankDeltaBadge";
import RepoActions from "@/components/RepoActions";
import { useRepos } from "@/components/RepoProvider";
import { getHeroHeadline } from "@/lib/catalogEngine";
import {
  formatNumber,
  formatSlugTitle,
  getRepoPath,
  getStarsToday,
  isNewRepo,
  splitRepoName,
} from "@/lib/repos";

export default function HeroRepoCard({ repo }) {
  const {
    referenceNowMs,
    settings,
    sortBy,
    searchQuery,
    savedMap,
    isSaved,
    toggleSaved,
    setSearchQuery,
  } = useRepos();

  if (!repo) return null;

  const { owner, name } = splitRepoName(repo.repo);
  const saved = isSaved(repo.repo);
  const isNew = isNewRepo(repo, referenceNowMs);
  const starsToday = getStarsToday(repo);
  const detailPath = getRepoPath(repo.repo);

  const headline = getHeroHeadline({
    sortBy,
    searchQuery,
    referenceNowMs,
    hasSavedRepos: Object.keys(savedMap).length > 0,
  });

  const formPlatform = [
    ...(repo.forms || []).slice(0, 2).map(formatSlugTitle),
    ...(repo.platforms || []).slice(0, 2).map(formatSlugTitle),
  ].join(" · ");

  const allTopics = Array.from(
    new Set([...(repo.tags || []), ...(repo.topics || [])])
  ).slice(0, 5);

  return (
    <article className="relative mb-4 rounded-xl border border-[#ccebd6] bg-[#f4fbf6] p-5 transition-colors hover:border-[#a7dfc0] focus-within:border-[#15803d] dark:border-[#233329] dark:bg-[#141a17] dark:hover:border-[#2f4738] dark:focus-within:border-emerald-500">
      {/* Dynamic Top Hero Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#15803d] font-mono text-xs font-semibold text-white tabular-nums dark:bg-emerald-600">
            1
          </span>
          <RankDeltaBadge delta={repo.rankDelta} />
          <span className="truncate text-xs font-medium text-[#15803d] dark:text-emerald-400">
            {headline}
          </span>
        </div>

        {(settings.showPicksCount && repo.picks > 1) || isNew ? (
          <div className="ml-auto flex shrink-0 items-center gap-1.5 text-[11px] font-medium tabular-nums">
            {settings.showPicksCount && repo.picks > 1 && (
              <span className="rounded-md border border-[#ccebd6] bg-[#ffffff] px-2 py-0.5 text-[#15803d] dark:border-[#233329] dark:bg-[#17191b] dark:text-emerald-400">
                picked {repo.picks}×
              </span>
            )}
            {isNew && (
              <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300">
                new
              </span>
            )}
          </div>
        ) : null}
      </div>

      {/* Repo Identity + Save & GitHub on the same row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <OwnerAvatar
            owner={owner}
            ownerId={repo.ownerId}
            size={48}
            eager
            decorative
          />
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
              <Link
                href={detailPath}
                className="surface-hit inline-flex min-h-6 items-center rounded-sm transition-colors hover:text-[#15803d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:hover:text-emerald-400 dark:focus-visible:outline-emerald-400"
              >
                {name}
              </Link>
            </h2>
            <div className="truncate text-xs text-[#4b5563] dark:text-[#9ca3af]">
              {owner}
            </div>
          </div>
        </div>

        <div className="relative z-10 flex shrink-0 flex-nowrap items-center gap-1.5">
          <RepoActions
            repoSlug={repo.repo}
            saved={saved}
            onToggleSave={toggleSaved}
          />
        </div>
      </div>

      {/* 2-line Summary */}
      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#374151] dark:text-[#d1d5db]">
        {repo.line || repo.description}
      </p>

      {/* Form · Platform + Topic Chips */}
      {(formPlatform || (settings.showTopics && allTopics.length > 0)) && (
        <div className="relative z-10 mt-3 flex flex-wrap items-center gap-1.5">
          {formPlatform && (
            <span className="mr-1 text-xs font-medium text-[#4b5563] dark:text-[#9ca3af]">
              {formPlatform}
            </span>
          )}
          {settings.showTopics &&
            allTopics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => setSearchQuery(topic)}
                className="inline-flex min-h-6 items-center rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-2.5 py-0.5 text-[11px] font-medium text-[#4b5563] transition-colors hover:text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6] dark:focus-visible:outline-emerald-400"
              >
                {topic}
              </button>
            ))}
        </div>
      )}

      {/* Metrics */}
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#4b5563] tabular-nums dark:text-[#9ca3af]">
        <span className="inline-flex items-center gap-1 text-[#111827] dark:text-[#f3f4f6]">
          <StarIcon size={13} filled className="text-[#ca8a04]" />
          <span>{formatNumber(repo.stars)}</span>
          <span className="sr-only"> stars</span>
        </span>
        {settings.showStarsGained &&
          (starsToday > 0 || repo.starsThisWeek > 0) && (
            <>
              {starsToday > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#15803d] dark:text-emerald-400">
                    +{formatNumber(starsToday)} today
                  </span>
                </>
              )}
              {repo.starsThisWeek > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#15803d] dark:text-emerald-400">
                    +{formatNumber(repo.starsThisWeek)} this week
                  </span>
                </>
              )}
            </>
          )}
      </div>

      {/* Bottom Action Row */}
      <div className="relative z-10 mt-4 flex items-center justify-between border-t border-[#ccebd6] pt-3 dark:border-[#233329]">
        <Link href={detailPath} className={buttonClass({ variant: "primary" })}>
          Read more
          <span className="sr-only"> about {repo.repo}</span>
        </Link>
      </div>
    </article>
  );
}
