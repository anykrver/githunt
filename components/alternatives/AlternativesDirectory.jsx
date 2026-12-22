"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CloseIcon, SearchIcon, SwapIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  getAlternativePath,
  getAreaMeta,
  getRepoPath,
  splitRepoName,
} from "@/lib/repos";

export default function AlternativesDirectory() {
  const { alternativesCatalog, loading, error } = useRepos();
  const [productQuery, setProductQuery] = useState("");
  const [selectedArea, setSelectedArea] = useState("");

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return alternativesCatalog.filter((prod) => {
      if (selectedArea && prod.primaryArea !== selectedArea) return false;
      if (!q) return true;
      return (
        prod.name.toLowerCase().includes(q) ||
        prod.primaryAreaLabel.toLowerCase().includes(q) ||
        prod.repos.some((r) => r.repo.toLowerCase().includes(q))
      );
    });
  }, [alternativesCatalog, productQuery, selectedArea]);

  const areaFilters = useMemo(() => {
    const map = new Map();
    for (const prod of alternativesCatalog) {
      if (!map.has(prod.primaryArea)) {
        const meta = getAreaMeta(prod.primaryArea);
        map.set(prod.primaryArea, {
          slug: prod.primaryArea,
          label: meta.label,
          order: meta.order,
          count: 0,
        });
      }
      map.get(prod.primaryArea).count += 1;
    }
    return Array.from(map.values()).sort(
      (a, b) => a.order - b.order || b.count - a.count
    );
  }, [alternativesCatalog]);

  const groupedByArea = useMemo(() => {
    const groups = new Map();
    for (const prod of filteredProducts) {
      if (!groups.has(prod.primaryArea)) {
        const meta = getAreaMeta(prod.primaryArea);
        groups.set(prod.primaryArea, {
          slug: prod.primaryArea,
          label: meta.label,
          order: meta.order,
          products: [],
        });
      }
      groups.get(prod.primaryArea).products.push(prod);
    }
    return Array.from(groups.values()).sort(
      (a, b) => a.order - b.order || b.products.length - a.products.length
    );
  }, [filteredProducts]);

  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-16">
      {/* Page Header */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#e5e7eb] pb-4 dark:border-[#26292e]">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#15803d] dark:text-emerald-400">
            <SwapIcon size={13} />
            <span>Alternatives</span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
            Open-source alternatives
          </h1>
          <p className="mt-1 text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
            {loading
              ? "Loading alternatives directory"
              : `${alternativesCatalog.length.toLocaleString()} commercial tools mapped to open-source repositories`}
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
        >
          ← All repos
        </Link>
      </div>

      {/* Product Search & Area Filter Bar */}
      <div className="mb-5 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1">
            <SearchIcon
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6b7280] dark:text-[#9ca3af]"
            />
            <input
              type="text"
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
              placeholder="Find a product or project, like Notion, Mailchimp, or Figma"
              aria-label="Filter commercial products"
              className="h-9 w-full rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] pr-9 pl-9 text-xs text-[#111827] placeholder:text-[#6b7280] focus:border-[#15803d]/50 focus:bg-[#ffffff] focus:outline-none dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af] dark:focus:border-emerald-700 dark:focus:bg-[#17191b]"
            />
            {productQuery && (
              <button
                type="button"
                onClick={() => setProductQuery("")}
                aria-label="Clear product filter"
                className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-[#6b7280] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
              >
                <CloseIcon size={13} />
              </button>
            )}
          </div>

          <span className="font-mono text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
            {filteredProducts.length.toLocaleString()} products
          </span>
        </div>

        {/* Area Filter Strip */}
        {areaFilters.length > 0 && (
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setSelectedArea("")}
              className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                !selectedArea
                  ? "border-[#15803d]/40 bg-[#eef7f1] text-[#15803d] dark:border-emerald-700 dark:bg-[#18281f] dark:text-emerald-400"
                  : "border-[#e5e7eb] bg-[#f4f5f6] text-[#6b7280] hover:text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
              }`}
            >
              All areas
            </button>
            {areaFilters.map((area) => {
              const active = selectedArea === area.slug;
              return (
                <button
                  key={area.slug}
                  type="button"
                  onClick={() => setSelectedArea(active ? "" : area.slug)}
                  className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-[#15803d]/40 bg-[#eef7f1] text-[#15803d] dark:border-emerald-700 dark:bg-[#18281f] dark:text-emerald-400"
                      : "border-[#e5e7eb] bg-[#f4f5f6] text-[#6b7280] hover:text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
                  }`}
                >
                  {area.label}{" "}
                  <span className="font-mono text-[11px] opacity-75 tabular-nums">
                    {area.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {error && !loading && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading && !error && (
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]"
            />
          ))}
        </div>
      )}

      {!loading && !error && groupedByArea.length === 0 && (
        <div className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] px-6 py-12 text-center text-xs text-[#6b7280] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#9ca3af]">
          No products matched your filter
        </div>
      )}

      {!loading && !error && groupedByArea.length > 0 && (
        <div className="space-y-5">
          {groupedByArea.map((group) => (
            <section
              key={group.slug}
              className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]"
            >
              <div className="flex items-center justify-between border-b border-[#e5e7eb] px-4 py-3 dark:border-[#26292e]">
                <h2 className="flex items-center gap-2 text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#15803d] dark:bg-emerald-400"
                  />
                  <span>{group.label}</span>
                </h2>
                <span className="font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                  {group.products.length} products
                </span>
              </div>

              <div className="divide-y divide-[#e5e7eb] dark:divide-[#26292e]">
                {group.products.map((prod) => (
                  <div
                    key={prod.name}
                    className="flex flex-col justify-between gap-3 px-4 py-3 transition-colors hover:bg-[#f9fafb] sm:flex-row sm:items-center dark:hover:bg-[#1f2226]/50"
                  >
                    <div className="flex min-w-0 items-baseline gap-2.5">
                      <Link
                        href={getAlternativePath(prod.name)}
                        className="truncate text-sm font-semibold text-[#111827] transition-colors hover:text-[#15803d] dark:text-[#f3f4f6] dark:hover:text-emerald-400"
                      >
                        {prod.name}
                      </Link>
                      <span className="shrink-0 font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                        {prod.count} {prod.count === 1 ? "repo" : "repos"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {prod.repos.slice(0, 3).map((r) => {
                        const { owner, name } = splitRepoName(r.repo);
                        return (
                          <Link
                            key={r.repo}
                            href={getRepoPath(r.repo)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-2 py-1 text-xs font-medium text-[#111827] transition-colors hover:border-[#15803d]/40 hover:bg-[#eef7f1] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:border-emerald-700 dark:hover:bg-[#18281f]"
                          >
                            <OwnerAvatar
                              owner={owner}
                              ownerId={r.ownerId}
                              size={18}
                              className="h-4.5 w-4.5 rounded-sm"
                            />
                            <span className="max-w-[140px] truncate">{name}</span>
                          </Link>
                        );
                      })}
                      {prod.count > 3 && (
                        <Link
                          href={getAlternativePath(prod.name)}
                          className="rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-2 py-1 font-mono text-[11px] text-[#6b7280] transition-colors hover:text-[#111827] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
                        >
                          +{prod.count - 3}
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
