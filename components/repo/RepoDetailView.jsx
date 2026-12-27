"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Button, { buttonClass } from "@/components/Button";
import {
  ArrowUpRightIcon,
  BookmarkIcon,
  CheckIcon,
  CircleDotIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  EyeIcon,
  GitHubIcon,
  GlobeIcon,
  HackerNewsIcon,
  MessageCircleIcon,
  RedditIcon,
  ScaleIcon,
  StarIcon,
  SwapIcon,
  TagIcon,
} from "@/components/Icons";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import OwnerAvatar from "@/components/OwnerAvatar";
import RankDeltaBadge from "@/components/RankDeltaBadge";
import AskAiBar from "@/components/repo/AskAiBar";
import NewsletterCard from "@/components/repo/NewsletterCard";
import RepoBreakdownSection from "@/components/repo/RepoBreakdownSection";
import ShareMenu from "@/components/repo/ShareMenu";
import { useRepos } from "@/components/RepoProvider";
import { buildEditorialTldr } from "@/lib/readmeTldr";
import { buildRepoDescription } from "@/lib/repoDescriptionSchema";
import { fetchRepoSignals } from "@/lib/repoSignals";
import {
  computeSimilarRepos,
  computeVitalSigns,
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

const SIMILAR_CARD_TINTS = [
  "#a086df",
  null,
  "#729ad4",
  "#6e96e8",
  "#efb055",
  "#47a8b9",
];

const AREA_TINT_COLORS = {
  ai: "#15803d",
  dev: "#3178C6",
  media: "#e1815b",
  system: "#6366f1",
  productivity: "#0ea5e9",
  security: "#dc2626",
  infra: "#10b981",
  web: "#f59e0b",
  hardware: "#d97706",
  data: "#06b6d4",
  games: "#8b5cf6",
  learning: "#ec4899",
  science: "#14b8a6",
  finance: "#16a34a",
  communication: "#3b82f6",
};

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

export default function RepoDetailView({
  repoSlug,
  initialRepo = null,
  initialSignals = null,
}) {
  const router = useRouter();
  const {
    repos,
    globalAreas,
    alternativesCatalog,
    settings,
    loading,
    referenceNowMs,
    isSaved,
    toggleSaved,
    setSearchQuery,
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
  const readmeSectionRef = useRef(null);
  const readmeInnerRef = useRef(null);
  const [readmeToggleState, setReadmeToggleState] = useState({
    repo: null,
    expanded: null,
  });
  const [readmeOverflowState, setReadmeOverflowState] = useState({
    repo: null,
    isLong: false,
  });
  const initialTargetSlug = initialRepo?.repo || repoSlug || null;
  const initialReadmeText = initialSignals?.readme || "";
  const initialHasReadme = Boolean(initialReadmeText.trim());
  const [readmeState, setReadmeState] = useState(() =>
    initialSignals && initialTargetSlug
      ? {
          repo: initialTargetSlug,
          status: initialHasReadme ? "loaded" : "error",
          content: initialReadmeText,
          branch: initialSignals.branch || "HEAD",
          error: initialHasReadme ? "" : "README.md not found",
          signals: initialSignals,
        }
      : {
          repo: null,
          status: "idle",
          content: "",
          branch: "HEAD",
          error: "",
          signals: null,
        }
  );

  useEffect(() => {
    if (!repo?.repo) return undefined;
    // Skip redundant client fetch when SSR already loaded the README for this repo.
    if (
      initialSignals?.readme?.trim() &&
      initialTargetSlug &&
      initialTargetSlug.toLowerCase() === repo.repo.toLowerCase()
    ) {
      return undefined;
    }
    const { owner, name } = splitRepoName(repo.repo);
    if (!owner || !name) return undefined;

    const controller = new AbortController();
    const targetRepo = repo.repo;

    fetchRepoSignals(owner, name, controller.signal)
      .then((signals) => {
        setReadmeState({
          repo: targetRepo,
          status: signals.readme ? "loaded" : "error",
          content: signals.readme || "",
          branch: signals.branch || "HEAD",
          error: signals.readme ? "" : "README.md not found",
          signals,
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
          signals: null,
        });
      });

    return () => controller.abort();
  }, [repo, initialSignals, initialTargetSlug]);

  useEffect(() => {
    const el = readmeInnerRef.current;
    if (
      !el ||
      !repo?.repo ||
      readmeState.repo !== repo.repo ||
      readmeState.status !== "loaded"
    ) {
      return undefined;
    }
    const targetRepo = repo.repo;
    const measure = () => {
      const isLong = el.scrollHeight > 300;
      setReadmeOverflowState((prev) =>
        prev.repo === targetRepo && prev.isLong === isLong
          ? prev
          : { repo: targetRepo, isLong }
      );
    };
    const raf = requestAnimationFrame(measure);
    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(measure);
      observer.observe(el);
    }
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [repo?.repo, readmeState.repo, readmeState.status, readmeState.content]);

  const activeSignals =
    repo && readmeState.repo === repo.repo ? readmeState.signals : null;

  const structured = useMemo(
    () => (repo ? buildRepoDescription(repo, referenceNowMs, activeSignals) : null),
    [repo, referenceNowMs, activeSignals]
  );

  // Compute the TL;DR once from the initial server-loaded repo + README signals
  // so it renders immediately on first paint and never jumps or rewrites after opening.
  const tldrRepo = initialRepo || repo;
  const editorialTldr = useMemo(() => {
    if (!tldrRepo) return null;
    return buildEditorialTldr({
      markdown: initialSignals?.readme || "",
      repo: tldrRepo,
      signals: initialSignals || null,
    });
  }, [tldrRepo, initialSignals]);

  const vitals = useMemo(
    () => (repo ? computeVitalSigns(repo, repos) : null),
    [repo, repos]
  );

  const similarTools = useMemo(
    () =>
      repo
        ? computeSimilarRepos(repo, repos, {
            limit: 6,
            hideAi: Boolean(settings?.hideAi),
          })
        : [],
    [repo, repos, settings?.hideAi]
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
      const candidates = repos.filter(
        (r) =>
          r.area &&
          r.area.toLowerCase() === slug.toLowerCase() &&
          r.repo !== repo.repo
      );
      const sampleRepos = [];
      const seenOwners = new Set();
      for (const candidate of candidates) {
        if (sampleRepos.length >= 4) break;
        const ownerKey = splitRepoName(candidate.repo).owner.toLowerCase();
        if (seenOwners.has(ownerKey)) continue;
        seenOwners.add(ownerKey);
        sampleRepos.push(candidate);
      }
      for (const candidate of candidates) {
        if (sampleRepos.length >= 4) break;
        if (!sampleRepos.some((item) => item.repo === candidate.repo)) {
          sampleRepos.push(candidate);
        }
      }
      const sampleNames = sampleRepos
        .slice(0, 3)
        .map((r) => splitRepoName(r.repo).name);
      return {
        ...areaItem,
        slug,
        sampleRepos,
        sampleNames,
        tintColor: AREA_TINT_COLORS[slug.toLowerCase()] || "#e1815b",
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
          className={buttonClass({ variant: "secondary", className: "mt-4" })}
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
  const hasStarDelta = starsToday > 0 || repo.starsThisWeek > 0;
  const starDeltaLabel =
    starsToday > 0
      ? `+${formatNumber(starsToday)} today`
      : `+${formatNumber(repo.starsThisWeek)} this week`;
  const hasRankDelta = Number(repo.rankDelta) !== 0;
  const allTopics = Array.from(
    new Set([...(repo.tags || []), ...(repo.topics || [])])
  );

  const readmeExpanded =
    readmeToggleState.repo === repo.repo && readmeToggleState.expanded !== null
      ? readmeToggleState.expanded
      : false;

  const isLongReadme =
    readmeOverflowState.repo === repo.repo && readmeOverflowState.isLong;

  const isReadmeLoading = readmeState.repo !== repo.repo;

  const handleToggleReadme = () => {
    const nextExpanded = !readmeExpanded;
    setReadmeToggleState({
      repo: repo.repo,
      expanded: nextExpanded,
    });
    if (!nextExpanded && readmeSectionRef.current) {
      const rect = readmeSectionRef.current.getBoundingClientRect();
      if (rect.top < 0) {
        readmeSectionRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    }
  };

  const badgeSnippet = `[![Featured on Githunt](https://img.shields.io/badge/Githunt-worth%20a%20look-15803d)](${typeof window !== "undefined" ? window.location.href : `https://githunt-vert.vercel.app${getRepoPath(repo.repo)}`})`;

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
      {/* Breadcrumb Bar (aligned to main column width on desktop) */}
      <div className="mb-8 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-x-14">
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 flex-wrap items-center gap-3"
        >
          <Button variant="secondary" onClick={handleBack} className="shrink-0">
            <span aria-hidden="true">←</span>
            <span>Back</span>
          </Button>

          <ol className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#6b7280] dark:text-[#9ca3af]">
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
        </nav>
      </div>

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

            {/* Short Description */}
            <p className="mt-4 max-w-[65ch] text-[15px] leading-6 text-[#111827] dark:text-[#e5e7eb]">
              {structured.header.tagline}
            </p>

            {/* Repository Stats & Verification Ledger */}
            <div
              aria-label="Project facts"
              className="mt-4 border-y border-[#e5e7eb] dark:border-[#26292e]"
            >
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 py-4 sm:flex sm:flex-wrap sm:items-start sm:justify-between sm:gap-x-8">
                <div className="flex min-w-0 flex-col gap-1">
                  <dt className="text-xs leading-4 text-[#4b5563] dark:text-[#9ca3af]">
                    Stars
                  </dt>
                  <dd className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono tabular-nums">
                    <span className="text-base font-medium leading-6 text-[#111827] dark:text-[#f3f4f6]">
                      {formatCompactNumber(repo.stars)}
                    </span>
                    {hasStarDelta && (
                      <span className="text-xs font-medium leading-4 text-[#15803d] dark:text-emerald-400">
                        {starDeltaLabel}
                      </span>
                    )}
                  </dd>
                </div>

                {repo.rank && (
                  <div className="flex min-w-0 flex-col gap-1">
                    <dt className="text-xs leading-4 text-[#4b5563] dark:text-[#9ca3af]">
                      Global rank
                    </dt>
                    <dd className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="text-base font-medium leading-6 text-[#111827] dark:text-[#f3f4f6]">
                        #{repo.rank}
                      </span>
                      {hasRankDelta && <RankDeltaBadge delta={repo.rankDelta} />}
                    </dd>
                  </div>
                )}

                {repo.language && (
                  <div className="flex min-w-0 flex-col gap-1">
                    <dt className="text-xs leading-4 text-[#4b5563] dark:text-[#9ca3af]">
                      Language
                    </dt>
                    <dd className="flex h-6 items-center gap-2 text-sm font-medium leading-6 text-[#111827] dark:text-[#f3f4f6]">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: getLanguageColor(repo.language) }}
                      />
                      <span className="truncate">{repo.language}</span>
                    </dd>
                  </div>
                )}

                <div className="flex min-w-0 flex-col gap-1">
                  <dt className="text-xs leading-4 text-[#4b5563] dark:text-[#9ca3af]">
                    License
                  </dt>
                  <dd className="truncate text-sm font-medium leading-6 text-[#111827] dark:text-[#f3f4f6]">
                    {repo.license || "No license"}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#e5e7eb] py-3 text-xs leading-4 text-[#4b5563] dark:border-[#26292e] dark:text-[#9ca3af]">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 shrink-0 rounded-full ${activity.dotClass}`}
                    />
                    <span
                      className={
                        activity.level === "active"
                          ? "font-medium text-[#111827] dark:text-[#e5e7eb]"
                          : ""
                      }
                    >
                      {structured.header.activityLabel}
                    </span>
                  </span>

                  {repo.pushedAt && (
                    <>
                      <span
                        aria-hidden="true"
                        className="text-[#d1d5db] dark:text-[#374151]"
                      >
                        ·
                      </span>
                      <span className="tabular-nums">
                        Last push {updatedLabel}
                      </span>
                    </>
                  )}
                </div>

                {verifiedLabel && (
                  <span className="font-mono text-xs tabular-nums text-[#4b5563] dark:text-[#9ca3af]">
                    Last verified {verifiedLabel}
                  </span>
                )}
              </div>
            </div>

            {/* Primary CTA Buttons */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {structured.header.websiteUrl && (
                <a
                  href={structured.header.websiteUrl}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  aria-label={`Visit ${structured.header.name} website (opens in a new tab)`}
                  className="order-1 inline-flex h-11 min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-md bg-gradient-to-b from-[#16a34a] to-[#15803d] px-5 text-sm font-medium whitespace-nowrap text-white shadow-[0_0_0_1px_#166534] transition-[transform,background-color,border-color,color,box-shadow,filter] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] hover:-translate-y-px hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f5f6] disabled:pointer-events-none disabled:opacity-50 sm:w-auto sm:px-8 dark:from-emerald-400 dark:to-emerald-500 dark:text-[#09120c] dark:shadow-[0_0_0_1px_#059669] dark:focus-visible:ring-offset-[#0f1112] [&_svg]:pointer-events-none [&_svg]:shrink-0"
                >
                  <GlobeIcon size={16} />
                  <span>Visit website</span>
                  <ExternalLinkIcon size={14} />
                </a>
              )}

              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${repo.repo} on GitHub, ${formatNumber(repo.stars)} stars (opens in a new tab)`}
                className={buttonClass({
                  variant: structured.header.websiteUrl
                    ? "secondary"
                    : "primary",
                  size: "lg",
                  className:
                    "order-2 min-h-11 min-w-0 flex-1 px-4 hover:-translate-y-px sm:flex-none [&_svg]:shrink-0",
                })}
              >
                <GitHubIcon size={15} />
                <span>GitHub</span>
                <span
                  className={`ml-1.5 inline-flex h-full items-center gap-1 border-l pl-2.5 font-mono text-xs tabular-nums ${
                    structured.header.websiteUrl
                      ? "border-[#e5e7eb] text-[#374151] dark:border-[#26292e] dark:text-[#d1d5db]"
                      : "border-white/25 dark:border-[#09120c]/25"
                  }`}
                >
                  <StarIcon
                    size={12}
                    filled
                    className={
                      structured.header.websiteUrl
                        ? "text-[#ca8a04] dark:text-[#eab308]"
                        : ""
                    }
                  />
                  <span>{formatCompactNumber(repo.stars)}</span>
                </span>
              </a>

              <div className="order-3 shrink-0">
                <ShareMenu
                  name={structured.header.name}
                  slug={repo.repo}
                  tagline={structured.header.tagline}
                  repoPath={getRepoPath(repo.repo)}
                  buttonSize="lg"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
              <AskAiBar
                name={structured.header.name}
                slug={repo.repo}
                tagline={structured.header.tagline}
                repoPath={getRepoPath(repo.repo)}
                githubUrl={githubUrl}
              />

              <Button
                variant="secondary"
                active={saved}
                onClick={() => toggleSaved(repo.repo)}
                aria-pressed={saved}
                aria-label={saved ? `Unsave ${repo.repo}` : `Save ${repo.repo}`}
                className="shrink-0 max-sm:min-h-10"
              >
                <BookmarkIcon size={13} filled={saved} />
                <span>{saved ? "Saved" : "Save"}</span>
              </Button>
            </div>
          </header>

          {/* 2. TL;DR Callout */}
          {editorialTldr?.text && (
            <div className="min-w-0 empty:hidden max-lg:order-4">
              <aside
                aria-label="TL;DR"
                className="max-w-[68ch] border-l-2 border-l-[#15803d] py-1 pl-5 dark:border-l-emerald-500"
              >
                <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#15803d] dark:text-emerald-400">
                  <MessageCircleIcon size={14} className="h-3.5 w-3.5" />
                  <span>TL;DR</span>
                </div>
                <p className="max-w-none text-[15px] leading-7 text-[#111827] dark:text-[#f3f4f6]">
                  {editorialTldr.leadName ? (
                    <>
                      <strong className="font-semibold">
                        {editorialTldr.leadName}
                      </strong>
                      {editorialTldr.body}
                    </>
                  ) : (
                    editorialTldr.text
                  )}
                </p>
              </aside>
            </div>
          )}

          {/* 3. Expandable Full Breakdown Container */}
          <RepoBreakdownSection
            overview={structured.overview}
            useCases={structured.use_cases}
            quickStartGuide={structured.quick_start_guide}
            techStack={structured.grounded_tech_stack}
            faq={structured.displayFaq}
            sources={structured.sources}
            repoName={structured.header.name}
            isLoadingSignals={readmeState.repo !== repo.repo}
            defaultExpanded={false}
          />

          {/* Live GitHub README Preview */}
          <section
            ref={readmeSectionRef}
            aria-labelledby="readme-heading"
            className="min-w-0 scroll-mt-24"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="readme-heading"
                  className="text-base font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]"
                >
                  README
                </h2>
                {readmeState.repo === repo.repo &&
                  readmeState.status === "loaded" && (
                    <span className="rounded border border-[#e5e7eb] bg-[#ffffff] px-1.5 py-0.5 font-mono text-[10px] font-normal text-[#6b7280] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#9ca3af]">
                      README.md · {readmeState.branch}
                    </span>
                  )}
              </div>
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View ${repo.repo} on GitHub (opens in a new tab)`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-[#6b7280] transition-colors hover:bg-[#e5e7eb]/50 hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/40 dark:text-[#9ca3af] dark:hover:bg-[#1f2226] dark:hover:text-[#f3f4f6]"
              >
                <span>View on GitHub</span>
                <ArrowUpRightIcon size={12} />
              </a>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#ffffff] px-5 py-6 sm:px-7 sm:py-7 dark:border-[#26292e] dark:bg-[#17191b]">
              {isReadmeLoading ? (
                <div className="space-y-3 py-2">
                  <div className="mx-auto h-10 w-44 animate-pulse rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                  <div className="mx-auto h-3.5 w-2/3 animate-pulse rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                  <div className="h-3.5 w-full animate-pulse rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                  <div className="h-3.5 w-5/6 animate-pulse rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                  <div className="h-24 w-full animate-pulse rounded bg-[#f4f5f6] dark:bg-[#26292e]" />
                </div>
              ) : readmeState.status === "error" ? (
                <p className="text-sm text-[#6b7280] dark:text-[#9ca3af]">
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
                <div
                  className={`readme${isLongReadme && !readmeExpanded ? " long" : ""}`}
                >
                  <div ref={readmeInnerRef}>
                    <MarkdownRenderer
                      content={readmeState.content}
                      owner={owner}
                      repoName={name}
                      branch={readmeState.branch}
                    />
                  </div>
                </div>
              )}
            </div>

            {readmeState.repo === repo.repo &&
              readmeState.status === "loaded" &&
              isLongReadme && (
                <Button
                  variant="secondary"
                  className="btn more-readme mt-3"
                  aria-expanded={readmeExpanded}
                  onClick={handleToggleReadme}
                >
                  {readmeExpanded ? "Show less" : "Show the full README"}
                </Button>
              )}
          </section>
        </div>

        {/* Sticky Right 320px Rail */}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-20">
          <section
            data-tint="color"
            className="surface-card surface-card--static surface-tint tint-card overflow-hidden"
            style={{
              "--tint":
                AREA_TINT_COLORS[repo.area?.toLowerCase()] || "#729ad4",
            }}
          >
            {/* Repository Links */}
            <div className="px-5 pt-5 pb-3">
              <h2 className="font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
                Repository links
              </h2>
              <div className="mt-2.5 -mx-3.5 divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                <a
                  href={`${githubUrl}/archive/HEAD.zip`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3.5 text-sm font-medium text-[#374151] transition-colors duration-150 hover:bg-black/[0.04] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:text-[#d1d5db] dark:hover:bg-white/[0.05] dark:hover:text-[#f3f4f6]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <DownloadIcon
                      size={15}
                      className="text-[#6b7280] transition-colors group-hover:text-[#111827] dark:text-[#9ca3af] dark:group-hover:text-[#f3f4f6]"
                    />
                    <span className="truncate">Download ZIP</span>
                  </span>
                  <ArrowUpRightIcon
                    size={14}
                    className="text-[#9ca3af] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4b5563] dark:text-[#6b7280] dark:group-hover:text-[#d1d5db]"
                  />
                </a>
                <a
                  href={`${githubUrl}/releases`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3.5 text-sm font-medium text-[#374151] transition-colors duration-150 hover:bg-black/[0.04] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:text-[#d1d5db] dark:hover:bg-white/[0.05] dark:hover:text-[#f3f4f6]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <TagIcon
                      size={15}
                      className="text-[#6b7280] transition-colors group-hover:text-[#111827] dark:text-[#9ca3af] dark:group-hover:text-[#f3f4f6]"
                    />
                    <span className="truncate">Releases</span>
                  </span>
                  <ArrowUpRightIcon
                    size={14}
                    className="text-[#9ca3af] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4b5563] dark:text-[#6b7280] dark:group-hover:text-[#d1d5db]"
                  />
                </a>
                <a
                  href={`${githubUrl}/issues?q=is%3Aopen+label%3A%22good+first+issue%22`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3.5 text-sm font-medium text-[#374151] transition-colors duration-150 hover:bg-black/[0.04] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:text-[#d1d5db] dark:hover:bg-white/[0.05] dark:hover:text-[#f3f4f6]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <CircleDotIcon
                      size={15}
                      className="text-[#6b7280] transition-colors group-hover:text-[#111827] dark:text-[#9ca3af] dark:group-hover:text-[#f3f4f6]"
                    />
                    <span className="truncate">Good first issues</span>
                  </span>
                  <ArrowUpRightIcon
                    size={14}
                    className="text-[#9ca3af] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4b5563] dark:text-[#6b7280] dark:group-hover:text-[#d1d5db]"
                  />
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyText("badge", badgeSnippet)}
                  className={`group flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 ${
                    copiedKey === "badge"
                      ? "bg-[#eef7f1] text-[#15803d] hover:bg-[#e2f2e7] dark:bg-[#18281f] dark:text-emerald-400 dark:hover:bg-[#1f3327]"
                      : "text-[#374151] hover:bg-black/[0.04] hover:text-[#111827] dark:text-[#d1d5db] dark:hover:bg-white/[0.05] dark:hover:text-[#f3f4f6]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {copiedKey === "badge" ? (
                      <CheckIcon
                        size={15}
                        className="text-[#15803d] dark:text-emerald-400"
                      />
                    ) : (
                      <CopyIcon
                        size={15}
                        className="text-[#6b7280] transition-colors group-hover:text-[#111827] dark:text-[#9ca3af] dark:group-hover:text-[#f3f4f6]"
                      />
                    )}
                    <span className="truncate">
                      {copiedKey === "badge"
                        ? "Copied Markdown badge"
                        : "Copy badge"}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] uppercase leading-none tracking-[0.08em] text-[#6b7280] dark:text-[#9ca3af]">
                    {copiedKey === "badge" ? "Done" : "MD"}
                  </span>
                </button>
              </div>
            </div>

            {structured.header.alternativeTo.length > 0 && (
              <div className="border-t border-black/[0.06] px-5 py-4 dark:border-white/[0.07]">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
                  <SwapIcon
                    size={13}
                    className="text-[#15803d] dark:text-emerald-400"
                  />
                  <span>Replaces</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {structured.header.alternativeTo.map((product) => (
                    <Link
                      key={product}
                      href={getAlternativePath(product)}
                      className="rounded-md border border-[#15803d]/20 bg-[#eef7f1] px-2.5 py-1.5 text-[13px] font-medium leading-none text-[#15803d] transition-colors hover:bg-[#dcfce7] dark:border-emerald-800/60 dark:bg-[#18281f] dark:text-emerald-400 dark:hover:bg-emerald-950"
                    >
                      {product}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Topics */}
            {allTopics.length > 0 && (
              <div className="border-t border-black/[0.06] px-5 py-4 dark:border-white/[0.07]">
                <h2 className="font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
                  Topics
                </h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {allTopics.map((topic) => (
                    <Link
                      key={topic}
                      href={`/?q=${encodeURIComponent(topic)}`}
                      onClick={() => setSearchQuery(topic)}
                      className="max-w-full truncate rounded-md border border-black/[0.07] bg-white/75 px-2.5 py-1.5 font-mono text-[12px] leading-none text-[#4b5563] transition-colors hover:border-black/[0.15] hover:bg-white hover:text-[#111827] dark:border-white/[0.08] dark:bg-[#0f1112]/60 dark:text-[#9ca3af] dark:hover:border-white/[0.18] dark:hover:bg-[#1f2226] dark:hover:text-[#f3f4f6]"
                    >
                      {topic}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Discussions */}
            <div className="border-t border-black/[0.06] px-5 pt-4 pb-3 dark:border-white/[0.07]">
              <h2 className="font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
                Discussions
              </h2>
              <div className="mt-2.5 -mx-3.5 divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                <a
                  href={`https://hn.algolia.com/?q=${encodeURIComponent(repo.repo)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3.5 text-sm font-medium text-[#374151] transition-colors duration-150 hover:bg-black/[0.04] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:text-[#d1d5db] dark:hover:bg-white/[0.05] dark:hover:text-[#f3f4f6]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <HackerNewsIcon size={16} />
                    <span className="truncate">Hacker News</span>
                  </span>
                  <ArrowUpRightIcon
                    size={14}
                    className="text-[#9ca3af] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4b5563] dark:text-[#6b7280] dark:group-hover:text-[#d1d5db]"
                  />
                </a>
                <a
                  href={`https://www.reddit.com/search/?q=${encodeURIComponent(repo.repo)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3.5 text-sm font-medium text-[#374151] transition-colors duration-150 hover:bg-black/[0.04] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:text-[#d1d5db] dark:hover:bg-white/[0.05] dark:hover:text-[#f3f4f6]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <RedditIcon size={16} />
                    <span className="truncate">Reddit</span>
                  </span>
                  <ArrowUpRightIcon
                    size={14}
                    className="text-[#9ca3af] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4b5563] dark:text-[#6b7280] dark:group-hover:text-[#d1d5db]"
                  />
                </a>
              </div>
            </div>
          </section>

          {/* Newsletter Card */}
          <NewsletterCard />
        </aside>
      </div>

      {/* Full-Width Related Alternatives & Categories Band */}
      {(alternativeCards.length > 0 ||
        similarTools.length > 0 ||
        categoryCards.length > 0) && (
        <div className="mt-12 space-y-10 border-t border-[#e5e7eb] pt-10 dark:border-[#26292e]">
          {alternativeCards.length > 0 && primaryAlternativeEntry && (
            <section
              id="alternatives"
              className="group/section relative scroll-mt-24"
              aria-labelledby="alternatives-heading"
            >
              <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#9ca3af] dark:text-[#6b7280]">
                <SwapIcon
                  size={14}
                  className="h-3.5 w-3.5 text-[#6b7280] dark:text-[#9ca3af]"
                />
                <span>alternatives</span>
              </div>

              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  id="alternatives-heading"
                  className="max-w-3xl text-2xl font-semibold leading-tight text-[#111827] sm:text-[25px] dark:text-[#f3f4f6]"
                >
                  Other ways to replace {primaryAlternativeEntry.name}
                  <a
                    href="#alternatives"
                    className="ml-2 font-mono text-base font-normal text-[#9ca3af] opacity-0 transition-opacity duration-200 hover:text-[#15803d] group-hover/section:opacity-100 dark:text-[#6b7280] dark:hover:text-emerald-400"
                    aria-label={`Link to Other ways to replace ${primaryAlternativeEntry.name}`}
                  >
                    #
                  </a>
                </h2>
                <Link
                  href={getAlternativePath(primaryAlternativeEntry.name)}
                  className="text-xs font-medium text-[#15803d] hover:underline dark:text-emerald-400"
                >
                  All {primaryAlternativeEntry.count}{" "}
                  {primaryAlternativeEntry.name} alternatives →
                </Link>
              </div>

              <div className="grid gap-3 sm:grid-cols-2" data-zone="item-alternatives">
                {alternativeCards.map((peer, idx) => {
                  const { owner: peerOwner, name: peerName } = splitRepoName(
                    peer.repo
                  );
                  const tint = SIMILAR_CARD_TINTS[idx % SIMILAR_CARD_TINTS.length];
                  return (
                    <article
                      key={peer.repo}
                      data-tint={tint ? "color" : undefined}
                      className="surface-card surface-tint tint-card relative flex gap-3.5 p-5 max-sm:p-4"
                      data-rank={idx + 1}
                      style={tint ? { "--tint": tint } : undefined}
                    >
                      <OwnerAvatar
                        owner={peerOwner}
                        ownerId={peer.ownerId}
                        size={40}
                        className="flex-none self-start object-contain"
                        style={{ width: 40, height: 40, borderRadius: 9 }}
                      />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex min-w-0 items-start gap-2">
                          <h3 className="min-w-0 flex-1 truncate pt-0.5 text-[16px] font-semibold leading-tight tracking-[-0.015em] text-[#111827] dark:text-[#f3f4f6]">
                            <Link
                              href={getRepoPath(peer.repo)}
                              className="surface-hit"
                            >
                              {peerName}
                            </Link>
                          </h3>
                        </div>

                        <p className="mt-1.5 flex min-w-0 items-center gap-[7px] whitespace-nowrap text-[13px]">
                          <span className="flex-none text-[#9ca3af] dark:text-[#6b7280]">
                            Alternative to
                          </span>
                          <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#4b5563] dark:text-[#d1d5db]">
                            <span className="truncate">
                              {primaryAlternativeEntry.name}
                            </span>
                          </span>
                        </p>

                        <p className="mt-2 line-clamp-2 text-[14px] leading-normal text-[#4b5563] dark:text-[#9ca3af]">
                          {peer.line || peer.description}
                        </p>

                        <ul
                          aria-label="Project facts"
                          className="card-facts mt-auto min-w-0 pt-3.5 font-mono text-[12px] leading-none text-[#6b7280] dark:text-[#9ca3af]"
                        >
                          <li className="min-w-0" data-fact="stars">
                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[12px] font-normal tabular-nums text-[#6b7280] dark:text-[#9ca3af]">
                              <StarIcon
                                size={14}
                                className="flex-none translate-y-[0.1px] text-[#6b7280] dark:text-[#9ca3af]"
                              />
                              <span>
                                {formatNumber(peer.stars)}
                                <span className="sr-only"> GitHub stars</span>
                              </span>
                            </span>
                          </li>
                          <li
                            className="flex min-w-0 items-center gap-1.5"
                            data-fact="license"
                          >
                            {peer.license && (
                              <>
                                <ScaleIcon
                                  size={14}
                                  className="size-3.5 flex-none text-[#6b7280] dark:text-[#9ca3af]"
                                />
                                <span className="truncate" title={peer.license}>
                                  <span aria-hidden="true">{peer.license}</span>
                                  <span className="sr-only">
                                    License {peer.license}
                                  </span>
                                </span>
                              </>
                            )}
                          </li>
                        </ul>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {similarTools.length > 0 && (
            <section
              id="similar"
              className="group/section relative scroll-mt-24"
              aria-labelledby="similar-heading"
            >
              <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#9ca3af] dark:text-[#6b7280]">
                <EyeIcon
                  size={14}
                  className="h-3.5 w-3.5 text-[#6b7280] dark:text-[#9ca3af]"
                />
                <span>also worth a look</span>
              </div>
              <h2
                id="similar-heading"
                className="mb-5 max-w-3xl text-2xl font-semibold leading-tight text-[#111827] sm:text-[25px] dark:text-[#f3f4f6]"
              >
                Similar open-source tools
                <a
                  href="#similar"
                  className="ml-2 font-mono text-base font-normal text-[#9ca3af] opacity-0 transition-opacity duration-200 hover:text-[#15803d] group-hover/section:opacity-100 dark:text-[#6b7280] dark:hover:text-emerald-400"
                  aria-label="Link to Similar open-source tools"
                >
                  #
                </a>
              </h2>

              <div className="grid gap-3 sm:grid-cols-2" data-zone="item-related">
                {similarTools.map((item, idx) => {
                  const { owner: itemOwner, name: itemName } = splitRepoName(
                    item.repo
                  );
                  const tint = SIMILAR_CARD_TINTS[idx % SIMILAR_CARD_TINTS.length];
                  const altName = item.alternativeTo?.[0] || null;
                  return (
                    <article
                      key={item.repo}
                      data-tint={tint ? "color" : undefined}
                      className="surface-card surface-tint tint-card relative flex gap-3.5 p-5 max-sm:p-4"
                      data-rank={idx + 1}
                      style={tint ? { "--tint": tint } : undefined}
                    >
                      <OwnerAvatar
                        owner={itemOwner}
                        ownerId={item.ownerId}
                        size={40}
                        className="flex-none self-start object-contain"
                        style={{ width: 40, height: 40, borderRadius: 9 }}
                      />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex min-w-0 items-start gap-2">
                          <h3 className="min-w-0 flex-1 truncate pt-0.5 text-[16px] font-semibold leading-tight tracking-[-0.015em] text-[#111827] dark:text-[#f3f4f6]">
                            <Link
                              href={getRepoPath(item.repo)}
                              className="surface-hit"
                            >
                              {itemName}
                            </Link>
                          </h3>
                        </div>

                        <p className="mt-1.5 flex min-w-0 items-center gap-[7px] whitespace-nowrap text-[13px]">
                          {altName ? (
                            <>
                              <span className="flex-none text-[#9ca3af] dark:text-[#6b7280]">
                                Alternative to
                              </span>
                              <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#4b5563] dark:text-[#d1d5db]">
                                <span className="truncate">{altName}</span>
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="flex-none text-[#9ca3af] dark:text-[#6b7280]">
                                {item.language ? "Built in" : "By"}
                              </span>
                              <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#4b5563] dark:text-[#d1d5db]">
                                <span className="truncate">
                                  {item.language || itemOwner}
                                </span>
                              </span>
                            </>
                          )}
                        </p>

                        <p className="mt-2 line-clamp-2 text-[14px] leading-normal text-[#4b5563] dark:text-[#9ca3af]">
                          {item.line || item.description}
                        </p>

                        <ul
                          aria-label="Project facts"
                          className="card-facts mt-auto min-w-0 pt-3.5 font-mono text-[12px] leading-none text-[#6b7280] dark:text-[#9ca3af]"
                        >
                          <li className="min-w-0" data-fact="stars">
                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[12px] font-normal tabular-nums text-[#6b7280] dark:text-[#9ca3af]">
                              <StarIcon
                                size={14}
                                className="flex-none translate-y-[0.1px] text-[#6b7280] dark:text-[#9ca3af]"
                              />
                              <span>
                                {formatNumber(item.stars)}
                                <span className="sr-only"> GitHub stars</span>
                              </span>
                            </span>
                          </li>
                          <li
                            className="flex min-w-0 items-center gap-1.5"
                            data-fact="license"
                          >
                            {item.license && (
                              <>
                                <ScaleIcon
                                  size={14}
                                  className="size-3.5 flex-none text-[#6b7280] dark:text-[#9ca3af]"
                                />
                                <span className="truncate" title={item.license}>
                                  <span aria-hidden="true">{item.license}</span>
                                  <span className="sr-only">
                                    License {item.license}
                                  </span>
                                </span>
                              </>
                            )}
                          </li>
                        </ul>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {categoryCards.length > 0 && (
            <section className="min-w-0">
              <h2 className="mb-4 text-xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
                Explore by area
              </h2>

              <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
                {categoryCards.map((areaCard, idx) => {
                  const isTinted = idx === 0;
                  return (
                    <Link
                      key={areaCard.slug}
                      href={`/area/${encodeURIComponent(areaCard.slug)}`}
                      data-tint={isTinted ? "color" : undefined}
                      className="surface-card surface-tint tint-cluster flex flex-col px-[18px] pb-4 pt-[18px]"
                      style={
                        isTinted ? { "--tint": areaCard.tintColor } : undefined
                      }
                    >
                      <span className="flex items-center justify-between gap-3">
                        <span className="flex gap-1.5" aria-hidden="true">
                          {areaCard.sampleRepos.map((sample) => (
                            <OwnerAvatar
                              key={sample.repo}
                              owner={splitRepoName(sample.repo).owner}
                              ownerId={sample.ownerId}
                              size={34}
                              className="flex-none"
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 7,
                              }}
                            />
                          ))}
                        </span>
                        <span className="font-mono text-[12.5px] font-medium tabular-nums text-[#6b7280] dark:text-[#9ca3af]">
                          {areaCard.count.toLocaleString()}
                        </span>
                      </span>
                      <h3 className="mt-4 truncate text-[15.5px] font-semibold leading-[1.3] tracking-[-0.01em] text-[#111827] dark:text-[#f3f4f6]">
                        {areaCard.label}
                      </h3>
                      {areaCard.sampleNames.length > 0 && (
                        <span className="mt-[3px] truncate text-[13px] text-[#6b7280] dark:text-[#9ca3af]">
                          {areaCard.sampleNames.join(", ")}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
