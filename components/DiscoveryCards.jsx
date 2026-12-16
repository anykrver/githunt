"use client";

import { useMemo } from "react";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  calculateHeat,
  evaluateSignals,
  formatCompactNumber,
  formatNumber,
  splitRepoName,
} from "@/lib/repos";

export default function DiscoveryCards() {
  const {
    repos,
    referenceNowMs,
    openRepo,
    alternativeFilter,
    setAlternativeFilter,
    setSortBy,
  } = useRepos();

  const hiddenGem = useMemo(() => {
    const candidates = repos
      .filter((r) => r.stars < 1000 && r.starsThisWeek > 0)
      .sort(
        (a, b) =>
          calculateHeat(b.starsThisWeek, b.stars) -
          calculateHeat(a.starsThisWeek, a.stars)
      );
    return candidates[0] || null;
  }, [repos]);

  const topAlternatives = useMemo(() => {
    const counts = new Map();
    for (const r of repos) {
      for (const product of r.alternativeTo || []) {
        counts.set(product, (counts.get(product) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 10);
  }, [repos]);

  const curatedStack = useMemo(() => {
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
      )
      .slice(0, 4);
  }, [repos, referenceNowMs]);

  if (repos.length === 0) return null;

  const gemOwner = hiddenGem ? splitRepoName(hiddenGem.repo).owner : "";

  return (
    <div className="space-y-4">
      {/* Card 1: Hidden Gem */}
      {hiddenGem && (
        <section className="rounded-md border border-[#1f1f23] bg-[#111114] p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#fafafa]">
              💎 Hidden Gem
            </h3>
            <button
              type="button"
              onClick={() => setSortBy("hidden_gems")}
              className="font-mono text-[11px] text-[#71717a] hover:text-[#10b981]"
            >
              See all →
            </button>
          </div>
          <p className="mt-1 text-[11px] text-[#71717a]">
            Top fast-growing repo under 1,000 stars
          </p>

          <button
            type="button"
            onClick={() => openRepo(hiddenGem)}
            className="mt-3 flex w-full items-start gap-2.5 rounded border border-[#1f1f23] bg-[#09090b] p-2.5 text-left transition-colors hover:border-zinc-700"
          >
            <OwnerAvatar
              owner={gemOwner}
              ownerId={hiddenGem.ownerId}
              size={32}
            />
            <div className="min-w-0 flex-1">
              <div className="truncate font-mono text-xs font-semibold text-[#fafafa]">
                {hiddenGem.repo}
              </div>
              <p className="mt-0.5 line-clamp-2 text-[11px] text-[#a1a1aa]">
                {hiddenGem.line || hiddenGem.description}
              </p>
              <div className="mt-1.5 flex items-center gap-2 font-mono text-[10px] text-[#71717a] tabular-nums">
                <span>⭐ {formatCompactNumber(hiddenGem.stars)}</span>
                <span>·</span>
                <span className="text-zinc-300">
                  +{formatNumber(hiddenGem.starsThisWeek)}/wk
                </span>
              </div>
            </div>
          </button>
        </section>
      )}

      {/* Card 2: Open-Source Alternatives */}
      {topAlternatives.length > 0 && (
        <section className="rounded-md border border-[#1f1f23] bg-[#111114] p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#fafafa]">
              🔄 Open-Source Alternatives
            </h3>
            {alternativeFilter && (
              <button
                type="button"
                onClick={() => setAlternativeFilter(null)}
                className="font-mono text-[11px] text-[#10b981] hover:underline"
              >
                Reset
              </button>
            )}
          </div>
          <p className="mt-1 text-[11px] text-[#71717a]">
            Click a product to filter open-source replacements
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {topAlternatives.map((item) => {
              const active =
                alternativeFilter?.toLowerCase() === item.name.toLowerCase();
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() =>
                    setAlternativeFilter(active ? null : item.name)
                  }
                  className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] transition-colors ${
                    active
                      ? "border-[#10b981]/60 bg-[#10b981]/10 text-[#10b981]"
                      : "border-[#1f1f23] bg-[#09090b] text-[#a1a1aa] hover:border-zinc-700 hover:text-zinc-100"
                  }`}
                >
                  <span>{item.name}</span>
                  <span className="font-mono text-[10px] text-[#71717a]">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Card 3: Curated Stack / Collection */}
      {curatedStack.length > 0 && (
        <section className="rounded-md border border-[#1f1f23] bg-[#111114] p-4">
          <h3 className="text-xs font-semibold text-[#fafafa]">
            📦 Curated Stack
          </h3>
          <p className="mt-1 text-[11px] text-[#71717a]">
            Established picks passing all repository health signals
          </p>

          <ul className="mt-3 divide-y divide-[#1f1f23] border-t border-[#1f1f23]">
            {curatedStack.map((item) => {
              const { owner } = splitRepoName(item.repo);
              return (
                <li key={item.repo}>
                  <button
                    type="button"
                    onClick={() => openRepo(item)}
                    className="flex w-full items-center justify-between gap-2 py-2 text-left transition-colors hover:text-[#10b981]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <OwnerAvatar
                        owner={owner}
                        ownerId={item.ownerId}
                        size={32}
                        className="h-6 w-6"
                      />
                      <span className="truncate font-mono text-xs text-zinc-200">
                        {item.repo}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-[#71717a] tabular-nums">
                      ⭐ {formatCompactNumber(item.stars)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
