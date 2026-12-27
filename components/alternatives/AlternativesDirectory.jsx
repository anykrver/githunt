"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BrandLogo, hasBrandLogo } from "@/components/BrandLogos";
import Button, { buttonClass } from "@/components/Button";
import { CloseIcon, SearchIcon, SwapIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  getAlternativePath,
  getAreaMeta,
  splitRepoName,
} from "@/lib/repos";

const PAGE_SIZE = 40;

function formatPreviewNames(repos, totalCount) {
  const names = repos
    .slice(0, 3)
    .map((r) => splitRepoName(r.repo).name)
    .filter(Boolean);
  if (names.length === 0) return "";
  const remaining = totalCount - names.length;
  if (remaining > 0) {
    return `${names.join(", ")} and ${remaining} more`;
  }
  if (names.length === 1) return `Top pick: ${names[0]}`;
  return names.join(", ");
}

export default function AlternativesDirectory({ initialCatalog = null }) {
  const { alternativesCatalog, loading, error, settings } = useRepos();
  const [productQuery, setProductQuery] = useState("");
  const [selectedArea, setSelectedArea] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const catalog = useMemo(() => {
    if (settings?.hideAi && alternativesCatalog.length > 0) {
      return alternativesCatalog;
    }
    if (Array.isArray(initialCatalog) && initialCatalog.length > 0) {
      return initialCatalog;
    }
    return alternativesCatalog;
  }, [settings?.hideAi, alternativesCatalog, initialCatalog]);

  const isLoading = loading && catalog.length === 0;

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return catalog.filter((prod) => {
      if (selectedArea && prod.primaryArea !== selectedArea) return false;
      if (!q) return true;
      return (
        prod.name.toLowerCase().includes(q) ||
        prod.primaryAreaLabel.toLowerCase().includes(q) ||
        prod.repos.some((r) => r.repo.toLowerCase().includes(q))
      );
    });
  }, [catalog, productQuery, selectedArea]);

  const areaFilters = useMemo(() => {
    const map = new Map();
    for (const prod of catalog) {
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
  }, [catalog]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const remainingCount = filteredProducts.length - visibleProducts.length;
  const hasActiveFilter = Boolean(productQuery.trim() || selectedArea);

  const handleQueryChange = (value) => {
    setProductQuery(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleAreaChange = (slug) => {
    setSelectedArea(slug);
    setVisibleCount(PAGE_SIZE);
  };

  const handleResetFilters = () => {
    setProductQuery("");
    setSelectedArea("");
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-6 pb-20">
      {/* Back navigation */}
      <div className="mb-5 flex items-center">
        <Link
          href="/"
          className={buttonClass({ variant: "secondary", className: "shrink-0" })}
        >
          <span aria-hidden="true">←</span>
          <span>Explore</span>
        </Link>
      </div>

      {/* Header */}
      <header className="mb-6 border-b border-[#e5e7eb] pb-5 dark:border-[#26292e]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs leading-4 text-[#4b5563] dark:text-[#9ca3af]">
            <SwapIcon
              size={14}
              className="text-[#15803d] dark:text-emerald-400"
            />
            <span>Paid to open source</span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold leading-8 tracking-tight text-[#111827] sm:text-3xl sm:leading-9 dark:text-[#f3f4f6]">
            Alternatives
          </h1>
          <p className="mt-2 max-w-[65ch] text-[15px] leading-6 text-[#4b5563] dark:text-[#9ca3af]">
            {isLoading
              ? "Loading commercial tools mapped to open-source GitHub repositories."
              : `${catalog.length.toLocaleString()} paid products mapped to open-source GitHub repositories, ranked by momentum.`}
          </p>
        </div>
      </header>

      {/* Filter bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <SearchIcon
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#4b5563] dark:text-[#9ca3af]"
          />
          <input
            type="search"
            value={productQuery}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Filter products or repos, like Notion or Figma"
            aria-label="Filter commercial products"
            className="h-9 w-full rounded-lg border border-[#e5e7eb] bg-[#ffffff] pr-9 pl-9 text-xs text-[#111827] placeholder:text-[#6b7280] transition-colors focus:border-[#15803d]/60 focus:ring-2 focus:ring-[#15803d]/20 focus:outline-none dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af] dark:focus:border-emerald-600"
          />
          {productQuery && (
            <button
              type="button"
              onClick={() => handleQueryChange("")}
              aria-label="Clear filter"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#4b5563] transition-colors hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
            >
              <CloseIcon size={14} />
            </button>
          )}
        </div>

        <span className="font-mono text-xs tabular-nums text-[#4b5563] dark:text-[#9ca3af]">
          {filteredProducts.length.toLocaleString()} of{" "}
          {catalog.length.toLocaleString()} products
        </span>
      </div>

      {/* Area filter strip */}
      {areaFilters.length > 0 && (
        <div
          aria-label="Filter by area"
          className="mb-6 flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <Button
            variant="secondary"
            active={!selectedArea}
            onClick={() => handleAreaChange("")}
          >
            All areas
          </Button>
          {areaFilters.map((area) => {
            const active = selectedArea === area.slug;
            return (
              <Button
                key={area.slug}
                variant="secondary"
                active={active}
                onClick={() => handleAreaChange(active ? "" : area.slug)}
              >
                {area.label}{" "}
                <span className="font-mono text-[11px] opacity-75 tabular-nums">
                  {area.count}
                </span>
              </Button>
            );
          })}
        </div>
      )}

      {error && isLoading && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {isLoading && !error && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]"
            />
          ))}
        </div>
      )}

      {!isLoading && filteredProducts.length === 0 && (
        <div className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-8 text-center dark:border-[#26292e] dark:bg-[#17191b]">
          <p className="text-sm font-medium text-[#111827] dark:text-[#f3f4f6]">
            {productQuery.trim()
              ? `No products match “${productQuery.trim()}”`
              : "No products matched your filter"}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className={buttonClass({ variant: "secondary", className: "mt-4" })}
            >
              Reset filter
            </button>
          )}
        </div>
      )}

      {/* 2-column alternatives grid */}
      {!isLoading && visibleProducts.length > 0 && (
        <>
          <section
            aria-label="Alternatives"
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            {visibleProducts.map((prod) => {
              const previewRepos = prod.repos.slice(0, 8);
              const showLogo = hasBrandLogo(prod.name);
              const previewText = formatPreviewNames(prod.repos, prod.count);

              return (
                <Link
                  key={prod.name}
                  href={getAlternativePath(prod.name)}
                  className="group flex h-full flex-col justify-between rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 transition-colors hover:border-[#d1d5db] hover:bg-[#f9fafb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 dark:border-[#26292e] dark:bg-[#17191b] dark:hover:border-[#374151] dark:hover:bg-[#1c1f23]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="flex min-w-0 items-center gap-2 text-[15px] font-semibold leading-6 tracking-normal text-[#111827] transition-colors group-hover:text-[#15803d] dark:text-[#f3f4f6] dark:group-hover:text-emerald-400">
                        {showLogo && <BrandLogo name={prod.name} size={18} />}
                        <span className="truncate">{prod.name}</span>
                      </h2>
                      <span className="shrink-0 pt-0.5 text-xs text-[#6b7280] dark:text-[#9ca3af]">
                        {prod.primaryAreaLabel}
                      </span>
                    </div>
                    {previewText && (
                      <p className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-[#4b5563] dark:text-[#9ca3af]">
                        {previewText}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#e5e7eb] pt-3 dark:border-[#26292e]">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      {previewRepos.map((r) => (
                        <OwnerAvatar
                          key={r.repo}
                          owner={splitRepoName(r.repo).owner}
                          ownerId={r.ownerId}
                          size={26}
                          className="rounded-md"
                        />
                      ))}
                    </div>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-[#4b5563] dark:text-[#9ca3af]">
                      {prod.count} {prod.count === 1 ? "tool" : "tools"}
                    </span>
                  </div>
                </Link>
              );
            })}
          </section>

          {remainingCount > 0 && (
            <div className="mt-6 flex flex-col items-center gap-2">
              <p className="font-mono text-xs tabular-nums text-[#4b5563] dark:text-[#9ca3af]">
                Showing {visibleProducts.length.toLocaleString()} of{" "}
                {filteredProducts.length.toLocaleString()} products
              </p>
              <Button
                variant="secondary"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              >
                Show {Math.min(PAGE_SIZE, remainingCount)} more
              </Button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
