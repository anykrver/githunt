"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  BookmarkIcon,
  GitHubIcon,
  StarIcon,
  SwapIcon,
  TrendUpIcon,
} from "@/components/Icons";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import { getSetupWorkflows } from "@/lib/catalogEngine";
import {
  calculateHeat,
  computeVitalSigns,
  evaluateSignals,
  fetchRepoReadme,
  formatAreaLabel,
  formatCompactNumber,
  formatNumber,
  formatRelativeTime,
  formatSlugTitle,
  getActivityStatus,
  getAlternativePath,
  getInstallCommands,
  getLanguageColor,
  getRepoPath,
  normalizeRepo,
  splitRepoName,
} from "@/lib/repos";

export default function RepoDetailView({ repoSlug }) {
  const router = useRouter();
  const {
    repos,
    loading,
    referenceNowMs,
    isSaved,
    toggleSaved,
    setSearchQuery,
  } = useRepos();

  const repo = useMemo(() => {
    if (!repoSlug) return null;
    const lower = repoSlug.toLowerCase();
    const match = repos.find((item) => item.repo.toLowerCase() === lower);
    if (match) return match;
    if (!loading && repoSlug.includes("/")) {
      return normalizeRepo({ repo: repoSlug });
    }
    return null;
  }, [repos, repoSlug, loading]);

  const [copiedKey, setCopiedKey] = useState(null);
  const [selectedInstallTab, setSelectedInstallTab] = useState(null);
  const [readmeCollapsed, setReadmeCollapsed] = useState(false);
  const [readmeState, setReadmeState] = useState({
    repo: null,
    status: "idle",
    content: "",
    branch: "HEAD",
    error: "",
  });

  useEffect(() => {
    if (!repo?.repo) return undefined;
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
          error: err?.message || "README.md not found",
        });
      });

    return () => controller.abort();
  }, [repo]);

  const vitals = useMemo(
    () => (repo ? computeVitalSigns(repo, repos) : null),
    [repo, repos]
  );

  const signals = useMemo(
    () => (repo ? evaluateSignals(repo, referenceNowMs) : null),
    [repo, referenceNowMs]
  );

  const installMeta = useMemo(
    () => (repo ? getInstallCommands(repo.repo, repo.language) : null),
    [repo]
  );

  if (loading && !repo) {
    return (
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6">
        <div className="mb-4 h-6 w-36 rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
        <div className="h-44 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
      </main>
    );
  }

  if (!repo || !vitals || !signals || !installMeta) {
    return (
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-12 text-center">
        <h1 className="text-lg font-semibold text-[#111827] dark:text-[#f3f4f6]">
          Repository not found
        </h1>
        <p className="mt-1 text-xs text-[#6b7280] dark:text-[#9ca3af]">
          The requested repository could not be resolved
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6]"
        >
          Back to directory
        </Link>
      </main>
    );
  }

  const { owner, name } = splitRepoName(repo.repo);
  const saved = isSaved(repo.repo);
  const githubUrl = `https://github.com/${repo.repo}`;
  const activity = getActivityStatus(repo.pushedAt, referenceNowMs);
  const updatedLabel = formatRelativeTime(
    repo.pushedAt || repo.firstSeen,
    referenceNowMs
  );
  const heatScore = calculateHeat(repo.starsThisWeek, repo.stars);
  const setupWorkflows = getSetupWorkflows(repo);
  const allTopics = Array.from(
    new Set([...(repo.tags || []), ...(repo.topics || [])])
  );

  const activeTab = selectedInstallTab || installMeta.recommended;
  const activeInstall =
    installMeta.commands[activeTab] || installMeta.commands.git;
  const isReadmeLoading = readmeState.repo !== repo.repo;

  const badgeSnippet = `[![Featured on Githunt](https://img.shields.io/badge/Githunt-worth%20a%20look-15803d)](${typeof window !== "undefined" ? window.location.href : `https://githunt-vert.vercel.app${getRepoPath(repo.repo)}`})`;

  const comparisonRows = (() => {
    const others = vitals.topPeers
      .filter((p) => p.repo !== repo.repo)
      .slice(0, 4);
    const combined = [repo, ...others];
    combined.sort(
      (a, b) =>
        calculateHeat(b.starsThisWeek, b.stars) -
          calculateHeat(a.starsThisWeek, a.stars) || b.stars - a.stars
    );
    const maxStars = Math.max(1, ...combined.map((r) => r.stars));
    return combined.map((item) => ({
      item,
      isCurrent: item.repo === repo.repo,
      starsPct: Math.max(6, Math.round((item.stars / maxStars) * 100)),
    }));
  })();

  const handleCopyText = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  const specRows = [
    {
      label: "Form",
      value:
        repo.forms?.length > 0
          ? repo.forms.map(formatSlugTitle).join(", ")
          : null,
    },
    {
      label: "Runs on",
      value:
        repo.platforms?.length > 0
          ? repo.platforms.map(formatSlugTitle).join(", ")
          : null,
    },
    {
      label: "Setup",
      value: setupWorkflows.length > 0 ? setupWorkflows.join(", ") : null,
    },
    {
      label: "Works with",
      value:
        repo.worksWith?.length > 0
          ? repo.worksWith.map(formatSlugTitle).join(", ")
          : null,
    },
    {
      label: "License",
      value: repo.license || "No license",
    },
    {
      label: "Language",
      value: repo.language || "Unspecified",
    },
  ].filter((r) => Boolean(r.value));

  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-16">
      {/* Breadcrumb Bar */}
      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex flex-wrap items-center justify-between gap-3"
      >
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
        >
          <span aria-hidden="true">←</span>
          <span>Back to directory</span>
        </button>

        {repo.area && (
          <div className="flex items-center gap-1.5 text-xs text-[#6b7280] dark:text-[#9ca3af]">
            <Link
              href={`/area/${encodeURIComponent(repo.area)}`}
              className="transition-colors hover:text-[#111827] dark:hover:text-[#f3f4f6]"
            >
              {formatAreaLabel(repo.area)}
            </Link>
            {repo.subarea && (
              <>
                <span aria-hidden="true">/</span>
                <Link
                  href={`/area/${encodeURIComponent(repo.area)}?sa=${encodeURIComponent(repo.subarea)}`}
                  className="font-medium text-[#111827] transition-colors hover:text-[#15803d] dark:text-[#f3f4f6] dark:hover:text-emerald-400"
                >
                  {formatSlugTitle(repo.subarea)}
                </Link>
              </>
            )}
          </div>
        )}
      </nav>

      {/* Primary Header Card */}
      <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <OwnerAvatar owner={owner} ownerId={repo.ownerId} size={56} />
            <div className="min-w-0">
              <h1 className="break-words text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                {name}
              </h1>
              <div className="mt-0.5 text-sm text-[#6b7280] dark:text-[#9ca3af]">
                by {owner}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#111827] px-3.5 text-xs font-medium text-white transition-opacity hover:opacity-90 dark:bg-[#f3f4f6] dark:text-[#111827]"
            >
              <GitHubIcon size={14} />
              <span>GitHub ↗</span>
            </a>

            {repo.homepage && (
              <a
                href={repo.homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
              >
                Website ↗
              </a>
            )}

            <button
              type="button"
              onClick={() =>
                handleCopyText(
                  "share",
                  typeof window !== "undefined" ? window.location.href : githubUrl
                )
              }
              className="inline-flex h-9 items-center rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
            >
              {copiedKey === "share" ? "Copied link" : "Share"}
            </button>

            <button
              type="button"
              onClick={() => toggleSaved(repo.repo)}
              aria-pressed={saved}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                saved
                  ? "border-[#15803d]/40 bg-[#eef7f1] text-[#15803d] dark:border-emerald-700 dark:bg-[#18281f] dark:text-emerald-400"
                  : "border-[#e5e7eb] bg-[#ffffff] text-[#111827] hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
              }`}
            >
              <BookmarkIcon size={13} filled={saved} />
              <span>{saved ? "Saved" : "Save"}</span>
            </button>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#111827] dark:text-[#f3f4f6]">
          {repo.line || repo.description || "No summary provided"}
        </p>
        {repo.description && repo.line && repo.description !== repo.line && (
          <p className="mt-1.5 text-xs leading-relaxed text-[#6b7280] dark:text-[#9ca3af]">
            {repo.description}
          </p>
        )}

        {/* Quiet Tabular Metadata Strip */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#e5e7eb] pt-3 text-xs text-[#6b7280] tabular-nums dark:border-[#26292e] dark:text-[#9ca3af]">
          <span className="inline-flex items-center gap-1 font-medium text-[#111827] dark:text-[#f3f4f6]">
            <StarIcon size={13} filled className="text-[#ca8a04]" />
            <span>{formatNumber(repo.stars)} stars</span>
          </span>

          <span className="inline-flex items-center gap-1 font-medium text-[#15803d] dark:text-emerald-400">
            <TrendUpIcon size={13} />
            <span>+{formatNumber(repo.starsThisWeek)} a week</span>
          </span>

          <span>{formatNumber(repo.forks)} forks</span>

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

          <span>{repo.license || "No license"}</span>

          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${activity.dotClass}`}
            />
            <span>updated {updatedLabel}</span>
          </span>

          {repo.picks > 1 && (
            <span className="font-mono text-[#15803d] dark:text-emerald-400">
              picked {repo.picks}×
            </span>
          )}
        </div>
      </section>

      {/* Two-Column Editorial Content */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        {/* Left Main Column */}
        <div className="min-w-0 space-y-6">
          {/* Quick Install & Actions */}
          <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e7eb] pb-3 dark:border-[#26292e]">
              <h2 className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
                Get started
              </h2>
              <div className="flex flex-wrap items-center gap-1">
                {Object.values(installMeta.commands).map((cmd) => {
                  const active = activeTab === cmd.id;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onClick={() => setSelectedInstallTab(cmd.id)}
                      className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
                        active
                          ? "bg-[#eef7f1] font-semibold text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400"
                          : "text-[#6b7280] hover:bg-[#f4f5f6] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6]"
                      }`}
                    >
                      {cmd.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 flex min-w-0 items-center justify-between gap-2 rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-2 dark:border-[#26292e] dark:bg-[#0f1112]">
              <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-[#111827] dark:text-[#f3f4f6]">
                {activeInstall.command}
              </code>
              <button
                type="button"
                onClick={() => handleCopyText("install", activeInstall.command)}
                className="shrink-0 rounded-md border border-[#e5e7eb] bg-[#ffffff] px-2.5 py-1 text-[11px] font-medium text-[#111827] transition-colors hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
              >
                {copiedKey === "install" ? "Copied" : "Copy"}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <a
                href={`${githubUrl}/archive/HEAD.zip`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-2 text-center font-medium text-[#111827] transition-colors hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
              >
                Download ZIP
              </a>
              <a
                href={`${githubUrl}/releases`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-2 text-center font-medium text-[#111827] transition-colors hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
              >
                Releases ↗
              </a>
              <a
                href={`${githubUrl}/issues?q=is%3Aopen+label%3A%22good+first+issue%22`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-2 text-center font-medium text-[#111827] transition-colors hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
              >
                Good first issues
              </a>
              <button
                type="button"
                onClick={() => handleCopyText("badge", badgeSnippet)}
                className="rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-2 font-medium text-[#111827] transition-colors hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
              >
                {copiedKey === "badge" ? "Copied badge" : "Copy badge"}
              </button>
            </div>
          </section>

          {/* Subarea Peer Comparison Table */}
          {comparisonRows.length > 1 && (
            <section className="min-w-0 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
                  How it compares{" "}
                  {repo.subarea ? `in ${formatSlugTitle(repo.subarea)}` : ""}
                </h2>
                <span className="font-mono text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                  #{vitals.subareaRank} of {vitals.subareaTotal} by heat
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e5e7eb] text-[#6b7280] dark:border-[#26292e] dark:text-[#9ca3af]">
                      <th className="py-2 pr-3 font-medium">Repository</th>
                      <th className="py-2 pr-3 font-medium">Stars</th>
                      <th className="py-2 pr-3 font-medium">Weekly gain</th>
                      <th className="py-2 pr-3 font-medium">Form</th>
                      <th className="py-2 font-medium">License</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5e7eb] tabular-nums dark:divide-[#26292e]">
                    {comparisonRows.map(({ item, isCurrent, starsPct }) => (
                      <tr
                        key={item.repo}
                        className={
                          isCurrent
                            ? "bg-[#eef7f1] dark:bg-[#18281f]"
                            : "hover:bg-[#f9fafb] dark:hover:bg-[#1f2226]/50"
                        }
                      >
                        <td className="py-2.5 pr-3">
                          <Link
                            href={getRepoPath(item.repo)}
                            className="flex items-center gap-2 font-medium text-[#111827] hover:underline dark:text-[#f3f4f6]"
                          >
                            <OwnerAvatar
                              owner={splitRepoName(item.repo).owner}
                              ownerId={item.ownerId}
                              size={24}
                              className="h-6 w-6"
                            />
                            <span className="truncate">{item.repo}</span>
                            {isCurrent && (
                              <span className="rounded bg-[#dcfce7] px-1.5 py-0.5 text-[10px] font-medium text-[#15803d] dark:bg-emerald-950 dark:text-emerald-400">
                                current
                              </span>
                            )}
                          </Link>
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#e5e7eb] dark:bg-[#26292e]">
                              <div
                                className="h-full rounded-full bg-[#15803d] dark:bg-emerald-500"
                                style={{ width: `${starsPct}%` }}
                              />
                            </div>
                            <span className="font-mono">
                              {formatCompactNumber(item.stars)}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[#15803d] dark:text-emerald-400">
                          +{formatCompactNumber(item.starsThisWeek)}/wk
                        </td>
                        <td className="py-2.5 pr-3 text-[#6b7280] dark:text-[#9ca3af]">
                          {item.forms?.[0] ? formatSlugTitle(item.forms[0]) : "—"}
                        </td>
                        <td className="py-2.5 font-mono text-[#6b7280] dark:text-[#9ca3af]">
                          {item.license || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Full Rendered GitHub README */}
          <section className="min-w-0 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
            <div className="flex items-center justify-between border-b border-[#e5e7eb] pb-3 dark:border-[#26292e]">
              <div className="flex items-center gap-2">
                <h2 className="font-mono text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
                  README.md
                </h2>
                {readmeState.repo === repo.repo &&
                  readmeState.status === "loaded" && (
                    <span className="font-mono text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                      {readmeState.branch}
                    </span>
                  )}
              </div>

              <button
                type="button"
                onClick={() => setReadmeCollapsed((prev) => !prev)}
                className="rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-2.5 py-1 text-xs font-medium text-[#111827] transition-colors hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
              >
                {readmeCollapsed ? "Show README" : "Collapse"}
              </button>
            </div>

            {!readmeCollapsed && (
              <div className="mt-4">
                {isReadmeLoading ? (
                  <div className="space-y-2.5 py-2">
                    <div className="h-5 w-1/3 rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                    <div className="h-3.5 w-full rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                    <div className="h-3.5 w-5/6 rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                    <div className="h-24 w-full rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                  </div>
                ) : readmeState.status === "error" ? (
                  <p className="text-xs text-[#6b7280] dark:text-[#9ca3af]">
                    {readmeState.error}.{" "}
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#15803d] underline dark:text-emerald-400"
                    >
                      View on GitHub ↗
                    </a>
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

        {/* Right Metadata Rail */}
        <aside className="min-w-0 space-y-4">
          {/* Real Growth & Timeline Ledger */}
          <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
            <h2 className="text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
              Momentum & timeline
            </h2>

            <div className="mt-3 space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#6b7280] dark:text-[#9ca3af]">
                    Subarea rank
                  </span>
                  <span className="font-mono font-semibold text-[#15803d] tabular-nums dark:text-emerald-400">
                    #{vitals.subareaRank} of {vitals.subareaTotal}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e5e7eb] dark:bg-[#26292e]">
                  <div
                    className="h-full rounded-full bg-[#15803d] dark:bg-emerald-500"
                    style={{ width: `${vitals.momentumPct}%` }}
                  />
                </div>
              </div>

              <dl className="divide-y divide-[#e5e7eb] border-t border-[#e5e7eb] text-xs tabular-nums dark:divide-[#26292e] dark:border-[#26292e]">
                <div className="flex items-center justify-between py-2">
                  <dt className="text-[#6b7280] dark:text-[#9ca3af]">
                    Heat score
                  </dt>
                  <dd className="font-mono font-medium text-[#111827] dark:text-[#f3f4f6]">
                    {heatScore.toFixed(2)}
                  </dd>
                </div>

                {repo.starsWhenPicked !== null && (
                  <div className="flex items-center justify-between py-2">
                    <dt className="text-[#6b7280] dark:text-[#9ca3af]">
                      Since picked
                    </dt>
                    <dd className="font-mono font-medium text-[#111827] dark:text-[#f3f4f6]">
                      {formatCompactNumber(repo.starsWhenPicked)} →{" "}
                      {formatCompactNumber(repo.stars)}
                      {vitals.starGrowthSincePick > 0 && (
                        <span className="ml-1 text-[#15803d] dark:text-emerald-400">
                          (+{formatCompactNumber(vitals.starGrowthSincePick)})
                        </span>
                      )}
                    </dd>
                  </div>
                )}

                <div className="flex items-center justify-between py-2">
                  <dt className="text-[#6b7280] dark:text-[#9ca3af]">Created</dt>
                  <dd className="font-mono text-[#111827] dark:text-[#f3f4f6]">
                    {repo.createdAt ? repo.createdAt.slice(0, 10) : "—"}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-2">
                  <dt className="text-[#6b7280] dark:text-[#9ca3af]">
                    First picked
                  </dt>
                  <dd className="font-mono text-[#111827] dark:text-[#f3f4f6]">
                    {repo.firstSeen || "—"}
                  </dd>
                </div>

                <div className="flex items-center justify-between py-2">
                  <dt className="text-[#6b7280] dark:text-[#9ca3af]">
                    Latest push
                  </dt>
                  <dd className="font-mono text-[#111827] dark:text-[#f3f4f6]">
                    {repo.pushedAt ? repo.pushedAt.slice(0, 10) : "—"}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Signal Checks */}
          <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
            <h2 className="text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
              Signal checks
            </h2>
            <ul className="mt-3 divide-y divide-[#e5e7eb] text-xs dark:divide-[#26292e]">
              {signals.checks.map((check) => (
                <li
                  key={check.id}
                  className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                >
                  <div>
                    <div className="font-medium text-[#111827] dark:text-[#f3f4f6]">
                      {check.label}{" "}
                      <span className="font-normal text-[#6b7280] dark:text-[#9ca3af]">
                        ({check.rule})
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                      {check.detail}
                    </div>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold ${
                      !check.applicable
                        ? "bg-[#f4f5f6] text-[#6b7280] dark:bg-[#26292e] dark:text-[#9ca3af]"
                        : check.passed
                          ? "bg-[#eef7f1] text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400"
                          : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    {!check.applicable ? "—" : check.passed ? "✓" : "✗"}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Replaces (Alternatives) */}
          {repo.alternativeTo?.length > 0 && (
            <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
                <SwapIcon size={13} className="text-[#15803d] dark:text-emerald-400" />
                <span>Open-source alternative to</span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {repo.alternativeTo.map((product) => (
                  <Link
                    key={product}
                    href={getAlternativePath(product)}
                    className="rounded-md border border-[#15803d]/35 bg-[#eef7f1] px-2.5 py-1 text-xs font-medium text-[#15803d] transition-colors hover:bg-[#dcfce7] dark:border-emerald-800 dark:bg-[#18281f] dark:text-emerald-400 dark:hover:bg-emerald-950"
                  >
                    {product}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Specifications */}
          <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
            <h2 className="text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
              Specifications
            </h2>
            <dl className="mt-2.5 divide-y divide-[#e5e7eb] text-xs dark:divide-[#26292e]">
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0"
                >
                  <dt className="shrink-0 text-[#6b7280] dark:text-[#9ca3af]">
                    {row.label}
                  </dt>
                  <dd className="text-right font-medium text-[#111827] dark:text-[#f3f4f6]">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Topics */}
          {allTopics.length > 0 && (
            <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
              <h2 className="text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
                Topics
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {allTopics.map((topic) => (
                  <Link
                    key={topic}
                    href={`/?q=${encodeURIComponent(topic)}`}
                    onClick={() => setSearchQuery(topic)}
                    className="rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-2 py-0.5 text-xs text-[#6b7280] transition-colors hover:text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
                  >
                    {topic}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Community Discussions */}
          <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
            <h2 className="text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
              Community discussions
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <a
                href={`https://hn.algolia.com/?q=${encodeURIComponent(repo.repo)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
              >
                Hacker News ↗
              </a>
              <a
                href={`https://www.reddit.com/search/?q=${encodeURIComponent(repo.repo)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
              >
                Reddit ↗
              </a>
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
