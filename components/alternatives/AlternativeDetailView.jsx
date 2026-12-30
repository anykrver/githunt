"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BrandLogo, hasBrandLogo } from "@/components/BrandLogos";
import Breadcrumb from "@/components/Breadcrumb";
import Button, { buttonClass } from "@/components/Button";
import ErrorBanner from "@/components/ErrorBanner";
import { ArrowRightIcon, BookmarkIcon, SwapIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import { getSetupWorkflows } from "@/lib/catalogEngine";
import {
  calculateHeat,
  formatCompactNumber,
  formatNumber,
  formatSlugTitle,
  getAlternativePath,
  getLanguageColor,
  getRepoPath,
  splitRepoName,
} from "@/lib/repos";

export default function AlternativeDetailView({
  productName,
  initialEntry = null,
  initialRelatedProducts = [],
}) {
  const { alternativesCatalog, loading, error, retryLoad, isSaved, toggleSaved } =
    useRepos();
  const [sortKey, setSortKey] = useState("heat");

  const entry = useMemo(() => {
    const target = String(productName || "").trim().toLowerCase();
    return (
      alternativesCatalog.find((p) => p.name.toLowerCase() === target) ||
      initialEntry ||
      null
    );
  }, [alternativesCatalog, productName, initialEntry]);

  const sortedRepos = useMemo(() => {
    if (!entry) return [];
    const list = [...entry.repos];
    if (sortKey === "stars") {
      list.sort(
        (a, b) => b.stars - a.stars || b.starsThisWeek - a.starsThisWeek
      );
    } else if (sortKey === "weekly") {
      list.sort(
        (a, b) => b.starsThisWeek - a.starsThisWeek || b.stars - a.stars
      );
    } else {
      list.sort(
        (a, b) =>
          calculateHeat(b.starsThisWeek, b.stars) -
            calculateHeat(a.starsThisWeek, a.stars) || b.stars - a.stars
      );
    }
    return list;
  }, [entry, sortKey]);

  const relatedProducts = useMemo(() => {
    if (!entry) return [];
    const liveRelated = alternativesCatalog
      .filter(
        (p) =>
          p.primaryArea === entry.primaryArea &&
          p.name.toLowerCase() !== entry.name.toLowerCase()
      )
      .slice(0, 12);
    return liveRelated.length > 0 ? liveRelated : initialRelatedProducts;
  }, [alternativesCatalog, entry, initialRelatedProducts]);

  if (loading && !entry) {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-20 focus:outline-none">
        <div className="mb-8 h-6 w-48 rounded bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
        <div className="mb-6 h-24 rounded-lg bg-[#E0E0E0]/60 dark:bg-[#1a1a19]" />
        <div className="h-64 rounded-lg border border-[#E0E0E0] bg-[#ffffff] dark:border-[#2d2d2a] dark:bg-[#1a1a19]" />
      </main>
    );
  }

  if (error && !entry) {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-12 focus:outline-none">
        <ErrorBanner
          title="Unable to load alternatives"
          message={error}
          onRetry={retryLoad}
          centered
          className="mx-auto max-w-md"
          secondaryAction={
            <Link
              href="/alternatives"
              className={buttonClass({ variant: "ghost" })}
            >
              Back to alternatives
            </Link>
          }
        />
      </main>
    );
  }

  if (!entry) {
    return (
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-12 text-center focus:outline-none">
        <h1 className="text-lg font-semibold text-[#141414] dark:text-[#f5f5f4]">
          No alternatives mapped for &ldquo;{productName}&rdquo;
        </h1>
        <p className="mt-1 text-xs text-[#7C7C7C] dark:text-[#a3a39e]">
          Browse all commercial tools in the alternatives directory
        </p>
        <Link
          href="/alternatives"
          className={buttonClass({ variant: "secondary", className: "mt-4" })}
        >
          Back to alternatives
        </Link>
      </main>
    );
  }

  const showLogo = hasBrandLogo(entry.name);

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-20 focus:outline-none">
      <Breadcrumb
        backLabel="All alternatives"
        backHref="/alternatives"
        items={[
          { label: "Home", href: "/" },
          { label: "Alternatives", href: "/alternatives" },
          { label: entry.name },
        ]}
        className="mb-8"
      />

      {/* Header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#E0E0E0] pb-5 dark:border-[#2d2d2a]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs leading-4 text-[#4C4C4C] dark:text-[#a3a39e]">
            <SwapIcon
              size={14}
              className="text-[#15803D] dark:text-[#34d399]"
            />
            <span>Open-source replacements</span>
          </div>
          <h1 className="mt-2 flex items-center gap-2.5 text-2xl font-semibold leading-8 tracking-tight text-[#141414] sm:text-3xl sm:leading-9 dark:text-[#f5f5f4]">
            {showLogo && <BrandLogo name={entry.name} size={26} />}
            <span>Alternatives to {entry.name}</span>
          </h1>
          <p className="mt-2 max-w-[65ch] text-[15px] leading-6 text-[#4C4C4C] dark:text-[#a3a39e]">
            Open-source GitHub repositories that replace {entry.name}, ranked by
            momentum and stars.
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-xs tabular-nums text-[#4C4C4C] dark:text-[#a3a39e]">
            <span>
              {entry.count} {entry.count === 1 ? "tool" : "tools"}
            </span>
            {entry.primaryArea !== "other" && (
              <>
                <span aria-hidden="true">·</span>
                <Link
                  href={`/area/${encodeURIComponent(entry.primaryArea)}`}
                  className="font-sans underline decoration-[#CCCCCC] underline-offset-2 transition-colors hover:text-[#141414] hover:decoration-[#141414] dark:decoration-[#3f3f3b] dark:hover:text-[#f5f5f4] dark:hover:decoration-[#f5f5f4]"
                >
                  {entry.primaryAreaLabel}
                </Link>
              </>
            )}
          </p>
        </div>

        <div
          role="group"
          aria-label="Sort alternatives"
          className="inline-flex shrink-0 gap-1 rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-1 text-xs dark:border-[#2d2d2a] dark:bg-[#1a1a19]"
        >
          {[
            { id: "heat", label: "Heat" },
            { id: "stars", label: "Stars" },
            { id: "weekly", label: "Weekly gain" },
          ].map((opt) => (
            <Button
              key={opt.id}
              variant="ghost"
              active={sortKey === opt.id}
              aria-pressed={sortKey === opt.id}
              onClick={() => setSortKey(opt.id)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
      </header>

      {/* Single grouped hairline card matching Collections stack view */}
      <section
        aria-label={`Alternatives to ${entry.name}`}
        className="overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#ffffff] divide-y divide-[#E0E0E0] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:divide-[#2d2d2a]"
      >
        {sortedRepos.map((repo) => {
          const { owner, name } = splitRepoName(repo.repo);
          const saved = isSaved(repo.repo);
          const setups = getSetupWorkflows(repo);
          const metaParts = [
            repo.forms?.[0] ? formatSlugTitle(repo.forms[0]) : null,
            setups[0] || null,
            repo.license || null,
          ].filter(Boolean);

          return (
            <div
              key={repo.repo}
              className="group flex flex-col gap-3 p-5 transition-colors hover:bg-[#FFFFFF] sm:flex-row sm:items-center sm:justify-between dark:hover:bg-[#222220]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3.5">
                <Link
                  href={getRepoPath(repo.repo)}
                  className="shrink-0"
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  <OwnerAvatar
                    owner={owner}
                    ownerId={repo.ownerId}
                    size={40}
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  {metaParts.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-4 text-[#4C4C4C] dark:text-[#a3a39e]">
                      {metaParts.map((part, idx) => (
                        <span
                          key={`${repo.repo}-meta-${idx}`}
                          className="inline-flex items-center gap-2"
                        >
                          {idx > 0 && (
                            <span
                              aria-hidden="true"
                              className="text-[#CCCCCC] dark:text-[#3f3f3b]"
                            >
                              ·
                            </span>
                          )}
                          <span
                            className={
                              idx === 0
                                ? "font-medium text-[#15803D] dark:text-[#34d399]"
                                : repo.license && part === repo.license
                                  ? "font-mono"
                                  : ""
                            }
                          >
                            {part}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-1 flex min-w-0 items-baseline gap-2">
                    <Link
                      href={getRepoPath(repo.repo)}
                      className="truncate text-[15px] font-semibold leading-6 text-[#141414] transition-colors group-hover:text-[#15803D] dark:text-[#f5f5f4] dark:group-hover:text-[#34d399]"
                    >
                      {name}
                    </Link>
                    <span className="shrink-0 font-mono text-xs text-[#4C4C4C] dark:text-[#a3a39e]">
                      {owner}
                    </span>
                  </div>

                  <p className="mt-1 line-clamp-2 max-w-[65ch] text-[13px] leading-5 text-[#4C4C4C] dark:text-[#a3a39e]">
                    {repo.line || repo.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-3 pl-[54px] font-mono text-xs tabular-nums sm:justify-end sm:pl-0">
                <div className="flex items-center gap-3 text-[#4C4C4C] dark:text-[#a3a39e]">
                  {repo.language && (
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: getLanguageColor(repo.language),
                        }}
                      />
                      <span className="font-sans">{repo.language}</span>
                    </span>
                  )}
                  <span className="font-medium text-[#141414] dark:text-[#f5f5f4]">
                    {formatCompactNumber(repo.stars)}
                  </span>
                  {repo.starsThisWeek > 0 && (
                    <span className="font-medium text-[#15803D] dark:text-[#34d399]">
                      +{formatNumber(repo.starsThisWeek)}/wk
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="secondary"
                    active={saved}
                    icon
                    title={saved ? `Unsave ${repo.repo}` : `Save ${repo.repo}`}
                    onClick={() => toggleSaved(repo.repo)}
                    aria-pressed={saved}
                    aria-label={
                      saved ? `Unsave ${repo.repo}` : `Save ${repo.repo}`
                    }
                  >
                    <BookmarkIcon size={14} filled={saved} />
                  </Button>
                  <Link
                    href={getRepoPath(repo.repo)}
                    aria-label={`Open ${repo.repo}`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#4C4C4C] transition-colors hover:bg-[#E0E0E0]/60 hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#a3a39e] dark:hover:bg-[#2d2d2a] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
                  >
                    <ArrowRightIcon size={14} />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Related Commercial Products in Same Area */}
      {relatedProducts.length > 0 && (
        <section className="mt-6 rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-5 dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
          <h2 className="text-xs font-semibold text-[#141414] dark:text-[#f5f5f4]">
            Other {entry.primaryAreaLabel} tools with open-source alternatives
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {relatedProducts.map((prod) => (
              <Link
                key={prod.name}
                href={getAlternativePath(prod.name)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E0E0E0] bg-[#F3F4FA] px-2.5 py-1.5 text-xs font-medium text-[#141414] transition-colors hover:border-[#15803D]/40 hover:bg-[#eef7f1] dark:border-[#2d2d2a] dark:bg-[#121211] dark:text-[#f5f5f4] dark:hover:border-[#233329] dark:hover:bg-[#18281f]"
              >
                {hasBrandLogo(prod.name) && (
                  <BrandLogo name={prod.name} size={14} />
                )}
                <span>{prod.name}</span>
                <span className="font-mono text-[10px] text-[#4C4C4C] tabular-nums dark:text-[#a3a39e]">
                  {prod.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-6">
        <Link
          href="/alternatives"
          className="text-xs font-medium text-[#4C4C4C] transition-colors hover:text-[#141414] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4]"
        >
          ← Browse all{" "}
          {alternativesCatalog.length > 0
            ? `${alternativesCatalog.length.toLocaleString()} `
            : ""}
          alternatives
        </Link>
      </div>
    </main>
  );
}
