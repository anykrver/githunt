"use client";

import Link from "next/link";
import { StarIcon, TrendUpIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import RankDeltaBadge from "@/components/RankDeltaBadge";
import RepoActions from "@/components/RepoActions";
import { useRepos } from "@/components/RepoProvider";
import {
  formatNumber,
  formatRelativeTime,
  getActivityStatus,
  getLanguageColor,
  getRepoPath,
  getStarsToday,
  isNewRepo,
  splitRepoName,
} from "@/lib/repos";

export default function RepoRow({ repo, rank }) {
  const { referenceNowMs, settings, isSaved, toggleSaved, setSearchQuery } =
    useRepos();

  const { owner, name } = splitRepoName(repo.repo);
  const saved = isSaved(repo.repo);
  const isNew = isNewRepo(repo, referenceNowMs);
  const starsToday = getStarsToday(repo);
  const activity = getActivityStatus(repo.pushedAt, referenceNowMs);
  const updatedLabel = formatRelativeTime(
    repo.pushedAt || repo.firstSeen,
    referenceNowMs
  );
  const detailPath = getRepoPath(repo.repo);

  const topics = Array.from(
    new Set([...(repo.tags || []), ...(repo.topics || [])])
  ).slice(0, 4);

  return (
    <article className="group relative px-4 py-3.5 transition-colors hover:bg-[#f9fafb] focus-within:bg-[#f9fafb] dark:hover:bg-[#1f2226]/50 dark:focus-within:bg-[#1f2226]/50">
      <div className="flex items-start gap-3">
        {/* Rank + Movement + 40x40 Avatar */}
        <div className="flex shrink-0 items-center gap-2.5 pt-0.5">
          <div className="flex min-w-6 shrink-0 flex-col items-center gap-1">
            <span className="font-mono text-xs font-medium text-[#4b5563] tabular-nums dark:text-[#9ca3af]">
              {rank}
            </span>
            <RankDeltaBadge delta={repo.rankDelta} />
          </div>
          <OwnerAvatar
            owner={owner}
            ownerId={repo.ownerId}
            size={40}
            decorative
          />
        </div>

        {/* Center + Right */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-[15px] font-semibold tracking-tight text-[#111827] group-hover:text-[#15803d] dark:text-[#f3f4f6] dark:group-hover:text-emerald-400">
                  <Link
                    href={detailPath}
                    className="surface-hit inline-flex min-h-6 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:focus-visible:outline-emerald-400"
                  >
                    {name}
                  </Link>
                </h3>
                {isNew && (
                  <span className="shrink-0 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-300">
                    new
                  </span>
                )}
              </div>
              <div className="truncate text-xs text-[#4b5563] dark:text-[#9ca3af]">
                {owner}
              </div>
            </div>

            {/* Right Controls */}
            <div className="relative z-10 flex shrink-0 items-center gap-1.5">
              {settings.showPicksCount && repo.picks > 1 && (
                <span className="rounded-md bg-[#eef7f1] px-2 py-0.5 font-mono text-[11px] font-medium text-[#15803d] tabular-nums dark:bg-[#18281f] dark:text-emerald-400">
                  picked {repo.picks}×
                </span>
              )}

              <RepoActions
                repoSlug={repo.repo}
                saved={saved}
                onToggleSave={toggleSaved}
              />
            </div>
          </div>

          {/* 1-2 line summary */}
          <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-[#4b5563] dark:text-[#d1d5db]">
            {repo.line || repo.description || "No summary available"}
          </p>

          {/* Bottom Metadata Line */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4b5563] tabular-nums dark:text-[#9ca3af]">
            <span className="inline-flex items-center gap-1 font-medium text-[#111827] dark:text-[#f3f4f6]">
              <StarIcon size={12} filled className="text-[#ca8a04]" />
              <span>{formatNumber(repo.stars)}</span>
              <span className="sr-only"> stars</span>
            </span>

            {repo.language && (
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: getLanguageColor(repo.language) }}
                />
                <span>{repo.language}</span>
              </span>
            )}

            {settings.showStarsGained &&
              (starsToday > 0 || repo.starsThisWeek > 0) && (
                <span className="inline-flex items-center gap-1 font-medium text-[#15803d] dark:text-emerald-400">
                  <TrendUpIcon size={12} />
                  <span>
                    {starsToday > 0 && repo.starsThisWeek > 0
                      ? `+${formatNumber(starsToday)} today · +${formatNumber(repo.starsThisWeek)} this week`
                      : starsToday > 0
                        ? `+${formatNumber(starsToday)} today`
                        : `+${formatNumber(repo.starsThisWeek)} this week`}
                  </span>
                </span>
              )}

            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${activity.dotClass}`}
              />
              <span>updated {updatedLabel}</span>
            </span>
          </div>

          {/* Topic Chips */}
          {settings.showTopics && topics.length > 0 && (
            <div className="relative z-10 mt-2 flex flex-wrap gap-1.5">
              {topics.map((topic) => (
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
        </div>
      </div>
    </article>
  );
}
