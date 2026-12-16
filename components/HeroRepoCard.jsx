"use client";

import Link from "next/link";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  calculateHeat,
  formatCompactNumber,
  formatNumber,
  formatRelativeTime,
  formatSlugTitle,
  getActivityStatus,
  getAreaMeta,
  isNewRepo,
  splitRepoName,
} from "@/lib/repos";

export default function HeroRepoCard({ repo }) {
  const { isSaved, toggleSaved, openRepo, setSearchQuery } = useRepos();
  if (!repo) return null;

  const saved = isSaved(repo.repo);
  const { owner, name } = splitRepoName(repo.repo);
  const areaMeta = repo.area ? getAreaMeta(repo.area) : null;
  const activity = getActivityStatus(repo.pushedAt);
  const relativeUpdated = formatRelativeTime(repo.pushedAt || repo.firstSeen);
  const isNew = isNewRepo(repo);
  const heat = calculateHeat(repo.starsThisWeek, repo.stars);

  const handleOpen = () => openRepo(repo);
  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleOpen();
    }
  };

  return (
    <section
      role="button"
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
      aria-label={`Open #1 featured repository ${repo.repo}`}
      className="mb-3 cursor-pointer rounded-md border border-[#1f1f23] bg-[#111114] p-4 transition-colors hover:border-zinc-700 focus:border-[#10b981]/60 focus:outline-none sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <OwnerAvatar owner={owner} ownerId={repo.ownerId} size={48} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-[#10b981]/50 bg-[#10b981]/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#10b981]">
                #1 Featured
              </span>
              {isNew && (
                <span className="rounded border border-[#10b981]/40 bg-[#10b981]/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#10b981]">
                  new
                </span>
              )}
              {repo.picks > 1 && (
                <span className="rounded border border-[#1f1f23] bg-[#09090b] px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                  picked {repo.picks}×
                </span>
              )}
            </div>

            <h2 className="mt-1 truncate font-mono text-lg font-semibold tracking-tight text-[#fafafa]">
              {owner ? (
                <>
                  <span className="font-normal text-[#71717a]">{owner}/</span>
                  <span>{name}</span>
                </>
              ) : (
                repo.repo
              )}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleSaved(repo.repo);
          }}
          onKeyDown={(e) => e.stopPropagation()}
          aria-pressed={saved}
          className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-xs font-medium transition-colors ${
            saved
              ? "border-[#10b981]/60 bg-[#10b981]/10 text-[#10b981]"
              : "border-[#1f1f23] bg-[#09090b] text-[#a1a1aa] hover:border-zinc-700 hover:text-zinc-100"
          }`}
        >
          <span aria-hidden="true">{saved ? "★" : "☆"}</span>
          <span>{saved ? "Saved" : "Save"}</span>
        </button>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-zinc-200">
        {repo.line || repo.description}
      </p>
      {repo.description && repo.line && repo.description !== repo.line && (
        <p className="mt-1 line-clamp-2 text-xs text-[#a1a1aa]">
          {repo.description}
        </p>
      )}

      {/* Full Metadata */}
      <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-[#71717a] tabular-nums">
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

        <span className="text-zinc-200">
          📈 +{formatNumber(repo.starsThisWeek)}/wk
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

        {repo.language && (
          <>
            <span aria-hidden="true">·</span>
            <span>{repo.language}</span>
          </>
        )}

        <span aria-hidden="true">·</span>
        <span className="text-zinc-200">
          ⭐ {formatCompactNumber(repo.stars)}
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono">heat {heat.toFixed(1)}</span>
      </div>

      {/* Tags & Topics */}
      {(repo.tags?.length > 0 || repo.topics?.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Array.from(new Set([...(repo.tags || []), ...(repo.topics || [])]))
            .slice(0, 8)
            .map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSearchQuery(tag);
                }}
                onKeyDown={(e) => e.stopPropagation()}
                className="rounded border border-[#1f1f23] bg-[#09090b] px-2 py-0.5 font-mono text-[11px] text-[#a1a1aa] transition-colors hover:border-zinc-700 hover:text-zinc-100"
              >
                {tag}
              </button>
            ))}
        </div>
      )}
    </section>
  );
}
