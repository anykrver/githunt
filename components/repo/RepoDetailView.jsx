"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Breadcrumb from "@/components/Breadcrumb";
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
  StarIcon,
  SwapIcon,
  TagIcon,
} from "@/components/Icons";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import OwnerAvatar from "@/components/OwnerAvatar";
import RankDeltaBadge from "@/components/RankDeltaBadge";
import AskAiBar from "@/components/repo/AskAiBar";
import NewsletterCard from "@/components/repo/NewsletterCard";
import RelatedRepoCard from "@/components/repo/RelatedRepoCard";
import RepoBreakdownSection from "@/components/repo/RepoBreakdownSection";
import ShareMenu from "@/components/repo/ShareMenu";
import { useRepos } from "@/components/RepoProvider";
import { useClipboard } from "@/hooks/useClipboard";
import { buildEditorialTldr } from "@/lib/readmeTldr";
import { getScrollBehavior } from "@/lib/prefersReducedMotion";
import { buildRepoDescription } from "@/lib/repoDescriptionSchema";
import { fetchRepoSignals } from "@/lib/repoSignals";
import { SITE_URL } from "@/lib/seo";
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
  ai: "#15803D",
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
  finance: "#15803D",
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
  notFoundInCatalog = false,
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
  } = useRepos();

  const repo = useMemo(() => {
    if (!repoSlug) return initialRepo;
    const lower = repoSlug.toLowerCase();
    const match = repos.find((item) => item.repo.toLowerCase() === lower);
    if (match) return match;
    if (initialRepo) return initialRepo;
    return null;
  }, [repos, repoSlug, initialRepo]);

  const { copiedKey, copy } = useClipboard(1800);
  const [readmeRetryCount, setReadmeRetryCount] = useState(0);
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
    // Skip redundant client fetch when SSR already attempted loading signals for this repo.
    if (
      readmeRetryCount === 0 &&
      initialSignals &&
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
  }, [repo, initialSignals, initialTargetSlug, readmeRetryCount]);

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

  if (loading && !repo && !notFoundInCatalog) {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-8 focus:outline-none">
        <div className="mb-6 h-4 w-64 rounded bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-x-14">
          <div className="space-y-6">
            <div className="h-44 rounded-lg bg-[#ffffff] dark:bg-[#1a1a19]" />
            <div className="h-64 rounded-lg border border-[#E0E0E0] bg-[#ffffff] dark:border-[#2d2d2a] dark:bg-[#1a1a19]" />
          </div>
          <div className="h-72 rounded-lg border border-[#E0E0E0] bg-[#ffffff] dark:border-[#2d2d2a] dark:bg-[#1a1a19]" />
        </div>
      </main>
    );
  }

  if (!repo || !structured || !vitals) {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-12 text-center focus:outline-none">
        <h1 className="text-lg font-semibold text-[#141414] dark:text-[#f5f5f4]">
          Repository not found
        </h1>
        <p className="mt-1 text-xs text-[#7C7C7C] dark:text-[#a3a39e]">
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
          behavior: getScrollBehavior(),
          block: "start",
        });
      }
    }
  };

  const canonicalUrl = `${SITE_URL}${getRepoPath(repo.repo)}`;
  const badgeSnippet = `[![Featured on Githunt](https://img.shields.io/badge/Githunt-worth%20a%20look-15803d)](${canonicalUrl})`;

  const handleCopyText = (key, value) => {
    void copy(value, key);
  };

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      try {
        if (
          document.referrer &&
          new URL(document.referrer).origin === window.location.origin
        ) {
          router.back();
          return;
        }
      } catch {
        // ignore invalid referrer
      }
    }
    router.push("/");
  };

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-20 focus:outline-none">
      {/* Breadcrumb Bar (aligned to main column width on desktop) */}
      <div className="mb-8 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-x-14">
        <Breadcrumb
          backLabel="Back"
          onBack={handleBack}
          items={[
            { label: "Home", href: "/" },
            ...(repo.area
              ? [
                  {
                    label: formatAreaLabel(repo.area),
                    href: `/area/${encodeURIComponent(repo.area)}`,
                  },
                ]
              : []),
            ...(repo.subarea && repo.area
              ? [
                  {
                    label: formatSlugTitle(repo.subarea),
                    href: `/area/${encodeURIComponent(repo.area)}?sa=${encodeURIComponent(repo.subarea)}`,
                  },
                ]
              : []),
            { label: name },
          ]}
        />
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
                eager
                className="rounded-lg border border-[#E0E0E0] dark:border-[#2d2d2a]"
              />
              <div className="min-w-0 flex-1 pt-0.5">
                <h1 className="break-words text-3xl font-semibold leading-tight tracking-tight text-[#141414] sm:text-4xl dark:text-[#f5f5f4]">
                  {structured.header.name}
                </h1>

                {structured.header.alternativeTo.length > 0 ? (
                  <p className="mt-1.5 text-base font-medium leading-7 text-[#4C4C4C] dark:text-[#a3a39e]">
                    Open source alternative to{" "}
                    {structured.header.alternativeTo.map((product, idx) => (
                      <Fragment key={product}>
                        {idx > 0 &&
                          (idx === structured.header.alternativeTo.length - 1
                            ? " and "
                            : ", ")}
                        <Link
                          href={getAlternativePath(product)}
                          className="border-b border-[#CCCCCC] text-[#141414] transition-colors hover:border-[#15803D] hover:text-[#15803D] dark:border-[#4C4C4C] dark:text-[#f5f5f4] dark:hover:border-[#34d399] dark:hover:text-[#34d399]"
                        >
                          {product}
                        </Link>
                      </Fragment>
                    ))}
                  </p>
                ) : (
                  <p className="mt-1.5 font-mono text-xs text-[#7C7C7C] dark:text-[#a3a39e]">
                    {repo.repo}
                  </p>
                )}
              </div>
            </div>

            {/* Short Description */}
            <p className="mt-4 max-w-[65ch] text-[15px] leading-6 text-[#141414] dark:text-[#E0E0E0]">
              {structured.header.tagline}
            </p>

            {/* Repository Stats & Verification Ledger */}
            <div
              role="group"
              aria-label="Project facts"
              className="mt-4 border-y border-[#E0E0E0] dark:border-[#2d2d2a]"
            >
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 py-4 sm:flex sm:flex-wrap sm:items-start sm:justify-between sm:gap-x-8">
                <div className="flex min-w-0 flex-col gap-1">
                  <dt className="text-xs leading-4 text-[#4C4C4C] dark:text-[#a3a39e]">
                    Stars
                  </dt>
                  <dd className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono tabular-nums">
                    <span className="text-base font-medium leading-6 text-[#141414] dark:text-[#f5f5f4]">
                      {formatCompactNumber(repo.stars)}
                    </span>
                    {hasStarDelta && (
                      <span className="text-xs font-medium leading-4 text-[#15803D] dark:text-[#34d399]">
                        {starDeltaLabel}
                      </span>
                    )}
                  </dd>
                </div>

                {repo.rank && (
                  <div className="flex min-w-0 flex-col gap-1">
                    <dt className="text-xs leading-4 text-[#4C4C4C] dark:text-[#a3a39e]">
                      Global rank
                    </dt>
                    <dd className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="text-base font-medium leading-6 text-[#141414] dark:text-[#f5f5f4]">
                        #{repo.rank}
                      </span>
                      {hasRankDelta && <RankDeltaBadge delta={repo.rankDelta} />}
                    </dd>
                  </div>
                )}

                {repo.language && (
                  <div className="flex min-w-0 flex-col gap-1">
                    <dt className="text-xs leading-4 text-[#4C4C4C] dark:text-[#a3a39e]">
                      Language
                    </dt>
                    <dd className="flex h-6 items-center gap-2 text-sm font-medium leading-6 text-[#141414] dark:text-[#f5f5f4]">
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
                  <dt className="text-xs leading-4 text-[#4C4C4C] dark:text-[#a3a39e]">
                    License
                  </dt>
                  <dd className="truncate text-sm font-medium leading-6 text-[#141414] dark:text-[#f5f5f4]">
                    {repo.license || "No license"}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#E0E0E0] py-3 text-xs leading-4 text-[#4C4C4C] dark:border-[#2d2d2a] dark:text-[#a3a39e]">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 shrink-0 rounded-full ${activity.dotClass}`}
                    />
                    <span
                      className={
                        activity.level === "active"
                          ? "font-medium text-[#141414] dark:text-[#E0E0E0]"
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
                        className="text-[#CCCCCC] dark:text-[#3f3f3b]"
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
                  <span className="font-mono text-xs tabular-nums text-[#4C4C4C] dark:text-[#a3a39e]">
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
                  className="order-1 inline-flex h-11 min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-md bg-gradient-to-b from-[#15803D] to-[#15803D] px-5 text-sm font-medium whitespace-nowrap text-white shadow-[0_0_0_1px_#166534] transition-[transform,background-color,border-color,color,box-shadow,filter] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] hover:-translate-y-px hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] disabled:pointer-events-none disabled:opacity-50 sm:w-auto sm:px-8 dark:from-[#34d399] dark:to-[#34d399] dark:text-[#09120c] dark:shadow-[0_0_0_1px_#059669] dark:focus-visible:outline-[#34d399] [&_svg]:pointer-events-none [&_svg]:shrink-0"
                >
                  <GlobeIcon size={16} />
                  <span>
                    Visit website
                    <span className="sr-only">
                      {" "}for {structured.header.name} (opens in a new tab)
                    </span>
                  </span>
                  <ExternalLinkIcon size={14} />
                </a>
              )}

              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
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
                <span className="sr-only">
                  {" "}repository {repo.repo} (opens in a new tab),
                </span>
                <span
                  className={`ml-1.5 inline-flex h-full items-center gap-1 border-l pl-2.5 font-mono text-xs tabular-nums ${
                    structured.header.websiteUrl
                      ? "border-[#E0E0E0] text-[#3f3f3b] dark:border-[#2d2d2a] dark:text-[#CCCCCC]"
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
                  <span className="sr-only"> stars</span>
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
                className="max-w-[68ch] border-l-2 border-l-[#15803D] py-1 pl-5 dark:border-l-[#34d399]"
              >
                <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#15803D] dark:text-[#34d399]">
                  <MessageCircleIcon size={14} className="h-3.5 w-3.5" />
                  <span>TL;DR</span>
                </div>
                <p className="max-w-none text-[15px] leading-7 text-[#141414] dark:text-[#f5f5f4]">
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
                  className="text-base font-semibold tracking-tight text-[#141414] dark:text-[#f5f5f4]"
                >
                  README
                </h2>
                {readmeState.repo === repo.repo &&
                  readmeState.status === "loaded" && (
                    <span className="rounded border border-[#E0E0E0] bg-[#ffffff] px-1.5 py-0.5 font-mono text-[10px] font-normal text-[#7C7C7C] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:text-[#a3a39e]">
                      README.md · {readmeState.branch}
                    </span>
                  )}
              </div>
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-[#4C4C4C] transition-colors hover:bg-[#E0E0E0]/50 hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#a3a39e] dark:hover:bg-[#222220] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
              >
                <span>
                  View on GitHub
                  <span className="sr-only">
                    {" "}{repo.repo} (opens in a new tab)
                  </span>
                </span>
                <ArrowUpRightIcon size={12} />
              </a>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#ffffff] px-5 py-6 sm:px-7 sm:py-7 dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
              {isReadmeLoading ? (
                <div className="space-y-3 py-2">
                  <div className="mx-auto h-10 w-44 animate-pulse rounded bg-[#F3F4FA] dark:bg-[#2d2d2a]" />
                  <div className="mx-auto h-3.5 w-2/3 animate-pulse rounded bg-[#F3F4FA] dark:bg-[#2d2d2a]" />
                  <div className="h-3.5 w-full animate-pulse rounded bg-[#F3F4FA] dark:bg-[#2d2d2a]" />
                  <div className="h-3.5 w-5/6 animate-pulse rounded bg-[#F3F4FA] dark:bg-[#2d2d2a]" />
                  <div className="h-24 w-full animate-pulse rounded bg-[#F3F4FA] dark:bg-[#2d2d2a]" />
                </div>
              ) : readmeState.status === "error" ? (
                <div className="flex flex-wrap items-center gap-3 text-sm text-[#7C7C7C] dark:text-[#a3a39e]">
                  <p>
                    {readmeState.error}.{" "}
                    <a
                      href={githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#15803D] underline dark:text-[#34d399]"
                    >
                      View on GitHub <span aria-hidden="true">↗</span>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </p>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setReadmeState((prev) => ({
                        ...prev,
                        repo: null,
                        status: "idle",
                        error: "",
                      }));
                      setReadmeRetryCount((c) => c + 1);
                    }}
                  >
                    Retry
                  </Button>
                </div>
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
              <h2 className="type-eyebrow">
                Repository links
              </h2>
              <div className="mt-2.5 -mx-3.5 divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                <a
                  href={`${githubUrl}/archive/HEAD.zip`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3.5 text-sm font-medium text-[#3f3f3b] transition-colors duration-150 hover:bg-black/[0.04] hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:focus-visible:outline-[#34d399] dark:text-[#CCCCCC] dark:hover:bg-white/[0.05] dark:hover:text-[#f5f5f4]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <DownloadIcon
                      size={15}
                      className="text-[#7C7C7C] transition-colors group-hover:text-[#141414] dark:text-[#a3a39e] dark:group-hover:text-[#f5f5f4]"
                    />
                    <span className="truncate">Download ZIP<span className="sr-only"> (opens in a new tab)</span></span>
                  </span>
                  <ArrowUpRightIcon
                    size={14}
                    className="text-[#a3a39e] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4C4C4C] dark:text-[#7C7C7C] dark:group-hover:text-[#CCCCCC]"
                  />
                </a>
                <a
                  href={`${githubUrl}/releases`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3.5 text-sm font-medium text-[#3f3f3b] transition-colors duration-150 hover:bg-black/[0.04] hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:focus-visible:outline-[#34d399] dark:text-[#CCCCCC] dark:hover:bg-white/[0.05] dark:hover:text-[#f5f5f4]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <TagIcon
                      size={15}
                      className="text-[#7C7C7C] transition-colors group-hover:text-[#141414] dark:text-[#a3a39e] dark:group-hover:text-[#f5f5f4]"
                    />
                    <span className="truncate">Releases<span className="sr-only"> (opens in a new tab)</span></span>
                  </span>
                  <ArrowUpRightIcon
                    size={14}
                    className="text-[#a3a39e] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4C4C4C] dark:text-[#7C7C7C] dark:group-hover:text-[#CCCCCC]"
                  />
                </a>
                <a
                  href={`${githubUrl}/issues?q=is%3Aopen+label%3A%22good+first+issue%22`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3.5 text-sm font-medium text-[#3f3f3b] transition-colors duration-150 hover:bg-black/[0.04] hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:focus-visible:outline-[#34d399] dark:text-[#CCCCCC] dark:hover:bg-white/[0.05] dark:hover:text-[#f5f5f4]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <CircleDotIcon
                      size={15}
                      className="text-[#7C7C7C] transition-colors group-hover:text-[#141414] dark:text-[#a3a39e] dark:group-hover:text-[#f5f5f4]"
                    />
                    <span className="truncate">Good first issues<span className="sr-only"> (opens in a new tab)</span></span>
                  </span>
                  <ArrowUpRightIcon
                    size={14}
                    className="text-[#a3a39e] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4C4C4C] dark:text-[#7C7C7C] dark:group-hover:text-[#CCCCCC]"
                  />
                </a>
                <span role="status" aria-live="polite" className="sr-only">
                  {copiedKey === "badge" ? "Markdown badge copied to clipboard" : ""}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyText("badge", badgeSnippet)}
                  className={`group flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:focus-visible:outline-[#34d399] ${
                    copiedKey === "badge"
                      ? "bg-[#eef7f1] text-[#15803D] hover:bg-[#e2f2e7] dark:bg-[#18281f] dark:text-[#34d399] dark:hover:bg-[#1f3327]"
                      : "text-[#3f3f3b] hover:bg-black/[0.04] hover:text-[#141414] dark:text-[#CCCCCC] dark:hover:bg-white/[0.05] dark:hover:text-[#f5f5f4]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {copiedKey === "badge" ? (
                      <CheckIcon
                        size={15}
                        className="text-[#15803D] dark:text-[#34d399]"
                      />
                    ) : (
                      <CopyIcon
                        size={15}
                        className="text-[#7C7C7C] transition-colors group-hover:text-[#141414] dark:text-[#a3a39e] dark:group-hover:text-[#f5f5f4]"
                      />
                    )}
                    <span className="truncate">
                      {copiedKey === "badge"
                        ? "Copied Markdown badge"
                        : "Copy badge"}
                    </span>
                  </span>
                  <span className="type-meta-sm uppercase tracking-[0.08em]">
                    {copiedKey === "badge" ? "Done" : "MD"}
                  </span>
                </button>
                <span role="status" aria-live="polite" className="sr-only">
                  {copiedKey === "badge" ? "Markdown badge copied to clipboard" : ""}
                </span>
              </div>
            </div>

            {structured.header.alternativeTo.length > 0 && (
              <div className="border-t border-black/[0.06] px-5 py-4 dark:border-white/[0.07]">
                <div className="type-eyebrow inline-flex items-center gap-2">
                  <SwapIcon
                    size={14}
                    className="h-3.5 w-3.5 text-[#4C4C4C] dark:text-[#a3a39e]"
                  />
                  <span>Replaces</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {structured.header.alternativeTo.map((product) => (
                    <Link
                      key={product}
                      href={getAlternativePath(product)}
                      className="rounded-full border border-[#ccebd6] bg-[#eef7f1] px-2.5 py-1.5 text-[13px] font-medium leading-none text-[#15803D] transition-colors hover:bg-[#e2f2e7] dark:border-[#233329]/70 dark:bg-[#18281f] dark:text-[#34d399] dark:hover:bg-[#1f3327]"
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
                <h2 className="type-eyebrow">
                  Topics
                </h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {allTopics.map((topic) => (
                    <Link
                      key={topic}
                      href={`/?q=${encodeURIComponent(topic)}`}
                      className="type-meta max-w-full truncate rounded-md border border-black/[0.07] bg-white/75 px-2.5 py-1.5 text-[#4C4C4C] transition-colors hover:border-black/[0.15] hover:bg-white hover:text-[#141414] dark:border-white/[0.08] dark:bg-[#121211]/60 dark:text-[#a3a39e] dark:hover:border-white/[0.18] dark:hover:bg-[#222220] dark:hover:text-[#f5f5f4]"
                    >
                      {topic}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Discussions */}
            <div className="border-t border-black/[0.06] px-5 pt-4 pb-3 dark:border-white/[0.07]">
              <h2 className="type-eyebrow">
                Discussions
              </h2>
              <div className="mt-2.5 -mx-3.5 divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                <a
                  href={`https://hn.algolia.com/?q=${encodeURIComponent(repo.repo)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3.5 text-sm font-medium text-[#3f3f3b] transition-colors duration-150 hover:bg-black/[0.04] hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:focus-visible:outline-[#34d399] dark:text-[#CCCCCC] dark:hover:bg-white/[0.05] dark:hover:text-[#f5f5f4]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <HackerNewsIcon size={16} />
                    <span className="truncate">Hacker News<span className="sr-only"> (opens in a new tab)</span></span>
                  </span>
                  <ArrowUpRightIcon
                    size={14}
                    className="text-[#a3a39e] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4C4C4C] dark:text-[#7C7C7C] dark:group-hover:text-[#CCCCCC]"
                  />
                </a>
                <a
                  href={`https://www.reddit.com/search/?q=${encodeURIComponent(repo.repo)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-10 w-full items-center justify-between gap-2 rounded-lg px-3.5 text-sm font-medium text-[#3f3f3b] transition-colors duration-150 hover:bg-black/[0.04] hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:focus-visible:outline-[#34d399] dark:text-[#CCCCCC] dark:hover:bg-white/[0.05] dark:hover:text-[#f5f5f4]"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <RedditIcon size={16} />
                    <span className="truncate">Reddit<span className="sr-only"> (opens in a new tab)</span></span>
                  </span>
                  <ArrowUpRightIcon
                    size={14}
                    className="text-[#a3a39e] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4C4C4C] dark:text-[#7C7C7C] dark:group-hover:text-[#CCCCCC]"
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
        <div className="mt-12 space-y-10 border-t border-[#E0E0E0] pt-10 dark:border-[#2d2d2a]">
          {alternativeCards.length > 0 && primaryAlternativeEntry && (
            <section
              id="alternatives"
              className="group/section relative scroll-mt-24"
              aria-labelledby="alternatives-heading"
            >
              <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#4C4C4C] dark:text-[#a3a39e]">
                <SwapIcon
                  size={14}
                  className="h-3.5 w-3.5 text-[#4C4C4C] dark:text-[#a3a39e]"
                />
                <span>alternatives</span>
              </div>

              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  id="alternatives-heading"
                  className="max-w-3xl text-2xl font-semibold leading-tight text-[#141414] sm:text-[25px] dark:text-[#f5f5f4]"
                >
                  Other ways to replace {primaryAlternativeEntry.name}
                  <a
                    href="#alternatives"
                    className="ml-2 rounded px-0.5 font-mono text-base font-normal text-[#4C4C4C] opacity-0 transition-opacity duration-200 hover:text-[#15803D] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] group-hover/section:opacity-100 dark:text-[#a3a39e] dark:hover:text-[#34d399] dark:focus-visible:outline-[#34d399]"
                    aria-label={`Link to Other ways to replace ${primaryAlternativeEntry.name}`}
                  >
                    <span aria-hidden="true">#</span>
                  </a>
                </h2>
                <Link
                  href={getAlternativePath(primaryAlternativeEntry.name)}
                  className="text-xs font-medium text-[#15803D] hover:underline dark:text-[#34d399]"
                >
                  All {primaryAlternativeEntry.count}{" "}
                  {primaryAlternativeEntry.name} alternatives →
                </Link>
              </div>

              <div className="grid gap-3 sm:grid-cols-2" data-zone="item-alternatives">
                {alternativeCards.map((peer, idx) => (
                  <RelatedRepoCard
                    key={peer.repo}
                    repo={peer}
                    metaLabel="Alternative to"
                    metaValue={primaryAlternativeEntry.name}
                    tint={SIMILAR_CARD_TINTS[idx % SIMILAR_CARD_TINTS.length]}
                    rank={idx + 1}
                  />
                ))}
              </div>
            </section>
          )}

          {similarTools.length > 0 && (
            <section
              id="similar"
              className="group/section relative scroll-mt-24"
              aria-labelledby="similar-heading"
            >
              <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#4C4C4C] dark:text-[#a3a39e]">
                <EyeIcon
                  size={14}
                  className="h-3.5 w-3.5 text-[#4C4C4C] dark:text-[#a3a39e]"
                />
                <span>also worth a look</span>
              </div>
              <h2
                id="similar-heading"
                className="mb-5 max-w-3xl text-2xl font-semibold leading-tight text-[#141414] sm:text-[25px] dark:text-[#f5f5f4]"
              >
                Similar open-source tools
                <a
                  href="#similar"
                  className="ml-2 rounded px-0.5 font-mono text-base font-normal text-[#4C4C4C] opacity-0 transition-opacity duration-200 hover:text-[#15803D] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] group-hover/section:opacity-100 dark:text-[#a3a39e] dark:hover:text-[#34d399] dark:focus-visible:outline-[#34d399]"
                  aria-label="Link to Similar open-source tools"
                >
                  <span aria-hidden="true">#</span>
                </a>
              </h2>

              <div className="grid gap-3 sm:grid-cols-2" data-zone="item-related">
                {similarTools.map((item, idx) => {
                  const { owner: itemOwner } = splitRepoName(item.repo);
                  const altName = item.alternativeTo?.[0] || null;
                  return (
                    <RelatedRepoCard
                      key={item.repo}
                      repo={item}
                      metaLabel={
                        altName
                          ? "Alternative to"
                          : item.language
                            ? "Built in"
                            : "By"
                      }
                      metaValue={altName || item.language || itemOwner}
                      tint={SIMILAR_CARD_TINTS[idx % SIMILAR_CARD_TINTS.length]}
                      rank={idx + 1}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {categoryCards.length > 0 && (
            <section className="min-w-0">
              <h2 className="mb-4 text-xl font-semibold tracking-tight text-[#141414] dark:text-[#f5f5f4]">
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
                        <span className="font-mono text-[12.5px] font-medium tabular-nums text-[#7C7C7C] dark:text-[#a3a39e]">
                          {areaCard.count.toLocaleString()}
                        </span>
                      </span>
                      <h3 className="mt-4 truncate text-[15.5px] font-semibold leading-[1.3] tracking-[-0.01em] text-[#141414] dark:text-[#f5f5f4]">
                        {areaCard.label}
                      </h3>
                      {areaCard.sampleNames.length > 0 && (
                        <span className="mt-[3px] truncate text-[13px] text-[#7C7C7C] dark:text-[#a3a39e]">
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
