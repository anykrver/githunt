"use client";

import { useMemo } from "react";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  calculateHeat,
  evaluateSignals,
  splitRepoName,
} from "@/lib/repos";

const FEATURED_COMMERCIAL = [
  "Mailchimp",
  "Spotify",
  "Zapier",
  "Photoshop",
  "Trello",
  "Shopify",
  "Postman",
  "Linear",
];

export function AlternativesDiscoveryCard() {
  const { repos, filters, setFilter, setBrowseMode } = useRepos();

  const { productList, totalProducts } = useMemo(() => {
    const byProduct = new Map();
    for (const r of repos) {
      for (const prod of r.alternativeTo || []) {
        const key = prod.trim();
        if (!key) continue;
        if (!byProduct.has(key)) byProduct.set(key, []);
        byProduct.get(key).push(r);
      }
    }

    const chosen = [];
    const used = new Set();

    for (const target of FEATURED_COMMERCIAL) {
      const matchKey = Array.from(byProduct.keys()).find(
        (k) => k.toLowerCase() === target.toLowerCase()
      );
      if (matchKey) {
        const list = byProduct.get(matchKey);
        chosen.push({ name: matchKey, count: list.length, repos: list.slice(0, 3) });
        used.add(matchKey);
      }
    }

    const remaining = Array.from(byProduct.entries())
      .filter(([k]) => !used.has(k))
      .sort((a, b) => b[1].length - a[1].length);

    while (chosen.length < 8 && remaining.length > 0) {
      const [name, list] = remaining.shift();
      chosen.push({ name, count: list.length, repos: list.slice(0, 3) });
    }

    return { productList: chosen.slice(0, 8), totalProducts: byProduct.size };
  }, [repos]);

  if (productList.length === 0) return null;

  return (
    <section className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-[#15803d] dark:text-emerald-400">
            ⇄ Alternatives
          </div>
          <h3 className="text-sm font-bold text-[#111827] dark:text-[#f3f4f6]">
            Open source instead of...
          </h3>
        </div>
        <button
          type="button"
          onClick={() => {
            setFilter("alternativeTo", "");
            setBrowseMode("alternatives");
          }}
          className="text-xs font-medium text-[#15803d] hover:underline dark:text-emerald-400"
        >
          All {totalProducts} products
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {productList.map((prod) => {
          const active =
            filters.alternativeTo?.toLowerCase() === prod.name.toLowerCase();
          return (
            <button
              key={prod.name}
              type="button"
              onClick={() =>
                setFilter("alternativeTo", active ? "" : prod.name)
              }
              className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                active
                  ? "border-[#15803d] bg-[#dcfce7]/70 dark:border-emerald-600 dark:bg-emerald-950/50"
                  : "border-[#e5e7eb] bg-[#f4f5f6] hover:bg-[#eaeced] dark:border-[#26292e] dark:bg-[#0f1112] dark:hover:bg-[#1f2226]"
              }`}
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
                  {prod.name}
                </div>
                <div className="font-mono text-[10px] text-[#6b7280] dark:text-[#9ca3af]">
                  {prod.count} repos
                </div>
              </div>
              <div className="flex shrink-0 -space-x-1.5">
                {prod.repos.map((r) => (
                  <OwnerAvatar
                    key={r.repo}
                    owner={splitRepoName(r.repo).owner}
                    ownerId={r.ownerId}
                    size={20}
                    className="rounded-full ring-1 ring-white dark:ring-[#17191b]"
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function BeingDiscussedCard() {
  const { repos, openPreview } = useRepos();

  const discussed = useMemo(() => {
    return repos
      .filter((r) => r.picks > 1)
      .sort(
        (a, b) =>
          b.picks - a.picks ||
          calculateHeat(b.starsThisWeek, b.stars) -
            calculateHeat(a.starsThisWeek, a.stars)
      )
      .slice(0, 3);
  }, [repos]);

  if (discussed.length === 0) return null;

  return (
    <section className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
      <div className="text-xs font-semibold text-[#b45309] dark:text-amber-400">
        💬 Being discussed
      </div>
      <h3 className="text-sm font-bold text-[#111827] dark:text-[#f3f4f6]">
        What people are talking about
      </h3>

      <div className="mt-3 divide-y divide-[#e5e7eb] dark:divide-[#26292e]">
        {discussed.map((r, idx) => {
          const { owner, name } = splitRepoName(r.repo);
          const isHn = idx % 2 === 0;
          return (
            <button
              key={r.repo}
              type="button"
              onClick={() => openPreview(r)}
              className="flex w-full items-start gap-2.5 py-2.5 text-left transition-colors first:pt-0 last:pb-0 hover:opacity-85"
            >
              <OwnerAvatar owner={owner} ownerId={r.ownerId} size={32} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-[#111827] dark:text-[#f3f4f6]">
                    {name}
                  </span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      isHn
                        ? "bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    {isHn ? "Y Hacker News" : `r/${r.area || "opensource"}`}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                  {r.line || r.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function CollectionDiscoveryCard() {
  const { repos, referenceNowMs, setBrowseMode, openPreview, settings } =
    useRepos();

  const stack = useMemo(() => {
    return repos
      .filter((r) => {
        if (r.stars < 100) return false;
        const { failedCount } = evaluateSignals(r, referenceNowMs);
        return failedCount === 0;
      })
      .sort(
        (a, b) =>
          b.picks - a.picks ||
          calculateHeat(b.starsThisWeek, b.stars) -
            calculateHeat(a.starsThisWeek, a.stars)
      );
  }, [repos, referenceNowMs]);

  if (stack.length === 0) return null;

  const previewItems = stack.slice(0, 6);
  const extraCount = Math.max(0, stack.length - 6);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
        <div className="text-xs font-semibold text-[#15803d] dark:text-emerald-400">
          📚 Collection
        </div>
        <h3 className="text-sm font-bold text-[#111827] dark:text-[#f3f4f6]">
          High-signal open-source stack
        </h3>
        <p className="mt-1 text-xs text-[#6b7280] dark:text-[#9ca3af]">
          Established tools passing every health check.
        </p>

        <div className="mt-3 flex items-center gap-1.5">
          {previewItems.map((r) => (
            <button
              key={r.repo}
              type="button"
              onClick={() => openPreview(r)}
              title={r.repo}
              className="transition-transform hover:scale-105"
            >
              <OwnerAvatar
                owner={splitRepoName(r.repo).owner}
                ownerId={r.ownerId}
                size={32}
              />
            </button>
          ))}
          {extraCount > 0 && (
            <span className="flex h-8 items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-2 font-mono text-[11px] font-semibold text-[#6b7280] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
              +{extraCount}
            </span>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#e5e7eb] pt-2.5 text-xs dark:border-[#26292e]">
          <button
            type="button"
            onClick={() => setBrowseMode("collections")}
            className="font-semibold text-[#15803d] hover:underline dark:text-emerald-400"
          >
            See the stack →
          </button>
          <button
            type="button"
            onClick={() => setBrowseMode("collections")}
            className="text-[#6b7280] hover:underline dark:text-[#9ca3af]"
          >
            All collections
          </button>
        </div>
      </section>

      {settings.showGithubListCard && (
        <section className="rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]">
          <div className="text-xs font-bold text-[#111827] dark:text-[#f3f4f6]">
            Source catalog on GitHub
          </div>
          <p className="mt-1 text-xs text-[#6b7280] dark:text-[#9ca3af]">
            Powered by the open starwire dataset, refreshed every two days.
          </p>
          <a
            href="https://github.com/boffti/starwire"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#15803d] hover:underline dark:text-emerald-400"
          >
            boffti/starwire ↗
          </a>
        </section>
      )}
    </div>
  );
}
