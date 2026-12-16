"use client";

import { useEffect, useMemo, useState } from "react";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  computeVitalSigns,
  fetchRepoReadme,
  formatAreaLabel,
  formatCompactNumber,
  formatNumber,
  formatRelativeTime,
  formatSlugTitle,
  getActivityStatus,
  getSetupEffort,
  splitRepoName,
} from "@/lib/repos";

export default function QuickPreviewModal() {
  const {
    repos,
    referenceNowMs,
    previewRepo,
    openPreview,
    closePreview,
    openFullPage,
    isSaved,
    toggleSaved,
  } = useRepos();

  const [copiedClone, setCopiedClone] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [expandedReadmeRepo, setExpandedReadmeRepo] = useState(null);
  const [readmeState, setReadmeState] = useState({
    repo: null,
    status: "idle",
    content: "",
    branch: "HEAD",
    error: "",
  });

  useEffect(() => {
    if (!previewRepo) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closePreview();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [previewRepo, closePreview]);

  useEffect(() => {
    if (!previewRepo || expandedReadmeRepo !== previewRepo.repo) {
      return undefined;
    }
    const { owner, name } = splitRepoName(previewRepo.repo);
    if (!owner || !name) return undefined;

    const controller = new AbortController();
    const targetRepo = previewRepo.repo;

    fetchRepoReadme(owner, name, controller.signal)
      .then(({ content, branch }) => {
        setReadmeState({
          repo: targetRepo,
          status: "loaded",
          content,
          branch,
          error: "",
        });
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setReadmeState({
          repo: targetRepo,
          status: "error",
          content: "",
          branch: "HEAD",
          error: err?.message || "Could not load README.md.",
        });
      });

    return () => controller.abort();
  }, [previewRepo, expandedReadmeRepo]);

  const vitals = useMemo(
    () =>
      previewRepo
        ? computeVitalSigns(previewRepo, repos, referenceNowMs)
        : null,
    [previewRepo, repos, referenceNowMs]
  );

  if (!previewRepo || !vitals) return null;

  const { owner, name } = splitRepoName(previewRepo.repo);
  const saved = isSaved(previewRepo.repo);
  const githubUrl = `https://github.com/${previewRepo.repo}`;
  const cloneCommand = `git clone ${githubUrl}.git`;
  const activity = getActivityStatus(previewRepo.pushedAt, referenceNowMs);
  const updatedText = formatRelativeTime(
    previewRepo.pushedAt || previewRepo.firstSeen,
    referenceNowMs
  );

  const similarRepos = vitals.topPeers
    .filter((p) => p.repo !== previewRepo.repo)
    .slice(0, 6);

  const isExpanded = expandedReadmeRepo === previewRepo.repo;
  const isReadmeLoading = isExpanded && readmeState.repo !== previewRepo.repo;

  const handleCopyClone = async () => {
    try {
      await navigator.clipboard.writeText(cloneCommand);
      setCopiedClone(true);
      setTimeout(() => setCopiedClone(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleShare = async () => {
    try {
      const shareUrl = `${window.location.origin}/?page=${encodeURIComponent(previewRepo.repo)}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1600);
    } catch {
      // ignore
    }
  };

  const structuredRows = [
    {
      label: "Area",
      value: previewRepo.area
        ? `${formatAreaLabel(previewRepo.area)}${previewRepo.subarea ? ` › ${formatSlugTitle(previewRepo.subarea)}` : ""}`
        : null,
    },
    {
      label: "Form",
      value:
        previewRepo.forms?.length > 0
          ? previewRepo.forms.map(formatSlugTitle).join(", ")
          : null,
    },
    {
      label: "Runs on",
      value:
        previewRepo.platforms?.length > 0
          ? previewRepo.platforms.map(formatSlugTitle).join(", ")
          : null,
    },
    {
      label: "Themes",
      value:
        previewRepo.tags?.length > 0 || previewRepo.topics?.length > 0
          ? Array.from(
              new Set([
                ...(previewRepo.tags || []),
                ...(previewRepo.topics || []),
              ])
            )
              .slice(0, 6)
              .join(", ")
          : null,
    },
    {
      label: "Replaces",
      value:
        previewRepo.alternativeTo?.length > 0
          ? previewRepo.alternativeTo.join(", ")
          : null,
    },
    {
      label: "Fit",
      value:
        previewRepo.worksWith?.length > 0
          ? `Works with ${previewRepo.worksWith.join(", ")}`
          : `Setup: ${getSetupEffort(previewRepo)}`,
    },
  ].filter((row) => Boolean(row.value));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-[1px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-preview-title"
      onClick={closePreview}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-5 text-[#111827] shadow-2xl dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <OwnerAvatar
              owner={owner}
              ownerId={previewRepo.ownerId}
              size={36}
            />
            <div className="min-w-0">
              <h2
                id="quick-preview-title"
                className="truncate text-base font-bold tracking-tight"
              >
                {name}
              </h2>
              <div className="truncate text-xs text-[#6b7280] dark:text-[#9ca3af]">
                {owner}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={closePreview}
            aria-label="Close preview"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e5e7eb] text-xs text-[#6b7280] hover:bg-[#f4f5f6] hover:text-[#111827] dark:border-[#26292e] dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6]"
          >
            ✕
          </button>
        </div>

        {/* Summary + Green Activity Line */}
        <p className="mt-3 text-sm leading-relaxed text-[#111827] dark:text-[#f3f4f6]">
          {previewRepo.line || previewRepo.description}
        </p>
        <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#15803d] dark:text-emerald-400">
          <span
            aria-hidden="true"
            className={`inline-block h-2 w-2 rounded-full ${activity.dotClass}`}
          />
          <span>
            {vitals.commits12w} commits in 12 weeks · updated {updatedText}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-[#f3f4f6] dark:text-[#111827]"
          >
            Open on GitHub
          </a>

          <button
            type="button"
            onClick={() => openFullPage(previewRepo)}
            className="rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
          >
            Full page
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 py-2 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
          >
            {copiedShare ? "Copied!" : "Share"}
          </button>

          {previewRepo.homepage && (
            <a
              href={previewRepo.homepage}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 py-2 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
            >
              Website ↗
            </a>
          )}

          <button
            type="button"
            onClick={() => toggleSaved(previewRepo.repo)}
            aria-pressed={saved}
            className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              saved
                ? "border-[#15803d]/40 bg-[#dcfce7] text-[#15803d] dark:border-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400"
                : "border-[#e5e7eb] bg-[#ffffff] text-[#111827] hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
            }`}
          >
            {saved ? "★ Saved" : "☆ Save"}
          </button>
        </div>

        {/* Copyable git clone box */}
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-2 dark:border-[#26292e] dark:bg-[#0f1112]">
          <code className="overflow-x-auto whitespace-nowrap font-mono text-xs text-[#111827] dark:text-[#f3f4f6]">
            {cloneCommand}
          </code>
          <button
            type="button"
            onClick={handleCopyClone}
            className="shrink-0 rounded-md border border-[#e5e7eb] bg-[#ffffff] px-2.5 py-1 text-[11px] font-semibold text-[#111827] hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
          >
            {copiedClone ? "Copied" : "Copy"}
          </button>
        </div>

        {/* 3x2 + 1 Bordered Spec Grid */}
        <div className="mt-4 overflow-hidden rounded-xl border border-[#e5e7eb] dark:border-[#26292e]">
          <div className="grid grid-cols-3 divide-x divide-y divide-[#e5e7eb] dark:divide-[#26292e]">
            <div className="p-2.5">
              <div className="text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                Stars
              </div>
              <div className="mt-0.5 font-mono text-xs font-bold tabular-nums">
                ★ {formatNumber(previewRepo.stars)}
              </div>
            </div>
            <div className="p-2.5">
              <div className="text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                Stars gained
              </div>
              <div className="mt-0.5 font-mono text-xs font-bold text-[#15803d] tabular-nums dark:text-emerald-400">
                +{formatNumber(previewRepo.starsThisWeek)}/wk
              </div>
            </div>
            <div className="p-2.5">
              <div className="text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                Forks
              </div>
              <div className="mt-0.5 font-mono text-xs font-bold tabular-nums">
                {formatNumber(previewRepo.forks)}
              </div>
            </div>
            <div className="p-2.5">
              <div className="text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                License
              </div>
              <div className="mt-0.5 truncate font-mono text-xs font-semibold">
                {previewRepo.license || "—"}
              </div>
            </div>
            <div className="p-2.5">
              <div className="text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                Language
              </div>
              <div className="mt-0.5 truncate font-mono text-xs font-semibold">
                {previewRepo.language || "—"}
              </div>
            </div>
            <div className="p-2.5">
              <div className="text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                Created
              </div>
              <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums">
                {previewRepo.createdAt
                  ? previewRepo.createdAt.slice(0, 10)
                  : "—"}
              </div>
            </div>
          </div>
          <div className="border-t border-[#e5e7eb] px-3 py-2 text-xs dark:border-[#26292e]">
            <span className="text-[#6b7280] dark:text-[#9ca3af]">
              Activity:{" "}
            </span>
            <span className="font-medium">
              updated {updatedText} · {vitals.commits12w} commits in 12 weeks
            </span>
          </div>
        </div>

        {/* Structured Rows */}
        {structuredRows.length > 0 && (
          <dl className="mt-4 divide-y divide-[#e5e7eb] rounded-xl border border-[#e5e7eb] text-xs dark:divide-[#26292e] dark:border-[#26292e]">
            {structuredRows.map((row) => (
              <div
                key={row.label}
                className="flex items-start justify-between gap-4 px-3 py-2"
              >
                <dt className="shrink-0 font-medium text-[#6b7280] dark:text-[#9ca3af]">
                  {row.label}
                </dt>
                <dd className="text-right font-medium text-[#111827] dark:text-[#f3f4f6]">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {/* Framed README Snippet + Show Full README */}
        <div className="mt-4 rounded-xl border border-[#e5e7eb] bg-[#f4f5f6] p-3.5 dark:border-[#26292e] dark:bg-[#0f1112]">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6b7280] dark:text-[#9ca3af]">
              README Preview
            </span>
            <button
              type="button"
              onClick={() =>
                setExpandedReadmeRepo(isExpanded ? null : previewRepo.repo)
              }
              className="rounded-md bg-[#ffffff] px-2.5 py-1 text-xs font-semibold text-[#15803d] shadow-xs hover:bg-[#dcfce7] dark:bg-[#17191b] dark:text-emerald-400 dark:hover:bg-[#26292e]"
            >
              {isExpanded ? "Collapse README" : "Show the full README"}
            </button>
          </div>

          {!isExpanded ? (
            <p className="text-xs leading-relaxed text-[#4b5563] dark:text-[#9ca3af]">
              {previewRepo.description || previewRepo.line}
            </p>
          ) : isReadmeLoading ? (
            <div className="space-y-2 py-2">
              <div className="h-3.5 w-1/2 animate-pulse rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
              <div className="h-3 w-full animate-pulse rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
              <div className="h-3 w-4/5 animate-pulse rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
            </div>
          ) : readmeState.status === "error" ? (
            <p className="text-xs text-[#6b7280] dark:text-[#9ca3af]">
              {readmeState.error}
            </p>
          ) : (
            <div className="max-h-96 overflow-y-auto rounded-lg border border-[#e5e7eb] bg-[#ffffff] p-3.5 dark:border-[#26292e] dark:bg-[#17191b]">
              <MarkdownRenderer
                content={readmeState.content}
                owner={owner}
                repoName={name}
                branch={readmeState.branch}
              />
            </div>
          )}
        </div>

        {/* Similar in Subarea */}
        {similarRepos.length > 0 && (
          <section className="mt-5">
            <h3 className="mb-2 text-xs font-bold text-[#111827] dark:text-[#f3f4f6]">
              Similar in {formatSlugTitle(previewRepo.subarea)}
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {similarRepos.map((peer) => (
                <button
                  key={peer.repo}
                  type="button"
                  onClick={() => {
                    setExpandedReadmeRepo(null);
                    openPreview(peer);
                  }}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#e5e7eb] bg-[#ffffff] px-3 py-2 text-left transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:hover:bg-[#1f2226]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <OwnerAvatar
                      owner={splitRepoName(peer.repo).owner}
                      ownerId={peer.ownerId}
                      size={24}
                      className="h-6 w-6"
                    />
                    <span className="truncate text-xs font-semibold">
                      {splitRepoName(peer.repo).name}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                    ★ {formatCompactNumber(peer.stars)}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
