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
        <div className="mb-8 h-6 w-48 rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
        <div className="mb-6 h-24 rounded-xl bg-[#e5e7eb]/60 dark:bg-[#17191b]" />
        <div className="h-64 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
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
        <h1 className="text-lg font-semibold text-[#111827] dark:text-[#f3f4f6]">
          No alternatives mapped for &ldquo;{productName}&rdquo;
        </h1>
        <p className="mt-1 text-xs text-[#6b7280] dark:text-[#9ca3af]">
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
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e7eb] pb-5 dark:border-[#26292e]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs leading-4 text-[#4b5563] dark:text-[#9ca3af]">
            <SwapIcon
              size={14}
              className="text-[#15803d] dark:text-emerald-400"
            />
            <span>Open-source replacements</span>
          </div>
          <h1 className="mt-2 flex items-center gap-2.5 text-2xl font-semibold leading-8 tracking-tight text-[#111827] sm:text-3xl sm:leading-9 dark:text-[#f3f4f6]">
            {showLogo && <BrandLogo name={entry.name} size={26} />}
            <span>Alternatives to {entry.name}</span>
          </h1>
          <p className="mt-2 max-w-[65ch] text-[15px] leading-6 text-[#4b5563] dark:text-[#9ca3af]">
            Open-source GitHub repositories that replace {entry.name}, ranked by
            momentum and stars.
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-xs tabular-nums text-[#4b5563] dark:text-[#9ca3af]">
            <span>
              {entry.count} {entry.count === 1 ? "tool" : "tools"}
            </span>
            {entry.primaryArea !== "other" && (
              <>
                <span aria-hidden="true">·</span>
                <Link
                  href={`/area/${encodeURIComponent(entry.primaryArea)}`}
                  className="font-sans underline decoration-[#d1d5db] underline-offset-2 transition-colors hover:text-[#111827] hover:decoration-[#111827] dark:decoration-[#374151] dark:hover:text-[#f3f4f6] dark:hover:decoration-[#f3f4f6]"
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
          className="inline-flex shrink-0 gap-1 rounded-lg border border-[#e5e7eb] bg-[#ffffff] p-1 text-xs dark:border-[#26292e] dark:bg-[#17191b]"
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
        className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#ffffff] divide-y divide-[#e5e7eb] dark:border-[#26292e] dark:bg-[#17191b] dark:divide-[#26292e]"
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
              className="group flex flex-col gap-3 p-5 transition-colors hover:bg-[#f9fafb] sm:flex-row sm:items-center sm:justify-between dark:hover:bg-[#1c1f23]"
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
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-4 text-[#4b5563] dark:text-[#9ca3af]">
                      {metaParts.map((part, idx) => (
                        <span
                          key={`${repo.repo}-meta-${idx}`}
                          className="inline-flex items-center gap-2"
                        >
                          {idx > 0 && (
                            <span
                              aria-hidden="true"
                              className="text-[#d1d5db] dark:text-[#374151]"
                            >
                              ·
                            </span>
                          )}
                          <span
                            className={
                              idx === 0
                                ? "font-medium text-[#15803d] dark:text-emerald-400"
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
                      className="truncate text-[15px] font-semibold leading-6 text-[#111827] transition-colors group-hover:text-[#15803d] dark:text-[#f3f4f6] dark:group-hover:text-emerald-400"
                    >
                      {name}
                    </Link>
                    <span className="shrink-0 font-mono text-xs text-[#4b5563] dark:text-[#9ca3af]">
                      {owner}
                    </span>
                  </div>

                  <p className="mt-1 line-clamp-2 max-w-[65ch] text-[13px] leading-5 text-[#4b5563] dark:text-[#9ca3af]">
                    {repo.line || repo.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-3 pl-[54px] font-mono text-xs tabular-nums sm:justify-end sm:pl-0">
                <div className="flex items-center gap-3 text-[#4b5563] dark:text-[#9ca3af]">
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
                  <span className="font-medium text-[#111827] dark:text-[#f3f4f6]">
                    {formatCompactNumber(repo.stars)}
                  </span>
                  {repo.starsThisWeek > 0 && (
                    <span className="font-medium text-[#15803d] dark:text-emerald-400">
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
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#4b5563] transition-colors hover:bg-[#e5e7eb]/60 hover:text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6] dark:focus-visible:outline-emerald-400"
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
        <section className="mt-6 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
            Other {entry.primaryAreaLabel} tools with open-source alternatives
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {relatedProducts.map((prod) => (
              <Link
                key={prod.name}
                href={getAlternativePath(prod.name)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-2.5 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:border-[#15803d]/40 hover:bg-[#eef7f1] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:border-emerald-700 dark:hover:bg-[#18281f]"
              >
                {hasBrandLogo(prod.name) && (
                  <BrandLogo name={prod.name} size={14} />
                )}
                <span>{prod.name}</span>
                <span className="font-mono text-[10px] text-[#4b5563] tabular-nums dark:text-[#9ca3af]">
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
          className="text-xs font-medium text-[#4b5563] transition-colors hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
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
