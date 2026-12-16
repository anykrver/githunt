"use client";

import Link from "next/link";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  formatCompactNumber,
  formatNumber,
  formatRelativeTime,
  formatSlugTitle,
  getActivityLevel,
  getAreaMeta,
  splitRepoName,
} from "@/lib/repos";

export default function RepoRow({ repo }) {
  const { isUpvoted, toggleUpvote, openRepo, setSearchQuery } = useRepos();
  const upvoted = isUpvoted(repo.repo);
  const { owner, name } = splitRepoName(repo.repo);
  const areaMeta = repo.area ? getAreaMeta(repo.area) : null;
  const updatedSource = repo.pushed_at || repo.picked_at;
  const relativeUpdated = formatRelativeTime(updatedSource);
  const activityLevel = getActivityLevel(updatedSource);

  const handleOpen = () => {
    openRepo(repo);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleOpen();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
      aria-label={`Open ${repo.repo} details and README`}
      className="group flex cursor-pointer items-start gap-3.5 border-b border-[#1f1f23] px-2 py-4 transition-colors hover:bg-[#111114] focus:bg-[#111114] focus:outline-none sm:px-3"
    >
      {/* Left: 36x36px GitHub Owner Avatar */}
      <OwnerAvatar owner={owner} size={36} className="mt-0.5" />

      {/* Center: Title + Star Pill + Upvote | Description | Metadata + Topics */}
      <div className="min-w-0 flex-1">
        {/* Top Line */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="truncate font-mono text-[15px] font-semibold tracking-tight text-[#fafafa]">
              {owner ? (
                <>
                  <span className="font-normal text-[#71717a]">{owner}/</span>
                  <span>{name}</span>
                </>
              ) : (
                repo.repo
              )}
            </h2>

            <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#1f1f23] bg-[#111114] px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-200 tabular-nums">
              <span aria-hidden="true">⭐</span>
              <span>{formatCompactNumber(repo.stars)}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleUpvote(repo.repo);
            }}
            onKeyDown={(e) => e.stopPropagation()}
            aria-pressed={upvoted}
            aria-label={
              upvoted ? `Remove upvote for ${repo.repo}` : `Upvote ${repo.repo}`
            }
            className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums transition-colors focus:outline-none ${
              upvoted
                ? "border-[#10b981]/60 bg-[#10b981]/10 text-[#10b981]"
                : "border-[#1f1f23] bg-[#09090b] text-[#a1a1aa] hover:border-zinc-700 hover:text-zinc-100"
            }`}
          >
            <span aria-hidden="true" className="text-[9px] leading-none">
              ▲
            </span>
            <span>{upvoted ? "1" : "Upvote"}</span>
          </button>
        </div>

        {/* Second Line: Concise One-Line Description */}
        <p className="mt-1 truncate text-sm text-[#a1a1aa]">
          {repo.description || "No description provided."}
        </p>

        {/* Third Line: Exact starwire.foo Inline Metadata Strip */}
        <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-[#71717a] tabular-nums">
          {areaMeta && (
            <>
              <Link
                href={`/area/${encodeURIComponent(repo.area)}`}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 hover:text-zinc-200"
              >
                <span aria-hidden="true">{areaMeta.emoji}</span>
                <span>{areaMeta.label}</span>
              </Link>
              {repo.subarea && (
                <>
                  <span aria-hidden="true">›</span>
                  <span>{formatSlugTitle(repo.subarea)}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
            </>
          )}

          <span className="inline-flex items-center gap-1 text-zinc-300">
            <span aria-hidden="true">📈</span>
            <span>
              {repo.stars_week >= 0 ? "+" : ""}
              {formatNumber(repo.stars_week)} stars a week
            </span>
          </span>

          <span aria-hidden="true">·</span>

          <span className="inline-flex items-center gap-1">
            <span aria-hidden="true">
              {activityLevel === "active" ? "🟢" : "🟡"}
            </span>
            <span>updated {relativeUpdated}</span>
          </span>

          {repo.license && (
            <>
              <span aria-hidden="true">·</span>
              <span>{repo.license}</span>
            </>
          )}

          <span aria-hidden="true">·</span>
          <span>{formatNumber(repo.forks)} forks</span>

          {repo.language && (
            <>
              <span aria-hidden="true">·</span>
              <span>{repo.language}</span>
            </>
          )}
        </div>

        {/* Clickable Topic Tags */}
        {repo.topics?.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {repo.topics.slice(0, 6).map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSearchQuery(topic);
                }}
                onKeyDown={(e) => e.stopPropagation()}
                className="rounded border border-[#1f1f23] bg-[#09090b] px-1.5 py-0.5 font-mono text-[11px] text-[#71717a] transition-colors hover:border-zinc-700 hover:bg-[#111114] hover:text-zinc-200"
              >
                {topic}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
