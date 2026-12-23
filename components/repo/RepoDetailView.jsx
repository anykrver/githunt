"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useState } from "react";
import {
  BookmarkIcon,
  ChevronDownIcon,
  GitHubIcon,
  MailIcon,
  StarIcon,
  SwapIcon,
  TrendUpIcon,
} from "@/components/Icons";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import OwnerAvatar from "@/components/OwnerAvatar";
import RankDeltaBadge from "@/components/RankDeltaBadge";
import { useRepos } from "@/components/RepoProvider";
import { getSetupWorkflows } from "@/lib/catalogEngine";
import {
  calculateTrendingScore,
  computeVitalSigns,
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
  getStarsToday,
  normalizeRepo,
  splitRepoName,
} from "@/lib/repos";

function buildTldrSummary(repo, setupWorkflows) {
  const { name } = splitRepoName(repo.repo);
  const category = repo.subarea
    ? formatSlugTitle(repo.subarea)
    : repo.area
      ? formatAreaLabel(repo.area)
      : "open-source";
  const licenseText = repo.license ? `${repo.license}-licensed` : "open-source";
  const formList = (repo.forms || []).slice(0, 2).map(formatSlugTitle);
  const formText =
    formList.length > 0 ? formList.join(" / ").toLowerCase() : "project";
  const platformText =
    repo.platforms?.length > 0
      ? ` for ${repo.platforms.slice(0, 3).map(formatSlugTitle).join(", ")}`
      : "";
  const langText = repo.language ? ` written in ${repo.language}` : "";
  const altText =
    repo.alternativeTo?.length > 0
      ? ` Built as an open-source alternative to ${repo.alternativeTo.slice(0, 3).join(", ")}.`
      : "";
  const worksText =
    repo.worksWith?.length > 0
      ? ` Integrates with ${repo.worksWith.slice(0, 3).map(formatSlugTitle).join(", ")}.`
      : "";
  const workflowText =
    setupWorkflows.length > 0
      ? ` Workflow: ${setupWorkflows.slice(0, 3).join(", ").toLowerCase()}.`
      : "";

  return `${name} is a ${licenseText} ${category.toLowerCase()} ${formText}${langText}${platformText}.${altText}${worksText}${workflowText}`.trim();
}

