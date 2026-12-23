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
import RepoBreakdownSection from "@/components/repo/RepoBreakdownSection";
import { useRepos } from "@/components/RepoProvider";
import { buildRepoDescription } from "@/lib/repoDescriptionSchema";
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
  getLanguageColor,
  getRepoPath,
  getStarsToday,
  normalizeRepo,
  splitRepoName,
} from "@/lib/repos";

function formatVerifiedDate(dateInput) {
  if (!dateInput) return null;
  const ts = Date.parse(dateInput);
  if (Number.isNaN(ts)) return String(dateInput).slice(0, 10);
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(ts));
  } catch {
    return String(dateInput).slice(0, 10);
  }
}

export default function RepoDetailView({ repoSlug, initialRepo = null }) {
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
    if (!repoSlug) return initialRepo;
    const lower = repoSlug.toLowerCase();
    const match = repos.find((item) => item.repo.toLowerCase() === lower);
    if (match) return match;
    if (initialRepo) return initialRepo;
    if (!loading && repoSlug.includes("/")) {
      return normalizeRepo({ repo: repoSlug });
    }
    return null;
  }, [repos, repoSlug, initialRepo, loading]);

  const hasCuratedBreakdown = Boolean(repo?.breakdown);
  const [copiedKey, setCopiedKey] = useState(null);
  const [readmeToggleState, setReadmeToggleState] = useState({
    repo: null,
    expanded: null,
  });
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

  const structured = useMemo(
    () => (repo ? buildRepoDescription(repo, referenceNowMs) : null),
    [repo, referenceNowMs]
  );

  const vitals = useMemo(
    () => (repo ? computeVitalSigns(repo, repos) : null),
    [repo, repos]
  );

  const primaryAlternativeEntry = useMemo(() => {
    if (!repo?.alternativeTo?.length) return null;
    for (const altName of repo.alternativeTo) {
      const target = altName.toLowerCase();
      const entry = alternativesCatalog.find(
        (cand) => cand.name.toLowerCase() === target
      );
      if (entry && entry.repos.some((item) => item.repo !== repo.repo)) {
        return entry;
      }
    }
    const firstTarget = repo.alternativeTo[0].toLowerCase();
    return (
      alternativesCatalog.find(
        (entry) => entry.name.toLowerCase() === firstTarget
      ) || null
    );
  }, [repo, alternativesCatalog]);

  const alternativeCards = useMemo(() => {
    if (!repo || !repo.alternativeTo?.length) return [];
    const seen = new Set([repo.repo.toLowerCase()]);
    const collected = [];
    for (const altName of repo.alternativeTo) {
      const entry = alternativesCatalog.find(
        (cand) => cand.name.toLowerCase() === altName.toLowerCase()
      );
      if (!entry) continue;
      for (const peer of entry.repos) {
        if (collected.length >= 4) break;
        const lower = peer.repo.toLowerCase();
        if (seen.has(lower)) continue;
        seen.add(lower);
        collected.push(peer);
      }
    }
    return collected;
  }, [repo, alternativesCatalog]);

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
      if (ordered.length >= 3) break;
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
          <div className="h-72 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
        </div>
      </main>
    );
  }

  if (!repo || !structured || !vitals) {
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
  const githubUrl = structured.header.githubUrl;
  const activity = getActivityStatus(repo.pushedAt, referenceNowMs);
  const updatedLabel = formatRelativeTime(
    repo.pushedAt || repo.firstSeen,
    referenceNowMs
  );
  const verifiedLabel = formatVerifiedDate(structured.header.lastVerified);
  const starsToday = getStarsToday(repo);
  const allTopics = Array.from(
    new Set([...(repo.tags || []), ...(repo.topics || [])])
  );

  const readmeExpanded =
    readmeToggleState.repo === repo.repo && readmeToggleState.expanded !== null
      ? readmeToggleState.expanded
      : !hasCuratedBreakdown;

  const isReadmeLoading = readmeState.repo !== repo.repo;

  const badgeSnippet = `[![Featured on Githunt](https://img.shields.io/badge/Githunt-worth%20a%20look-15803d)](${typeof window !== "undefined" ? window.location.href : `https://githunt-vert.vercel.app${getRepoPath(repo.repo)}`})`;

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
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-20">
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

      {/* Top Two-Column Editorial Zone */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-x-14">
        {/* Left Primary Column */}
        <div className="min-w-0 space-y-8">
          {/* 1. Header & Metadata */}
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
                  {structured.header.name}
                </h1>

                {structured.header.alternativeTo.length > 0 ? (
                  <p className="mt-1.5 text-base font-medium leading-7 text-[#4b5563] dark:text-[#9ca3af]">
                    Open source alternative to{" "}
                    {structured.header.alternativeTo.map((product, idx) => (
                      <Fragment key={product}>
                        {idx > 0 &&
                          (idx === structured.header.alternativeTo.length - 1
                            ? " and "
                            : ", ")}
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

            {/* Project Facts Badges */}
            <div
              aria-label="Project facts"
              className="mt-5 space-y-1.5 text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]"
            >
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
                <span className="inline-flex items-center gap-1 font-medium text-[#111827] dark:text-[#f3f4f6]">
                  <StarIcon size={13} filled className="text-[#ca8a04]" />
                  <span>{formatCompactNumber(repo.stars)} stars</span>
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
                    {structured.header.activityLabel}
                  </span>
                </span>

                {repo.pushedAt && <span>Last push {updatedLabel}</span>}
              </div>

              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 font-mono text-[11px]">
                {verifiedLabel && <span>Last verified {verifiedLabel}</span>}
                {repo.rank && (
                  <span className="inline-flex items-center gap-1.5 text-[#111827] dark:text-[#e5e7eb]">
                    <span>Global rank #{repo.rank}</span>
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
              </div>
            </div>

            {/* Single Concise Tagline */}
            <p className="mt-4 max-w-[68ch] text-base leading-7 text-[#111827] dark:text-[#e5e7eb]">
              {structured.header.tagline}
            </p>

            {/* Primary CTA Buttons */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {structured.header.websiteUrl && (
                <a
                  href={structured.header.websiteUrl}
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
                  structured.header.websiteUrl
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
                    structured.header.websiteUrl
                      ? "border-[#e5e7eb] text-[#4b5563] dark:border-[#26292e] dark:text-[#d1d5db]"
                      : "border-white/20 dark:border-[#09120c]/20"
                  }`}
                >
                  <StarIcon size={12} filled={!structured.header.websiteUrl} />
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

          {/* 2. TL;DR Callout */}
          <section
            aria-label="TL;DR"
            className="max-w-[68ch] border-l-2 border-l-[#15803d] py-0.5 pl-5 dark:border-l-emerald-500"
          >
            <div className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#15803d] dark:text-emerald-400">
              TL;DR
            </div>
            <p className="mt-1.5 text-sm leading-6 text-[#374151] dark:text-[#d1d5db]">
              {structured.tldr}
            </p>
          </section>

          {/* 3. Expandable Full Breakdown Container */}
          <RepoBreakdownSection
            breakdown={structured.breakdown}
            repoName={structured.header.name}
            defaultExpanded={false}
          />

          {/* Live GitHub README Accordion */}
          <section className="min-w-0 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]">
            <button
              type="button"
              onClick={() =>
                setReadmeToggleState({
                  repo: repo.repo,
                  expanded: !readmeExpanded,
                })
              }
              aria-expanded={readmeExpanded}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#f9fafb] dark:hover:bg-[#1c1f23]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
                    {readmeExpanded ? "GitHub README" : "View GitHub README"}
                  </span>
                  {readmeState.repo === repo.repo &&
                    readmeState.status === "loaded" && (
                      <span className="rounded border border-[#e5e7eb] bg-[#f4f5f6] px-1.5 py-0.5 font-mono text-[10px] text-[#6b7280] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
                        README.md · {readmeState.branch}
                      </span>
                    )}
                </div>
                <p className="mt-0.5 text-xs text-[#6b7280] dark:text-[#9ca3af]">
                  Original README documentation fetched directly from {repo.repo}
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
              <div className="border-t border-[#e5e7eb] px-5 py-6 sm:px-6 dark:border-[#26292e]">
                <div className="max-w-[68ch]">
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
        </div>

        {/* Sticky Right 320px Rail */}
        <aside className="min-w-0 space-y-5 lg:sticky lg:top-20">
          <section className="space-y-4 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
            <div>
              <h2 className="text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
                Repository links
              </h2>
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                <a
                  href={`${githubUrl}/archive/HEAD.zip`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md border border-[#e5e7eb] bg-[#f9fafb] px-3 py-1.5 text-center font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                >
                  Download ZIP
                </a>
                <a
                  href={`${githubUrl}/releases`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md border border-[#e5e7eb] bg-[#f9fafb] px-3 py-1.5 text-center font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                >
                  Releases ↗
                </a>
                <a
                  href={`${githubUrl}/issues?q=is%3Aopen+label%3A%22good+first+issue%22`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md border border-[#e5e7eb] bg-[#f9fafb] px-3 py-1.5 text-center font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                >
                  Good first issues
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyText("badge", badgeSnippet)}
                  className="rounded-md border border-[#e5e7eb] bg-[#f9fafb] px-3 py-1.5 font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                >
                  {copiedKey === "badge" ? "Copied badge" : "Copy badge"}
                </button>
              </div>
            </div>

            {structured.header.alternativeTo.length > 0 && (
              <div className="border-t border-[#e5e7eb] pt-4 dark:border-[#26292e]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
                  <SwapIcon
                    size={13}
                    className="text-[#15803d] dark:text-emerald-400"
                  />
                  <span>Replaces</span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {structured.header.alternativeTo.map((product) => (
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
              <div className="border-t border-[#e5e7eb] pt-4 dark:border-[#26292e]">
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
              </div>
            )}
          </section>

          <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
            <h2 className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
              New open-source projects by email
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#6b7280] dark:text-[#9ca3af]">
              Daily momentum picks across areas, gathered without noise.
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
                className="rounded-md border border-[#e5e7eb] bg-[#f9fafb] px-3 py-1.5 text-center text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
              >
                Hacker News ↗
              </a>
              <a
                href={`https://www.reddit.com/search/?q=${encodeURIComponent(repo.repo)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md border border-[#e5e7eb] bg-[#f9fafb] px-3 py-1.5 text-center text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
              >
                Reddit ↗
              </a>
            </div>
          </section>
        </aside>
      </div>

      {/* Full-Width Related Alternatives & Categories Band */}
      {(alternativeCards.length > 0 ||
        comparisonRows.length > 1 ||
        categoryCards.length > 0) && (
        <div className="mt-12 space-y-10 border-t border-[#e5e7eb] pt-10 dark:border-[#26292e]">
          {alternativeCards.length > 0 && primaryAlternativeEntry && (
            <section className="min-w-0">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <h2 className="text-xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                  Other ways to replace {primaryAlternativeEntry.name}
                </h2>
                <Link
                  href={getAlternativePath(primaryAlternativeEntry.name)}
                  className="text-xs font-medium text-[#15803d] hover:underline dark:text-emerald-400"
                >
                  All {primaryAlternativeEntry.count}{" "}
                  {primaryAlternativeEntry.name} alternatives →
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {alternativeCards.map((peer) => {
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
                            <div className="truncate font-mono text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                              {peerOwner}
                            </div>
                          </div>
                        </div>

                        <p className="mt-3 line-clamp-2 text-xs leading-5 text-[#6b7280] dark:text-[#9ca3af]">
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

          {comparisonRows.length > 1 && (
            <section className="min-w-0">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                    Top tools{" "}
                    {repo.subarea ? `in ${formatSlugTitle(repo.subarea)}` : ""}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#6b7280] dark:text-[#9ca3af]">
                    Ranked #{vitals.subareaRank} of {vitals.subareaTotal} in{" "}
                    {repo.subarea
                      ? formatSlugTitle(repo.subarea)
                      : formatAreaLabel(repo.area)}
                  </p>
                </div>
                {repo.area && (
                  <Link
                    href={`/area/${encodeURIComponent(repo.area)}${repo.subarea ? `?sa=${encodeURIComponent(repo.subarea)}` : ""}`}
                    className="text-xs font-medium text-[#15803d] hover:underline dark:text-emerald-400"
                  >
                    Browse all {vitals.subareaTotal} →
                  </Link>
                )}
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

          {categoryCards.length > 0 && (
            <section className="min-w-0">
              <h2 className="mb-4 text-xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                Explore by area
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
      )}
    </main>
  );
}
