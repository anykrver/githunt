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
    <article className="relative mb-4 rounded-lg border border-[#ccebd6] bg-[#f4fbf6] p-5 transition-colors hover:border-[#a7dfc0] focus-within:border-[#15803D] dark:border-[#233329] dark:bg-[#141a17] dark:hover:border-[#2f4738] dark:focus-within:border-[#34d399]">
      {/* Dynamic Top Hero Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-xs font-medium text-white tabular-nums dark:bg-[#34d399] dark:text-[#09120c]">
            1
          </span>
          <RankDeltaBadge delta={repo.rankDelta} />
          <span className="type-eyebrow truncate text-[#15803D] dark:text-[#34d399]">
            {headline}
          </span>
        </div>

        {(settings.showPicksCount && repo.picks > 1) || isNew ? (
          <div className="ml-auto flex shrink-0 items-center gap-1.5 text-[11px] font-medium tabular-nums">
            {settings.showPicksCount && repo.picks > 1 && (
              <span className="rounded-full border border-[#ccebd6] bg-[#ffffff] px-2.5 py-0.5 text-[#15803D] dark:border-[#233329] dark:bg-[#1a1a19] dark:text-[#34d399]">
                picked {repo.picks}×
              </span>
            )}
            {isNew && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300">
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
            <h2 className="type-card-title truncate text-lg">
              <Link
                href={detailPath}
                className="surface-hit inline-flex min-h-6 items-center rounded-sm transition-colors hover:text-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:hover:text-[#34d399] dark:focus-visible:outline-[#34d399]"
              >
                {name}
              </Link>
            </h2>
            <div className="type-meta mt-0.5 truncate">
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
      <p className="type-card-body mt-3 line-clamp-2">
        {repo.line || repo.description}
      </p>

      {/* Form · Platform + Topic Chips */}
      {(formPlatform || (settings.showTopics && allTopics.length > 0)) && (
        <div className="relative z-10 mt-3 flex flex-wrap items-center gap-1.5">
          {formPlatform && (
            <span className="type-meta mr-1">
              {formPlatform}
            </span>
          )}
          {settings.showTopics &&
            allTopics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => setSearchQuery(topic)}
                className="type-meta-sm inline-flex min-h-6 items-center rounded-full border border-[#E0E0E0] bg-[#F3F4FA] px-2.5 py-0.5 font-medium text-[#4C4C4C] transition-colors hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:border-[#2d2d2a] dark:bg-[#121211] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
              >
                {topic}
              </button>
            ))}
        </div>
      )}

      {/* Metrics */}
      <div className="type-meta mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
        <span className="inline-flex items-center gap-1 text-[#141414] dark:text-[#f5f5f4]">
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
                  <span className="text-[#15803D] dark:text-[#34d399]">
                    +{formatNumber(starsToday)} today
                  </span>
                </>
              )}
              {repo.starsThisWeek > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#15803D] dark:text-[#34d399]">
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