export default function RepoDetailView({ repoSlug }) {
  const router = useRouter();
  const {
    repos,
    globalAreas,
    alternativesCatalog,
    loading,
    referenceNowMs,
    isSaved,
    toggleSaved,
    setSearchQuery,
    setNewsletterOpen,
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
  const [readmeExpanded, setReadmeExpanded] = useState(true);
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

  const installMeta = useMemo(
    () => (repo ? getInstallCommands(repo.repo, repo.language) : null),
    [repo]
  );

  const primaryAlternativeEntry = useMemo(() => {
    if (!repo?.alternativeTo?.length) return null;
    const target = repo.alternativeTo[0].toLowerCase();
    return (
      alternativesCatalog.find((entry) => entry.name.toLowerCase() === target) ||
      null
    );
  }, [repo, alternativesCatalog]);

  const relatedDiscoveryRepos = useMemo(() => {
    if (!repo) return [];
    if (primaryAlternativeEntry) {
      return primaryAlternativeEntry.repos
        .filter((item) => item.repo !== repo.repo)
        .slice(0, 4);
    }
    return (vitals?.topPeers || [])
      .filter((item) => item.repo !== repo.repo)
      .slice(0, 4);
  }, [repo, primaryAlternativeEntry, vitals]);

  const sidebarSpotlightRepos = useMemo(
    () => relatedDiscoveryRepos.slice(0, 3),
    [relatedDiscoveryRepos]
  );

  const categoryCards = useMemo(() => {
    if (!repo || !globalAreas?.length) return [];
    const getAreaSlug = (item) =>
      String(item?.value || item?.slug || "").trim();
    const ordered = [];
    const currentArea = globalAreas.find(
      (a) =>
        repo.area &&
        getAreaSlug(a).toLowerCase() === String(repo.area).toLowerCase()
    );
    if (currentArea) ordered.push(currentArea);
    for (const areaItem of globalAreas) {
      if (ordered.length >= 2) break;
      const candidateSlug = getAreaSlug(areaItem);
      if (
        candidateSlug &&
        !ordered.some((existing) => getAreaSlug(existing) === candidateSlug)
      ) {
        ordered.push(areaItem);
      }
    }

    return ordered.map((areaItem) => {
      const slug = getAreaSlug(areaItem);
      const sampleNames = repos
        .filter(
          (r) =>
            r.area &&
            r.area.toLowerCase() === slug.toLowerCase() &&
            r.repo !== repo.repo
        )
        .slice(0, 3)
        .map((r) => splitRepoName(r.repo).name);
      return {
        ...areaItem,
        slug,
        sampleNames,
      };
    });
  }, [repo, globalAreas, repos]);

  if (loading && !repo) {
    return (
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-8">
        <div className="mb-6 h-4 w-64 rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-x-14">
          <div className="space-y-6">
            <div className="h-44 rounded-xl bg-[#ffffff] dark:bg-[#17191b]" />
            <div className="h-64 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
          </div>
          <div className="h-80 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
        </div>
      </main>
    );
  }

  if (!repo || !vitals || !installMeta) {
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
  const starsToday = getStarsToday(repo);
  const setupWorkflows = getSetupWorkflows(repo);
  const allTopics = Array.from(
    new Set([...(repo.tags || []), ...(repo.topics || [])])
  );

  const activeTab = selectedInstallTab || installMeta.recommended;
  const activeInstall =
    installMeta.commands[activeTab] || installMeta.commands.git;
  const isReadmeLoading = readmeState.repo !== repo.repo;

  const badgeSnippet = `[![Featured on Githunt](https://img.shields.io/badge/Githunt-worth%20a%20look-15803d)](${typeof window !== "undefined" ? window.location.href : `https://githunt-vert.vercel.app${getRepoPath(repo.repo)}`})`;

  const tldrText = buildTldrSummary(repo, setupWorkflows);

  const comparisonRows = (() => {
    const others = vitals.topPeers
      .filter((p) => p.repo !== repo.repo)
      .slice(0, 4);
    const combined = [repo, ...others];
    combined.sort(
      (a, b) =>
        calculateTrendingScore(b) - calculateTrendingScore(a) ||
        b.stars - a.stars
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

  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-16">
      {/* Breadcrumb Bar */}
      <nav
        aria-label="Breadcrumb"
        className="mb-8 flex flex-wrap items-center justify-between gap-3"
      >
        <ol className="flex min-w-0 flex-wrap items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#6b7280] dark:text-[#9ca3af]">
          <li>
            <Link
              href="/"
              className="transition-colors hover:text-[#111827] dark:hover:text-[#f3f4f6]"
            >
              Home
            </Link>
          </li>
          {repo.area && (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href={`/area/${encodeURIComponent(repo.area)}`}
                  className="transition-colors hover:text-[#111827] dark:hover:text-[#f3f4f6]"
                >
                  {formatAreaLabel(repo.area)}
                </Link>
              </li>
            </>
          )}
          {repo.subarea && repo.area && (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href={`/area/${encodeURIComponent(repo.area)}?sa=${encodeURIComponent(repo.subarea)}`}
                  className="transition-colors hover:text-[#111827] dark:hover:text-[#f3f4f6]"
                >
                  {formatSlugTitle(repo.subarea)}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true">/</li>
          <li className="truncate font-medium text-[#111827] dark:text-[#f3f4f6]">
            {name}
          </li>
        </ol>

        <button
          type="button"
          onClick={handleBack}
          className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-[#e5e7eb] bg-[#ffffff] px-2.5 text-xs font-medium text-[#4b5563] transition-colors hover:bg-[#f4f5f6] hover:text-[#111827] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6]"
        >
          <span aria-hidden="true">←</span>
          <span>Back</span>
        </button>
      </nav>

      {/* Two-Column Editorial Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-x-14">
        {/* Left Main Editorial Column */}
        <div className="min-w-0 space-y-8">
          {/* Borderless Product Hero */}
          <header className="min-w-0">
            <div className="flex items-start gap-4 sm:gap-5">
              <OwnerAvatar
                owner={owner}
                ownerId={repo.ownerId}
                size={72}
                className="rounded-2xl border border-[#e5e7eb] dark:border-[#26292e]"
              />
              <div className="min-w-0 flex-1 pt-0.5">
                <h1 className="break-words text-3xl font-semibold leading-tight tracking-tight text-[#111827] sm:text-4xl dark:text-[#f3f4f6]">
                  {name}
                </h1>

                {repo.alternativeTo?.length > 0 ? (
                  <p className="mt-1.5 text-base font-medium leading-7 text-[#4b5563] dark:text-[#9ca3af]">
                    Open-source alternative to{" "}
                    {repo.alternativeTo.map((product, idx) => (
                      <Fragment key={product}>
                        {idx > 0 && ", "}
                        <Link
                          href={getAlternativePath(product)}
                          className="border-b border-[#d1d5db] text-[#111827] transition-colors hover:border-[#15803d] hover:text-[#15803d] dark:border-[#4b5563] dark:text-[#f3f4f6] dark:hover:border-emerald-400 dark:hover:text-emerald-400"
                        >
                          {product}
                        </Link>
                      </Fragment>
                    ))}
                  </p>
                ) : (
                  <p className="mt-1.5 font-mono text-xs text-[#6b7280] dark:text-[#9ca3af]">
                    {repo.repo}
                  </p>
                )}
              </div>
            </div>

            {/* Project Facts (2 clean lines, tabular-nums) */}
            <div
              aria-label="Project facts"
              className="mt-5 space-y-1.5 text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]"
            >
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
                <span className="inline-flex items-center gap-1 font-medium text-[#111827] dark:text-[#f3f4f6]">
                  <StarIcon size={13} filled className="text-[#ca8a04]" />
                  <span>{formatNumber(repo.stars)} stars</span>
                </span>

                {(starsToday > 0 || repo.starsThisWeek > 0) && (
                  <span className="inline-flex items-center gap-1 font-medium text-[#15803d] dark:text-emerald-400">
                    <TrendUpIcon size={13} />
                    <span>
                      {starsToday > 0
                        ? `+${formatNumber(starsToday)} today`
                        : `+${formatNumber(repo.starsThisWeek)} this week`}
                    </span>
                  </span>
                )}

                <span>{repo.license || "No license"}</span>

                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${activity.dotClass}`}
                  />
                  <span
                    className={
                      activity.level === "active"
                        ? "font-medium text-[#15803d] dark:text-emerald-400"
                        : ""
                    }
                  >
                    Updated {updatedLabel}
                  </span>
                </span>

                <span>{formatNumber(repo.forks)} forks</span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px]">
                {repo.rank && (
                  <span className="inline-flex items-center gap-1.5 text-[#111827] dark:text-[#e5e7eb]">
                    <span>Rank #{repo.rank}</span>
                    <RankDeltaBadge delta={repo.rankDelta} />
                  </span>
                )}
                {repo.language && (
                  <span className="inline-flex items-center gap-1.5 text-[#4b5563] dark:text-[#d1d5db]">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: getLanguageColor(repo.language) }}
                    />
                    <span>{repo.language}</span>
                  </span>
                )}
                {repo.firstSeen && <span>Picked {repo.firstSeen}</span>}
                {repo.createdAt && (
                  <span>Created {repo.createdAt.slice(0, 10)}</span>
                )}
              </div>
            </div>

            {/* Pitch */}
            <div className="mt-4 max-w-[68ch] space-y-2">
              <p className="text-base leading-7 text-[#111827] dark:text-[#e5e7eb]">
                {repo.line || repo.description || "No summary provided."}
              </p>
              {repo.description && repo.line && repo.description !== repo.line && (
                <p className="text-sm leading-6 text-[#4b5563] dark:text-[#9ca3af]">
                  {repo.description}
                </p>
              )}
            </div>

            {/* CTA Action Row (Freefall split-button pattern) */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {repo.homepage && (
                <a
                  href={repo.homepage}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[#15803d] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#166534] dark:bg-emerald-500 dark:text-[#09120c] dark:hover:bg-emerald-400"
                >
                  <span>Visit website</span>
                  <span aria-hidden="true">↗</span>
                </a>
              )}

              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex h-10 items-center overflow-hidden rounded-md text-xs font-medium transition-colors ${
                  repo.homepage
                    ? "border border-[#e5e7eb] bg-[#ffffff] text-[#111827] hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                    : "bg-[#15803d] font-semibold text-white hover:bg-[#166534] dark:bg-emerald-500 dark:text-[#09120c] dark:hover:bg-emerald-400"
                }`}
              >
                <span className="inline-flex items-center gap-2 px-3.5">
                  <GitHubIcon size={14} />
                  <span>GitHub</span>
                </span>
                <span
                  className={`inline-flex h-full items-center gap-1 border-l px-3 font-mono tabular-nums ${
                    repo.homepage
                      ? "border-[#e5e7eb] text-[#4b5563] dark:border-[#26292e] dark:text-[#d1d5db]"
                      : "border-white/20 dark:border-[#09120c]/20"
                  }`}
                >
                  <StarIcon size={12} filled={!repo.homepage} />
                  <span>{formatCompactNumber(repo.stars)}</span>
                </span>
              </a>

              <button
                type="button"
                onClick={() => toggleSaved(repo.repo)}
                aria-pressed={saved}
                className={`inline-flex h-10 items-center gap-1.5 rounded-md border px-3.5 text-xs font-medium transition-colors ${
                  saved
                    ? "border-[#15803d]/40 bg-[#eef7f1] text-[#15803d] dark:border-emerald-700 dark:bg-[#18281f] dark:text-emerald-400"
                    : "border-[#e5e7eb] bg-[#ffffff] text-[#111827] hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                }`}
              >
                <BookmarkIcon size={13} filled={saved} />
                <span>{saved ? "Saved" : "Save"}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleCopyText(
                    "share",
                    typeof window !== "undefined"
                      ? window.location.href
                      : githubUrl
                  )
                }
                className="inline-flex h-10 items-center rounded-md border border-[#e5e7eb] bg-[#ffffff] px-3.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
              >
                {copiedKey === "share" ? "Copied link" : "Share"}
              </button>
            </div>
          </header>

          {/* TL;DR Left-Accent Callout (matching Freefall TL;DR) */}
          <section
            aria-label="TL;DR"
            className="max-w-[68ch] border-l-2 border-l-[#15803d] py-1 pl-5 dark:border-l-emerald-500"
          >
            <div className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#15803d] dark:text-emerald-400">
              TL;DR
            </div>
            <p className="mt-2 text-sm leading-6 text-[#374151] dark:text-[#d1d5db]">
              {tldrText}
            </p>
          </section>

          {/* Quick Start Install Snippet */}
          <section className="min-w-0">
            <h2 className="mb-3 text-base font-semibold text-[#111827] dark:text-[#f3f4f6]">
              Quick start
            </h2>

            <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e7eb] bg-[#f9fafb] px-4 py-2 dark:border-[#26292e] dark:bg-[#111315]">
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
                            : "text-[#6b7280] hover:bg-[#eaeced] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6]"
                        }`}
                      >
                        {cmd.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyText("install", activeInstall.command)}
                  className="shrink-0 rounded-md border border-[#e5e7eb] bg-[#ffffff] px-2.5 py-1 font-mono text-[11px] font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
                >
                  {copiedKey === "install" ? "Copied" : "Copy"}
                </button>
              </div>

              <div className="flex min-w-0 items-center px-4 py-3">
                <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-[#111827] dark:text-[#f3f4f6]">
                  {activeInstall.command}
                </code>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-[#e5e7eb] bg-[#f9fafb] px-4 py-2.5 text-xs sm:grid-cols-4 dark:border-[#26292e] dark:bg-[#111315]">
                <a
                  href={`${githubUrl}/archive/HEAD.zip`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md border border-[#e5e7eb] bg-[#ffffff] px-3 py-1.5 text-center font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
                >
                  Download ZIP
                </a>
                <a
                  href={`${githubUrl}/releases`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md border border-[#e5e7eb] bg-[#ffffff] px-3 py-1.5 text-center font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
                >
                  Releases ↗
                </a>
                <a
                  href={`${githubUrl}/issues?q=is%3Aopen+label%3A%22good+first+issue%22`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md border border-[#e5e7eb] bg-[#ffffff] px-3 py-1.5 text-center font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
                >
                  Good first issues
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyText("badge", badgeSnippet)}
                  className="rounded-md border border-[#e5e7eb] bg-[#ffffff] px-3 py-1.5 font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
                >
                  {copiedKey === "badge" ? "Copied badge" : "Copy badge"}
                </button>
              </div>
            </div>
          </section>

          {/* Expandable Full Documentation Card */}
          <section className="min-w-0 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]">
            <button
              type="button"
              onClick={() => setReadmeExpanded((prev) => !prev)}
              aria-expanded={readmeExpanded}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#f9fafb] dark:hover:bg-[#1c1f23]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
                    {readmeExpanded ? "Repository README" : "Read the full README"}
                  </span>
                  {readmeState.repo === repo.repo &&
                    readmeState.status === "loaded" && (
                      <span className="rounded border border-[#e5e7eb] bg-[#f4f5f6] px-1.5 py-0.5 font-mono text-[10px] text-[#6b7280] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
                        {readmeState.branch}
                      </span>
                    )}
                </div>
                <p className="mt-0.5 text-xs text-[#6b7280] dark:text-[#9ca3af]">
                  Project documentation, installation, and usage guide from GitHub
                </p>
              </div>

              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#f4f5f6] text-[#4b5563] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
                <ChevronDownIcon
                  size={13}
                  className={`transition-transform ${readmeExpanded ? "rotate-180" : ""}`}
                />
              </span>
            </button>

            {readmeExpanded && (
              <div className="border-t border-[#e5e7eb] px-5 py-5 dark:border-[#26292e]">
                <div className="max-w-[70ch]">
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
              </div>
            )}
          </section>

          {/* Looking for More (4-Card Alternative / Peer Grid matching Freefall) */}
          {relatedDiscoveryRepos.length > 0 && (
            <section className="min-w-0">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6b7280] dark:text-[#9ca3af]">
                    Looking for more
                  </div>
                  <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                    {primaryAlternativeEntry
                      ? `Other ways to replace ${primaryAlternativeEntry.name}`
                      : `More top tools in ${repo.subarea ? formatSlugTitle(repo.subarea) : formatAreaLabel(repo.area)}`}
                  </h2>
                </div>

                {primaryAlternativeEntry ? (
                  <Link
                    href={getAlternativePath(primaryAlternativeEntry.name)}
                    className="text-xs font-medium text-[#15803d] hover:underline dark:text-emerald-400"
                  >
                    All {primaryAlternativeEntry.count} {primaryAlternativeEntry.name}{" "}
                    alternatives →
                  </Link>
                ) : (
                  repo.area && (
                    <Link
                      href={`/area/${encodeURIComponent(repo.area)}${repo.subarea ? `?sa=${encodeURIComponent(repo.subarea)}` : ""}`}
                      className="text-xs font-medium text-[#15803d] hover:underline dark:text-emerald-400"
                    >
                      Explore {formatAreaLabel(repo.area)} →
                    </Link>
                  )
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {relatedDiscoveryRepos.map((peer, idx) => {
                  const { owner: peerOwner, name: peerName } = splitRepoName(
                    peer.repo
                  );
                  return (
                    <Link
                      key={peer.repo}
                      href={getRepoPath(peer.repo)}
                      className="flex flex-col justify-between rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 transition-colors hover:border-[#d1d5db] hover:bg-[#f9fafb] dark:border-[#26292e] dark:bg-[#17191b] dark:hover:border-[#374151] dark:hover:bg-[#1c1f23]"
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <OwnerAvatar
                            owner={peerOwner}
                            ownerId={peer.ownerId}
                            size={32}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-[15px] font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                              {peerName}
                            </div>
                            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#6b7280] dark:text-[#9ca3af]">
                              #{idx + 2} in{" "}
                              {repo.subarea
                                ? formatSlugTitle(repo.subarea)
                                : "category"}
                            </div>
                          </div>
                        </div>

                        <p className="mt-3 line-clamp-3 text-xs leading-5 text-[#6b7280] dark:text-[#9ca3af]">
                          {peer.line || peer.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-[#e5e7eb] pt-2.5 font-mono text-[11px] tabular-nums dark:border-[#26292e]">
                        <span className="text-[#111827] dark:text-[#f3f4f6]">
                          ☆ {formatNumber(peer.stars)}
                        </span>
                        <span className="text-[#15803d] dark:text-emerald-400">
                          +{formatCompactNumber(peer.starsThisWeek)}/wk
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Peer Comparison Table */}
          {comparisonRows.length > 1 && (
            <section className="min-w-0">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <h2 className="text-xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                  How it compares{" "}
                  {repo.subarea ? `in ${formatSlugTitle(repo.subarea)}` : ""}
                </h2>
                <span className="font-mono text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                  #{vitals.subareaRank} of {vitals.subareaTotal}
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e5e7eb] text-[#6b7280] dark:border-[#26292e] dark:text-[#9ca3af]">
                      <th className="px-4 py-2.5 font-medium">Repository</th>
                      <th className="px-3 py-2.5 font-medium">Stars</th>
                      <th className="px-3 py-2.5 font-medium">Weekly gain</th>
                      <th className="px-3 py-2.5 font-medium">Form</th>
                      <th className="px-4 py-2.5 font-medium">License</th>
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
                        <td className="px-4 py-2.5">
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
                              <span className="rounded bg-[#dcfce7] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#15803d] dark:bg-emerald-950 dark:text-emerald-400">
                                current
                              </span>
                            )}
                          </Link>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#e5e7eb] dark:bg-[#26292e]">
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
                        <td className="px-3 py-2.5 font-mono text-[#15803d] dark:text-emerald-400">
                          +{formatCompactNumber(item.starsThisWeek)}/wk
                        </td>
                        <td className="px-3 py-2.5 text-[#6b7280] dark:text-[#9ca3af]">
                          {item.forms?.[0] ? formatSlugTitle(item.forms[0]) : "—"}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[#6b7280] dark:text-[#9ca3af]">
                          {item.license || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* By Category Cards Grid */}
          {categoryCards.length > 0 && (
            <section className="min-w-0">
              <div className="mb-3">
                <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6b7280] dark:text-[#9ca3af]">
                  By Category
                </div>
                <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                  Open-source tools in these areas
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {categoryCards.map((areaCard) => (
                  <Link
                    key={areaCard.slug}
                    href={`/area/${encodeURIComponent(areaCard.slug)}`}
                    className="flex items-center justify-between gap-4 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 transition-colors hover:border-[#d1d5db] hover:bg-[#f9fafb] dark:border-[#26292e] dark:bg-[#17191b] dark:hover:border-[#374151] dark:hover:bg-[#1c1f23]"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
                        {areaCard.label}
                      </div>
                      {areaCard.sampleNames.length > 0 && (
                        <div className="mt-1 truncate text-xs text-[#6b7280] dark:text-[#9ca3af]">
                          {areaCard.sampleNames.join(" · ")}
                        </div>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                      {areaCard.count}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right 320px Rail (Freefall-aligned: Similar Tools + Replacements/Topics + Digest) */}
        <aside className="min-w-0 space-y-5">
          {/* Card Stack 1: Related Tools in Category */}
          {sidebarSpotlightRepos.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
                  Similar Tools
                </h2>
                {repo.area && (
                  <Link
                    href={`/area/${encodeURIComponent(repo.area)}${repo.subarea ? `?sa=${encodeURIComponent(repo.subarea)}` : ""}`}
                    className="text-[11px] font-medium text-[#15803d] hover:underline dark:text-emerald-400"
                  >
                    View all →
                  </Link>
                )}
              </div>

              <div className="space-y-3">
                {sidebarSpotlightRepos.map((peer) => {
                  const { owner: peerOwner, name: peerName } = splitRepoName(
                    peer.repo
                  );
                  return (
                    <Link
                      key={peer.repo}
                      href={getRepoPath(peer.repo)}
                      className="block rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 transition-colors hover:border-[#d1d5db] hover:bg-[#f9fafb] dark:border-[#26292e] dark:bg-[#17191b] dark:hover:border-[#374151] dark:hover:bg-[#1c1f23]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-3">
                          <OwnerAvatar
                            owner={peerOwner}
                            ownerId={peer.ownerId}
                            size={40}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                              {peerName}
                            </div>
                            <div className="truncate font-mono text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                              {peerOwner}
                            </div>
                          </div>
                        </div>
                        <span
                          aria-hidden="true"
                          className="shrink-0 text-xs text-[#6b7280] dark:text-[#9ca3af]"
                        >
                          ↗
                        </span>
                      </div>

                      <p className="mt-2.5 line-clamp-2 text-xs leading-5 text-[#4b5563] dark:text-[#9ca3af]">
                        {peer.line || peer.description}
                      </p>

                      <div className="mt-3 flex items-center gap-3 font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                        <span>☆ {formatNumber(peer.stars)}</span>
                        {peer.license && <span>· {peer.license}</span>}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Card 2: Replaces & Topics */}
          {(repo.alternativeTo?.length > 0 || allTopics.length > 0) && (
            <section className="space-y-4 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
              {repo.alternativeTo?.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#6b7280] dark:text-[#9ca3af]">
                    <SwapIcon
                      size={12}
                      className="text-[#15803d] dark:text-emerald-400"
                    />
                    <span>Replaces</span>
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
                </div>
              )}

              {allTopics.length > 0 && (
                <div
                  className={
                    repo.alternativeTo?.length > 0
                      ? "border-t border-[#e5e7eb] pt-4 dark:border-[#26292e]"
                      : ""
                  }
                >
                  <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#6b7280] dark:text-[#9ca3af]">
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
                </div>
              )}
            </section>
          )}

          {/* Card 3: Digest & Community */}
          <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
            <h2 className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
              New open-source projects by email
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#6b7280] dark:text-[#9ca3af]">
              High-momentum open-source releases, gathered and ranked daily.
            </p>
            <button
              type="button"
              onClick={() => setNewsletterOpen(true)}
              className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-[#15803d] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#166534] dark:bg-emerald-500 dark:text-[#09120c] dark:hover:bg-emerald-400"
            >
              <MailIcon size={13} />
              <span>Subscribe</span>
            </button>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#e5e7eb] pt-3 dark:border-[#26292e]">
              <a
                href={`https://hn.algolia.com/?q=${encodeURIComponent(repo.repo)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-1.5 text-center text-xs font-medium text-[#111827] transition-colors hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
              >
                Hacker News ↗
              </a>
              <a
                href={`https://www.reddit.com/search/?q=${encodeURIComponent(repo.repo)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-1.5 text-center text-xs font-medium text-[#111827] transition-colors hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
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
