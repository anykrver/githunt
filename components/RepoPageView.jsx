"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  calculateHeat,
  computeVitalSigns,
  evaluateSignals,
  fetchRepoReadme,
  formatAreaLabel,
  formatCompactNumber,
  formatNumber,
  formatSlugTitle,
  getLanguageColor,
  getSetupEffort,
  splitRepoName,
} from "@/lib/repos";

export default function RepoPageView({ repo }) {
  const {
    repos,
    referenceNowMs,
    closeFullPage,
    openFullPage,
    isSaved,
    toggleSaved,
    setSearchQuery,
  } = useRepos();

  const [copiedKey, setCopiedKey] = useState(null);
  const [showReadmeRepo, setShowReadmeRepo] = useState(null);
  const [readmeState, setReadmeState] = useState({
    repo: null,
    status: "idle",
    content: "",
    branch: "HEAD",
    error: "",
  });

  useEffect(() => {
    if (!repo || showReadmeRepo !== repo.repo) return undefined;
    const { owner, name } = splitRepoName(repo.repo);
    if (!owner || !name) return undefined;

    const controller = new AbortController();
    const targetRepo = repo.repo;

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
  }, [repo, showReadmeRepo]);

  const vitals = useMemo(
    () => (repo ? computeVitalSigns(repo, repos, referenceNowMs) : null),
    [repo, repos, referenceNowMs]
  );

  const signals = useMemo(
    () => (repo ? evaluateSignals(repo, referenceNowMs) : null),
    [repo, referenceNowMs]
  );

  if (!repo || !vitals || !signals) return null;

  const { owner, name } = splitRepoName(repo.repo);
  const saved = isSaved(repo.repo);
  const githubUrl = `https://github.com/${repo.repo}`;
  const cloneCmd = `git clone ${githubUrl}.git`;
  const badgeSnippet = `[![Featured on Githunt](https://img.shields.io/badge/Githunt-worth%20a%20look-15803d)](${typeof window !== "undefined" ? `${window.location.origin}/?page=${encodeURIComponent(repo.repo)}` : `https://githunt-vert.vercel.app/?page=${encodeURIComponent(repo.repo)}`})`;
  const setupEffort = getSetupEffort(repo);
  const readmeOpen = showReadmeRepo === repo.repo;
  const isReadmeLoading = readmeOpen && readmeState.repo !== repo.repo;

  const comparisonRows = (() => {
    const others = vitals.topPeers
      .filter((p) => p.repo !== repo.repo)
      .slice(0, 3);
    const combined = [repo, ...others];
    combined.sort(
      (a, b) =>
        calculateHeat(b.starsThisWeek, b.stars) -
        calculateHeat(a.starsThisWeek, a.stars)
    );
    const maxStars = Math.max(1, ...combined.map((r) => r.stars));
    return combined.map((item) => ({
      item,
      isCurrent: item.repo === repo.repo,
      starsPct: Math.max(6, Math.round((item.stars / maxStars) * 100)),
      commits12w: computeVitalSigns(item, repos, referenceNowMs).commits12w,
    }));
  })();

  const handleCopyText = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  const donutRadius = 18;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutOffset =
    donutCircumference - (vitals.issueHealthPct / 100) * donutCircumference;

  return (
    <div className="mx-auto w-full max-w-[920px] px-4 py-6">
      {/* Top Breadcrumb */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={closeFullPage}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 py-1.5 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
        >
          <span aria-hidden="true">‹</span>
          <span>Back to the list</span>
        </button>

        {repo.area && (
          <div className="text-xs text-[#6b7280] dark:text-[#9ca3af]">
            <span>{formatAreaLabel(repo.area)}</span>
            {repo.subarea && (
              <>
                <span className="mx-1.5">/</span>
                <span className="font-medium text-[#111827] dark:text-[#f3f4f6]">
                  {formatSlugTitle(repo.subarea)}
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Main Header Card */}
      <section className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <OwnerAvatar owner={owner} ownerId={repo.ownerId} size={56} />
            <div className="min-w-0">
              <h1 className="break-all text-2xl font-bold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                {name}
              </h1>
              <div className="text-sm text-[#6b7280] dark:text-[#9ca3af]">
                by {owner}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-[#111827] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 dark:bg-[#f3f4f6] dark:text-[#111827]"
            >
              GitHub ↗
            </a>

            {repo.homepage && (
              <a
                href={repo.homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 py-2 text-xs font-semibold text-[#111827] hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
              >
                Homepage ↗
              </a>
            )}

            <button
              type="button"
              onClick={() => handleCopyText("share", window.location.href)}
              className="rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 py-2 text-xs font-medium text-[#111827] hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
            >
              {copiedKey === "share" ? "Copied" : "Share"}
            </button>

            <button
              type="button"
              onClick={() => toggleSaved(repo.repo)}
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
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#111827] dark:text-[#f3f4f6]">
          {repo.line || repo.description}
        </p>
        {repo.description && repo.line && repo.description !== repo.line && (
          <p className="mt-1.5 text-xs leading-relaxed text-[#6b7280] dark:text-[#9ca3af]">
            {repo.description}
          </p>
        )}

        {/* Full Inline Metrics */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#e5e7eb] pt-3 text-xs text-[#6b7280] tabular-nums dark:border-[#26292e] dark:text-[#9ca3af]">
          <span className="font-semibold text-[#111827] dark:text-[#f3f4f6]">
            ☆ {formatNumber(repo.stars)}
          </span>
          <span className="font-semibold text-[#15803d] dark:text-emerald-400">
            ↗ +{formatNumber(repo.starsThisWeek)}/wk
          </span>
          <span>⑂ {formatNumber(repo.forks)}</span>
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
          <span>⚖ {repo.license || "No license"}</span>
          <span>📶 {setupEffort}</span>
          {repo.platforms?.length > 0 && (
            <span>🖥 {repo.platforms.map(formatSlugTitle).join(", ")}</span>
          )}
        </div>
      </section>

      {/* Vital Signs 2x2 Grid */}
      <section className="mt-5">
        <h2 className="mb-2.5 text-sm font-bold text-[#111827] dark:text-[#f3f4f6]">
          Vital signs
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Momentum */}
          <div className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6b7280] dark:text-[#9ca3af]">
                Momentum
              </span>
              <span className="font-mono text-xs font-bold text-[#15803d] dark:text-emerald-400">
                #{vitals.subareaRank} of {vitals.subareaTotal}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#e5e7eb] dark:bg-[#26292e]">
              <div
                className="h-full rounded-full bg-[#15803d] dark:bg-emerald-500"
                style={{ width: `${vitals.momentumPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#6b7280] dark:text-[#9ca3af]">
              {repo.subarea
                ? `Ranked #${vitals.subareaRank} in ${formatSlugTitle(repo.subarea)}`
                : "Subarea momentum percentile"}
            </p>
          </div>

          {/* Activity 12-week Sparkline */}
          <div className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6b7280] dark:text-[#9ca3af]">
                Activity (12 weeks)
              </span>
              <span className="font-mono text-xs font-bold text-[#111827] dark:text-[#f3f4f6]">
                {vitals.commits12w} commits
              </span>
            </div>
            <div className="mt-3 flex h-8 items-end gap-1">
              {vitals.bars.map((val, idx) => (
                <div
                  key={idx}
                  className="flex-1 rounded-xs bg-[#15803d]/75 dark:bg-emerald-500/80"
                  style={{ height: `${Math.min(100, val * 10)}%` }}
                />
              ))}
            </div>
          </div>

          {/* Releases Timeline */}
          <div className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
            <div className="text-xs font-semibold text-[#6b7280] dark:text-[#9ca3af]">
              Releases & timeline
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs">
              <span className="font-mono text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                {repo.createdAt ? repo.createdAt.slice(0, 10) : "—"}
              </span>
              <span className="h-px flex-1 bg-[#e5e7eb] dark:bg-[#26292e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#15803d] dark:bg-emerald-500" />
              <span className="h-px flex-1 bg-[#e5e7eb] dark:bg-[#26292e]" />
              <span className="font-mono text-[11px] font-semibold text-[#111827] dark:text-[#f3f4f6]">
                {repo.pushedAt ? repo.pushedAt.slice(0, 10) : "—"}
              </span>
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
              <span>Created</span>
              <span>Latest push</span>
            </div>
          </div>

          {/* Issues Donut */}
          <div className="flex items-center justify-between rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
            <div>
              <div className="text-xs font-semibold text-[#6b7280] dark:text-[#9ca3af]">
                Issues & community health
              </div>
              <div className="mt-1 text-sm font-bold text-[#111827] dark:text-[#f3f4f6]">
                {vitals.issueHealthPct}% responsive
              </div>
              {repo.starsWhenPicked !== null && (
                <div className="mt-1 font-mono text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                  Picked at ★ {formatCompactNumber(repo.starsWhenPicked)} → Now ★{" "}
                  {formatCompactNumber(repo.stars)}
                </div>
              )}
            </div>

            <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
              <circle
                cx="24"
                cy="24"
                r={donutRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                className="text-[#e5e7eb] dark:text-[#26292e]"
              />
              <circle
                cx="24"
                cy="24"
                r={donutRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeDasharray={donutCircumference}
                strokeDashoffset={donutOffset}
                strokeLinecap="round"
                transform="rotate(-90 24 24)"
                className="text-[#15803d] dark:text-emerald-500"
              />
            </svg>
          </div>
        </div>
      </section>

      {/* Signal Checks */}
      <section className="mt-5">
        <h2 className="mb-2.5 text-sm font-bold text-[#111827] dark:text-[#f3f4f6]">
          Signal checks
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {signals.checks.map((check) => (
            <div
              key={check.id}
              className="flex items-center justify-between rounded-xl border border-[#e5e7eb] bg-[#ffffff] px-3.5 py-2.5 dark:border-[#26292e] dark:bg-[#17191b]"
            >
              <div>
                <div className="text-xs font-bold text-[#111827] dark:text-[#f3f4f6]">
                  {check.label}{" "}
                  <span className="font-normal text-[#6b7280] dark:text-[#9ca3af]">
                    ({check.rule})
                  </span>
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                  {check.detail}
                </div>
              </div>
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  !check.applicable
                    ? "bg-[#f4f5f6] text-[#6b7280] dark:bg-[#26292e] dark:text-[#9ca3af]"
                    : check.passed
                      ? "bg-[#dcfce7] text-[#15803d] dark:bg-emerald-950/70 dark:text-emerald-400"
                      : "bg-[#fef3c7] text-[#b45309] dark:bg-amber-950/70 dark:text-amber-300"
                }`}
              >
                {!check.applicable ? "—" : check.passed ? "✓" : "✗"}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* How it compares Table */}
      <section className="mt-5 rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
        <h2 className="mb-3 text-sm font-bold text-[#111827] dark:text-[#f3f4f6]">
          How it compares{" "}
          {repo.subarea ? `in ${formatSlugTitle(repo.subarea)}` : ""}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#e5e7eb] text-[#6b7280] dark:border-[#26292e] dark:text-[#9ca3af]">
                <th className="py-2 pr-3 font-medium">Repository</th>
                <th className="py-2 pr-3 font-medium">Stars</th>
                <th className="py-2 font-medium">Commits, 12 weeks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e7eb] dark:divide-[#26292e]">
              {comparisonRows.map(({ item, isCurrent, starsPct, commits12w }) => (
                <tr
                  key={item.repo}
                  className={
                    isCurrent
                      ? "bg-[#dcfce7]/55 dark:bg-emerald-950/35"
                      : "hover:bg-[#f4f5f6] dark:hover:bg-[#1f2226]/50"
                  }
                >
                  <td className="py-2.5 pr-3">
                    <button
                      type="button"
                      onClick={() => openFullPage(item)}
                      className="flex items-center gap-2 text-left font-semibold text-[#111827] hover:underline dark:text-[#f3f4f6]"
                    >
                      <OwnerAvatar
                        owner={splitRepoName(item.repo).owner}
                        ownerId={item.ownerId}
                        size={24}
                        className="h-6 w-6"
                      />
                      <span>{item.repo}</span>
                      {isCurrent && (
                        <span className="rounded bg-[#dcfce7] px-1.5 py-0.5 text-[10px] font-semibold text-[#15803d] dark:bg-emerald-950 dark:text-emerald-400">
                          this repo
                        </span>
                      )}
                    </button>
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#e5e7eb] dark:bg-[#26292e]">
                        <div
                          className="h-full rounded-full bg-[#15803d] dark:bg-emerald-500"
                          style={{ width: `${starsPct}%` }}
                        />
                      </div>
                      <span className="font-mono tabular-nums">
                        {formatCompactNumber(item.stars)}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 font-mono tabular-nums">
                    {commits12w}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Discussed on + Get started 2x2 Grid */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="text-sm font-bold text-[#111827] dark:text-[#f3f4f6]">
            Discussed on
          </h2>
          <p className="mt-1 text-xs text-[#6b7280] dark:text-[#9ca3af]">
            Picked {repo.picks}× across developer feeds
            {repo.firstSeen ? ` · First seen ${repo.firstSeen}` : ""}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`https://hn.algolia.com/?q=${encodeURIComponent(repo.repo)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-1.5 text-xs font-semibold text-orange-700 hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-orange-300"
            >
              Y Hacker News ↗
            </a>
            <a
              href={`https://www.reddit.com/search/?q=${encodeURIComponent(repo.repo)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-amber-300"
            >
              r/opensource ↗
            </a>
          </div>
        </section>

        <section className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="text-sm font-bold text-[#111827] dark:text-[#f3f4f6]">
            Get started
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <a
              href={`${githubUrl}/archive/refs/heads/main.zip`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-2 text-center font-medium hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:hover:bg-[#1f2226]"
            >
              Download ZIP
            </a>
            <button
              type="button"
              onClick={() => handleCopyText("clone", cloneCmd)}
              className="rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-2 font-medium hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:hover:bg-[#1f2226]"
            >
              {copiedKey === "clone" ? "Copied clone!" : "Copy clone"}
            </button>
            <button
              type="button"
              onClick={() => handleCopyText("badge", badgeSnippet)}
              className="rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-2 font-medium hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:hover:bg-[#1f2226]"
            >
              {copiedKey === "badge" ? "Copied badge!" : "Copy badge"}
            </button>
            <a
              href={`${githubUrl}/issues?q=is%3Aopen+label%3A%22good+first+issue%22`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-2 text-center font-medium hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:hover:bg-[#1f2226]"
            >
              Good first issues
            </a>
          </div>
        </section>
      </div>

      {/* Topic Pills + Show README Button */}
      <section className="mt-5 rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {Array.from(
              new Set([...(repo.tags || []), ...(repo.topics || [])])
            ).map((topic) => (
              <Link
                key={topic}
                href="/"
                onClick={() => {
                  setSearchQuery(topic);
                  closeFullPage();
                }}
                className="rounded-full border border-[#e5e7eb] bg-[#f4f5f6] px-2.5 py-0.5 text-xs text-[#6b7280] hover:text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
              >
                {topic}
              </Link>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowReadmeRepo(readmeOpen ? null : repo.repo)}
            className="shrink-0 rounded-lg bg-[#15803d] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
          >
            {readmeOpen ? "Hide README" : "Show README"}
          </button>
        </div>

        {readmeOpen && (
          <div className="mt-4 border-t border-[#e5e7eb] pt-4 dark:border-[#26292e]">
            {isReadmeLoading ? (
              <div className="space-y-2.5 py-2">
                <div className="h-5 w-1/3 animate-pulse rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                <div className="h-3.5 w-full animate-pulse rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                <div className="h-3.5 w-5/6 animate-pulse rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
              </div>
            ) : readmeState.status === "error" ? (
              <p className="text-xs text-[#6b7280] dark:text-[#9ca3af]">
                {readmeState.error}
              </p>
            ) : (
              <MarkdownRenderer
                content={readmeState.content}
                owner={owner}
                repoName={name}
                branch={readmeState.branch}
              />
            )}
          </div>
        )}
      </section>
    </div>
  );
}
