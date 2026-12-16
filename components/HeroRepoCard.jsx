"use client";

import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  formatNumber,
  formatSlugTitle,
  getStarsToday,
  isNewRepo,
  splitRepoName,
} from "@/lib/repos";

export default function HeroRepoCard({ repo }) {
  const {
    referenceNowMs,
    settings,
    isSaved,
    toggleSaved,
    openPreview,
    openFullPage,
    setSearchQuery,
  } = useRepos();

  if (!repo) return null;

  const { owner, name } = splitRepoName(repo.repo);
  const saved = isSaved(repo.repo);
  const isNew = isNewRepo(repo, referenceNowMs);
  const starsToday = getStarsToday(repo);
  const githubUrl = `https://github.com/${repo.repo}`;

  const yesterdayLabel = (() => {
    try {
      const d = new Date(referenceNowMs - 24 * 60 * 60 * 1000);
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
      }).format(d);
    } catch {
      return "yesterday";
    }
  })();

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
      onClick={() => openPreview(repo)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openPreview(repo);
        }
      }}
      className="mb-4 cursor-pointer rounded-2xl border border-[#bbf7d0] bg-gradient-to-br from-[#ecfdf5] via-[#f6fef9] to-[#ffffff] p-5 transition-shadow hover:shadow-sm focus:outline-none dark:border-[#1f3329] dark:from-[#131c18] dark:to-[#17191b]"
    >
      {/* Top Hero Badge */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#ca8a04] text-xs font-bold text-white">
            1
          </span>
          <span className="text-xs font-medium text-[#15803d] dark:text-emerald-400">
            Most worth a look on {yesterdayLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {settings.showPicksCount && repo.picks > 1 && (
            <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-semibold text-[#15803d] dark:bg-emerald-950/80 dark:text-emerald-400">
              picked {repo.picks}×
            </span>
          )}
          {isNew && (
            <span className="rounded-full bg-[#fef3c7] px-2 py-0.5 text-[11px] font-semibold text-[#b45309] dark:bg-amber-950/70 dark:text-amber-300">
              new
            </span>
          )}
        </div>
      </div>

      {/* Repo Identity */}
      <div className="flex items-center gap-3.5">
        <OwnerAvatar owner={owner} ownerId={repo.ownerId} size={48} />
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
            {name}
          </h2>
          <div className="truncate text-xs text-[#6b7280] dark:text-[#9ca3af]">
            {owner}
          </div>
        </div>
      </div>

      {/* 2-line Summary */}
      <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-[#111827] dark:text-[#f3f4f6]">
        {repo.line || repo.description}
      </p>

      {/* Form · Platform + Topic Pills */}
      {(formPlatform || (settings.showTopics && allTopics.length > 0)) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {formPlatform && (
            <span className="text-xs font-medium text-[#6b7280] dark:text-[#9ca3af]">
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
                className="rounded-full border border-[#e5e7eb] bg-[#ffffff] px-2 py-0.5 text-[11px] text-[#6b7280] transition-colors hover:text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
              >
                {topic}
              </button>
            ))}
        </div>
      )}

      {/* Metrics */}
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
        <span className="text-[#111827] dark:text-[#f3f4f6]">
          <span className="text-[#ca8a04]">★</span> {formatNumber(repo.stars)}
        </span>
        {settings.showStarsGained && (
          <>
            <span>·</span>
            <span className="text-[#15803d] dark:text-emerald-400">
              +{formatNumber(starsToday)} today
            </span>
            <span>·</span>
            <span className="text-[#15803d] dark:text-emerald-400">
              +{formatNumber(repo.starsThisWeek)} a week
            </span>
          </>
        )}
      </div>

      {/* Bottom Action Row */}
      <div className="mt-4 flex items-center justify-between border-t border-[#bbf7d0]/70 pt-3 dark:border-[#1f3329]">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openFullPage(repo);
          }}
          onKeyDown={(e) => e.stopPropagation()}
          className="rounded-lg bg-[#15803d] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
        >
          Read more
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleSaved(repo.repo);
            }}
            onKeyDown={(e) => e.stopPropagation()}
            aria-pressed={saved}
            aria-label={saved ? `Unsave ${repo.repo}` : `Save ${repo.repo}`}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border text-sm transition-colors ${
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
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#ffffff] text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="currentColor"
              className="h-4 w-4"
            >
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
