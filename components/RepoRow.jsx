"use client";

import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  formatNumber,
  formatRelativeTime,
  getActivityStatus,
  getLanguageColor,
  isNewRepo,
  splitRepoName,
} from "@/lib/repos";

export default function RepoRow({ repo, rank }) {
  const {
    referenceNowMs,
    settings,
    isSaved,
    toggleSaved,
    openPreview,
    setSearchQuery,
  } = useRepos();

  const { owner, name } = splitRepoName(repo.repo);
  const saved = isSaved(repo.repo);
  const isNew = isNewRepo(repo, referenceNowMs);
  const activity = getActivityStatus(repo.pushedAt, referenceNowMs);
  const updatedLabel = formatRelativeTime(
    repo.pushedAt || repo.firstSeen,
    referenceNowMs
  );
  const githubUrl = `https://github.com/${repo.repo}`;

  const topics = Array.from(
    new Set([...(repo.tags || []), ...(repo.topics || [])])
  ).slice(0, 4);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => openPreview(repo)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openPreview(repo);
        }
      }}
      aria-label={`Preview ${repo.repo}`}
      className="group cursor-pointer px-4 py-3.5 transition-colors hover:bg-[#f9fafb] focus:bg-[#f9fafb] focus:outline-none dark:hover:bg-[#1f2226]/50 dark:focus:bg-[#1f2226]/50"
    >
      <div className="flex items-start gap-3">
        {/* Rank + 40x40 Avatar */}
        <div className="flex shrink-0 items-center gap-2.5 pt-0.5">
          <span className="w-6 text-right font-mono text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
            {rank}
          </span>
          <OwnerAvatar owner={owner} ownerId={repo.ownerId} size={40} />
        </div>

        {/* Center + Right */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-[15px] font-bold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                  {name}
                </h3>
                {isNew && (
                  <span className="shrink-0 rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10px] font-semibold text-[#b45309] dark:bg-amber-950/70 dark:text-amber-300">
                    new
                  </span>
                )}
              </div>
              <div className="truncate text-xs text-[#6b7280] dark:text-[#9ca3af]">
                {owner}
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex shrink-0 items-center gap-1.5">
              {settings.showPicksCount && repo.picks > 1 && (
                <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-semibold text-[#15803d] dark:bg-emerald-950/80 dark:text-emerald-400">
                  picked {repo.picks}×
                </span>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleSaved(repo.repo);
                }}
                onKeyDown={(e) => e.stopPropagation()}
                aria-pressed={saved}
                aria-label={saved ? `Unsave ${repo.repo}` : `Save ${repo.repo}`}
                className={`flex h-7 w-7 items-center justify-center rounded-md border text-xs transition-colors ${
                  saved
                    ? "border-[#15803d]/40 bg-[#dcfce7] text-[#15803d] dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400"
                    : "border-[#e5e7eb] bg-[#ffffff] text-[#6b7280] hover:text-[#111827] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
                }`}
              >
                {saved ? "★" : "☆"}
              </button>

              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                aria-label={`Open ${repo.repo} on GitHub`}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#e5e7eb] bg-[#ffffff] text-[#6b7280] transition-colors hover:text-[#111827] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  className="h-3.5 w-3.5"
                >
                  <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
                </svg>
              </a>
            </div>
          </div>

          {/* 1-2 line summary */}
          <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-[#4b5563] dark:text-[#d1d5db]">
            {repo.line || repo.description || "No summary available."}
          </p>

          {/* Bottom Metadata Line */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
            <span className="inline-flex items-center gap-1 font-medium text-[#111827] dark:text-[#f3f4f6]">
              <span className="text-[#ca8a04]">★</span>
              <span>{formatNumber(repo.stars)}</span>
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

            {settings.showStarsGained && (
              <span className="font-medium text-[#15803d] dark:text-emerald-400">
                ▲ +{formatNumber(repo.starsThisWeek)} a week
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

          {/* Topic Pills */}
          {settings.showTopics && topics.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {topics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSearchQuery(topic);
                  }}
                  onKeyDown={(e) => e.stopPropagation()}
                  className="rounded-full border border-[#e5e7eb] bg-[#f4f5f6] px-2 py-0.5 text-[11px] text-[#6b7280] transition-colors hover:text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
                >
                  {topic}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
