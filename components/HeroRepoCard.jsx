"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Button, { buttonClass } from "@/components/Button";
import { BookmarkIcon, GitHubIcon, StarIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import RankDeltaBadge from "@/components/RankDeltaBadge";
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
  const router = useRouter();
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
  const githubUrl = `https://github.com/${repo.repo}`;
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
    <section
      role="button"
      tabIndex={0}
      onClick={() => router.push(detailPath)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          router.push(detailPath);
        }
      }}
      className="mb-4 cursor-pointer rounded-xl border border-[#ccebd6] bg-[#f4fbf6] p-5 transition-colors hover:border-[#a7dfc0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/40 dark:border-[#233329] dark:bg-[#141a17] dark:hover:border-[#2f4738]"
    >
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
          <OwnerAvatar owner={owner} ownerId={repo.ownerId} size={48} />
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
              {name}
            </h2>
            <div className="truncate text-xs text-[#6b7280] dark:text-[#9ca3af]">
              {owner}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-nowrap items-center gap-1.5">
          <Button
            variant="secondary"
            active={saved}
            icon
            title={saved ? `Unsave ${repo.repo}` : `Save ${repo.repo}`}
            onClick={(e) => {
              e.stopPropagation();
              toggleSaved(repo.repo);
            }}
            onKeyDown={(e) => e.stopPropagation()}
            aria-pressed={saved}
            aria-label={saved ? `Unsave ${repo.repo}` : `Save ${repo.repo}`}
            className="max-sm:h-10 max-sm:w-10"
          >
            <BookmarkIcon size={14} filled={saved} />
          </Button>
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={`Open ${repo.repo} on GitHub`}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            aria-label={`Open ${repo.repo} on GitHub (opens in a new tab)`}
            className={buttonClass({
              variant: "secondary",
              icon: true,
              className:
                "max-sm:h-10 max-sm:w-10 hover:border-[#111827]/25 hover:text-[#111827] dark:hover:border-[#4b5563] dark:hover:text-[#f3f4f6]",
            })}
          >
            <GitHubIcon size={15} />
          </a>
        </div>
      </div>

      {/* 2-line Summary */}
      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#374151] dark:text-[#d1d5db]">
        {repo.line || repo.description}
      </p>

      {/* Form · Platform + Topic Chips */}
      {(formPlatform || (settings.showTopics && allTopics.length > 0)) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {formPlatform && (
            <span className="mr-1 text-xs font-medium text-[#6b7280] dark:text-[#9ca3af]">
              {formPlatform}
            </span>
          )}
          {settings.showTopics &&
            allTopics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSearchQuery(topic);
                }}
                onKeyDown={(e) => e.stopPropagation()}
                className="rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-2 py-0.5 text-[11px] font-medium text-[#6b7280] transition-colors hover:text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
              >
                {topic}
              </button>
            ))}
        </div>
      )}

      {/* Metrics */}
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
        <span className="inline-flex items-center gap-1 text-[#111827] dark:text-[#f3f4f6]">
          <StarIcon size={13} filled className="text-[#ca8a04]" />
          <span>{formatNumber(repo.stars)}</span>
        </span>
        {settings.showStarsGained &&
          (starsToday > 0 || repo.starsThisWeek > 0) && (
            <>
              {starsToday > 0 && (
                <>
                  <span>·</span>
                  <span className="text-[#15803d] dark:text-emerald-400">
                    +{formatNumber(starsToday)} today
                  </span>
                </>
              )}
              {repo.starsThisWeek > 0 && (
                <>
                  <span>·</span>
                  <span className="text-[#15803d] dark:text-emerald-400">
                    +{formatNumber(repo.starsThisWeek)} this week
                  </span>
                </>
              )}
            </>
          )}
      </div>

      {/* Bottom Action Row */}
      <div className="mt-4 flex items-center justify-between border-t border-[#ccebd6] pt-3 dark:border-[#233329]">
        <Link
          href={detailPath}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          className={buttonClass({ variant: "primary" })}
        >
          Read more
        </Link>
      </div>
    </section>
  );
}
