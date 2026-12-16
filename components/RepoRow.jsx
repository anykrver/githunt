"use client";

import Link from "next/link";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  formatCompactNumber,
  formatNumber,
  formatRelativeTime,
  formatSlugTitle,
  getActivityStatus,
  getAreaMeta,
  isNewRepo,
  splitRepoName,
} from "@/lib/repos";

function RepoMetadataLine({ repo }) {
  const areaMeta = repo.area ? getAreaMeta(repo.area) : null;
  const activity = getActivityStatus(repo.pushedAt);
  const relativeUpdated = formatRelativeTime(repo.pushedAt || repo.firstSeen);

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-[#71717a] tabular-nums">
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

      {repo.forms?.length > 0 && (
        <>
          <span>{repo.forms.join(", ")}</span>
          <span aria-hidden="true">·</span>
        </>
      )}

      {repo.platforms?.length > 0 && (
        <>
          <span>{repo.platforms.join(", ")}</span>
          <span aria-hidden="true">·</span>
        </>
      )}

      {repo.worksWith?.length > 0 && (
        <>
          <span>works with {repo.worksWith.join(", ")}</span>
          <span aria-hidden="true">·</span>
        </>
      )}

      {repo.alternativeTo?.length > 0 && (
        <>
          <span>replaces {repo.alternativeTo.join(", ")}</span>
          <span aria-hidden="true">·</span>
        </>
      )}

      <span className="inline-flex items-center gap-1 text-zinc-300">
        <span aria-hidden="true">📈</span>
        <span>
          {repo.starsThisWeek >= 0 ? "+" : ""}
          {formatNumber(repo.starsThisWeek)}/wk
        </span>
      </span>

      <span aria-hidden="true">·</span>

      <span className="inline-flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className={`inline-block h-1.5 w-1.5 rounded-full ${activity.dotClass}`}
        />
        <span>updated {relativeUpdated}</span>
      </span>

      {repo.license && (
        <>
          <span aria-hidden="true">·</span>
          <span>{repo.license}</span>
        </>
      )}

      <span aria-hidden="true">·</span>
      <span className="text-zinc-300">⭐ {formatCompactNumber(repo.stars)}</span>
    </div>
  );
}

export default function RepoRow({ repo, rank }) {
  const { isSaved, toggleSaved, openRepo, setSearchQuery } = useRepos();
  const saved = isSaved(repo.repo);
  const { owner, name } = splitRepoName(repo.repo);
  const isNew = isNewRepo(repo);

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
      aria-label={`Open ${repo.repo}`}
      className="group flex cursor-pointer items-start gap-3 border-b border-[#1f1f23] px-2 py-3.5 transition-colors hover:bg-[#111114] focus:bg-[#111114] focus:outline-none sm:px-3"
    >
      {/* Rank + 32x32 Avatar */}
      <div className="flex shrink-0 items-center gap-2.5 pt-0.5">
        <span className="w-7 text-right font-mono text-xs text-[#71717a] tabular-nums">
          #{rank}
        </span>
        <OwnerAvatar owner={owner} ownerId={repo.ownerId} size={32} />
      </div>

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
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

            {isNew && (
              <span className="rounded border border-[#10b981]/50 bg-[#10b981]/10 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-[#10b981]">
                new
              </span>
            )}

            {repo.picks > 1 && (
              <span className="rounded border border-[#1f1f23] bg-[#111114] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                picked {repo.picks}×
              </span>
            )}

            {repo.language && (
              <span className="font-mono text-[11px] text-[#71717a]">
                · {repo.language}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleSaved(repo.repo);
            }}
            onKeyDown={(e) => e.stopPropagation()}
            aria-pressed={saved}
            aria-label={saved ? `Unsave ${repo.repo}` : `Save ${repo.repo}`}
            className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors focus:outline-none ${
              saved
                ? "border-[#10b981]/60 bg-[#10b981]/10 text-[#10b981]"
                : "border-[#1f1f23] bg-[#09090b] text-[#a1a1aa] hover:border-zinc-700 hover:text-zinc-100"
            }`}
          >
            <span aria-hidden="true">{saved ? "★" : "☆"}</span>
            <span>{saved ? "Saved" : "Save"}</span>
          </button>
        </div>

        <p className="mt-1 truncate text-sm text-[#a1a1aa]">
          {repo.line || repo.description || "No summary available."}
        </p>

        <RepoMetadataLine repo={repo} />

        {(repo.tags?.length > 0 || repo.topics?.length > 0) && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {Array.from(new Set([...(repo.tags || []), ...(repo.topics || [])]))
              .slice(0, 5)
              .map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSearchQuery(tag);
                  }}
                  onKeyDown={(e) => e.stopPropagation()}
                  className="rounded border border-[#1f1f23] bg-[#09090b] px-1.5 py-0.5 font-mono text-[10px] text-[#71717a] transition-colors hover:border-zinc-700 hover:text-zinc-200"
                >
                  {tag}
                </button>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
