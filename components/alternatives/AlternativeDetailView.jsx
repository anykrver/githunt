"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookmarkIcon, StarIcon, SwapIcon } from "@/components/Icons";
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

export default function AlternativeDetailView({ productName }) {
  const {
    alternativesCatalog,
    loading,
    isSaved,
    toggleSaved,
  } = useRepos();

  const [sortKey, setSortKey] = useState("heat");

  const entry = useMemo(() => {
    const target = String(productName || "").trim().toLowerCase();
    return (
      alternativesCatalog.find((p) => p.name.toLowerCase() === target) || null
    );
  }, [alternativesCatalog, productName]);

  const sortedRepos = useMemo(() => {
    if (!entry) return [];
    const list = [...entry.repos];
    if (sortKey === "stars") {
      list.sort((a, b) => b.stars - a.stars || b.starsThisWeek - a.starsThisWeek);
    } else if (sortKey === "weekly") {
      list.sort((a, b) => b.starsThisWeek - a.starsThisWeek || b.stars - a.stars);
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
    return alternativesCatalog
      .filter(
        (p) =>
          p.primaryArea === entry.primaryArea &&
          p.name.toLowerCase() !== entry.name.toLowerCase()
      )
      .slice(0, 12);
  }, [alternativesCatalog, entry]);

  if (loading && !entry) {
    return (
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6">
        <div className="mb-4 h-6 w-40 rounded bg-[#e5e7eb] dark:bg-[#26292e]" />
        <div className="h-64 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]" />
      </main>
    );
  }

  if (!entry) {
    return (
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-12 text-center">
        <h1 className="text-lg font-semibold text-[#111827] dark:text-[#f3f4f6]">
          No alternatives mapped for &ldquo;{productName}&rdquo;
        </h1>
        <p className="mt-1 text-xs text-[#6b7280] dark:text-[#9ca3af]">
          Browse all commercial tools in the alternatives directory
        </p>
        <Link
          href="/alternatives"
          className="mt-4 inline-flex rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6]"
        >
          Back to alternatives
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-16">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex flex-wrap items-center justify-between gap-3"
      >
        <Link
          href="/alternatives"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
        >
          <span aria-hidden="true">←</span>
          <span>All alternatives</span>
        </Link>

        {entry.primaryArea !== "other" && (
          <Link
            href={`/area/${encodeURIComponent(entry.primaryArea)}`}
            className="text-xs text-[#6b7280] transition-colors hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
          >
            {entry.primaryAreaLabel}
          </Link>
        )}
      </nav>

      {/* Header */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#e5e7eb] pb-4 dark:border-[#26292e]">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#15803d] dark:text-emerald-400">
            <SwapIcon size={13} />
            <span>Open-source replacements</span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
            Alternatives to {entry.name}
          </h1>
          <p className="mt-1 text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
            {entry.count} {entry.count === 1 ? "repository" : "repositories"} in{" "}
            {entry.primaryAreaLabel}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#e5e7eb] bg-[#ffffff] p-1 text-xs dark:border-[#26292e] dark:bg-[#17191b]">
          {[
            { id: "heat", label: "Heat" },
            { id: "stars", label: "Stars" },
            { id: "weekly", label: "Weekly gain" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSortKey(opt.id)}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                sortKey === opt.id
                  ? "bg-[#eef7f1] text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400"
                  : "text-[#6b7280] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Comparison Table */}
      <section className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#e5e7eb] bg-[#f9fafb] text-[#6b7280] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
                <th className="px-4 py-3 font-medium">Project</th>
                <th className="px-3 py-3 font-medium">Stars</th>
                <th className="px-3 py-3 font-medium">Weekly gain</th>
                <th className="hidden px-3 py-3 font-medium md:table-cell">
                  Form
                </th>
                <th className="hidden px-3 py-3 font-medium lg:table-cell">
                  Setup
                </th>
                <th className="hidden px-3 py-3 font-medium sm:table-cell">
                  License
                </th>
                <th className="px-4 py-3 text-right font-medium">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e7eb] tabular-nums dark:divide-[#26292e]">
              {sortedRepos.map((repo) => {
                const { owner, name } = splitRepoName(repo.repo);
                const saved = isSaved(repo.repo);
                const setups = getSetupWorkflows(repo);
                return (
                  <tr
                    key={repo.repo}
                    className="transition-colors hover:bg-[#f9fafb] dark:hover:bg-[#1f2226]/50"
                  >
                    <td className="px-4 py-3.5">
                      <Link
                        href={getRepoPath(repo.repo)}
                        className="group flex items-start gap-3"
                      >
                        <OwnerAvatar
                          owner={owner}
                          ownerId={repo.ownerId}
                          size={36}
                          className="mt-0.5"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#111827] group-hover:text-[#15803d] dark:text-[#f3f4f6] dark:group-hover:text-emerald-400">
                              {name}
                            </span>
                            <span className="text-[#6b7280] dark:text-[#9ca3af]">
                              {owner}
                            </span>
                          </div>
                          <p className="mt-0.5 line-clamp-1 max-w-md text-[#6b7280] dark:text-[#9ca3af]">
                            {repo.line || repo.description}
                          </p>
                          {repo.language && (
                            <div className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                              <span
                                aria-hidden="true"
                                className="h-2 w-2 rounded-full"
                                style={{
                                  backgroundColor: getLanguageColor(
                                    repo.language
                                  ),
                                }}
                              />
                              <span>{repo.language}</span>
                            </div>
                          )}
                        </div>
                      </Link>
                    </td>

                    <td className="px-3 py-3.5 font-mono font-medium text-[#111827] dark:text-[#f3f4f6]">
                      <span className="inline-flex items-center gap-1">
                        <StarIcon
                          size={12}
                          filled
                          className="text-[#ca8a04]"
                        />
                        <span>{formatCompactNumber(repo.stars)}</span>
                      </span>
                    </td>

                    <td className="px-3 py-3.5 font-mono text-[#15803d] dark:text-emerald-400">
                      +{formatNumber(repo.starsThisWeek)}/wk
                    </td>

                    <td className="hidden px-3 py-3.5 text-[#6b7280] md:table-cell dark:text-[#9ca3af]">
                      {repo.forms?.[0] ? formatSlugTitle(repo.forms[0]) : "—"}
                    </td>

                    <td className="hidden px-3 py-3.5 text-[#6b7280] lg:table-cell dark:text-[#9ca3af]">
                      {setups[0] || "—"}
                    </td>

                    <td className="hidden px-3 py-3.5 font-mono text-[#6b7280] sm:table-cell dark:text-[#9ca3af]">
                      {repo.license || "—"}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSaved(repo.repo)}
                        aria-pressed={saved}
                        aria-label={
                          saved ? `Unsave ${repo.repo}` : `Save ${repo.repo}`
                        }
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors ${
                          saved
                            ? "border-[#15803d]/40 bg-[#eef7f1] text-[#15803d] dark:border-emerald-700 dark:bg-[#18281f] dark:text-emerald-400"
                            : "border-[#e5e7eb] bg-[#ffffff] text-[#6b7280] hover:text-[#111827] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
                        }`}
                      >
                        <BookmarkIcon size={13} filled={saved} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Related Commercial Products in Same Area */}
      {relatedProducts.length > 0 && (
        <section className="mt-6 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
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
                <span>{prod.name}</span>
                <span className="font-mono text-[10px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                  {prod.count}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
