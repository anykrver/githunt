"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { buttonClass } from "@/components/Button";
import {
  ArrowRightIcon,
  HackerNewsIcon,
  LayersIcon,
  MessageIcon,
  RedditIcon,
  SwapIcon,
} from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { useRepos } from "@/components/RepoProvider";
import {
  RAW_COLLECTIONS,
  resolveFeaturedCollections,
} from "@/lib/collections";
import {
  formatMentionPoints,
  getMentionSourceLabel,
  selectBeingDiscussed,
} from "@/lib/mentions";
import { prefersReducedMotion } from "@/lib/prefersReducedMotion";
import {
  calculateHeat,
  evaluateSignals,
  getAlternativePath,
  getRepoPath,
  splitRepoName,
} from "@/lib/repos";

const FEATURED_COMMERCIAL = [
  "Postman",
  "Linear",
  "Mailchimp",
  "Miro",
  "Loom",
  "Salesforce",
  "Trello",
  "Shopify",
];

const FLIP_INTERVAL_MS = 2000;
const FLIP_SWAP_DELAY_MS = 220;
const VISIBLE_ALT_SLOTS = 8;

function pickInitialAlternatives(catalog = []) {
  const chosen = [];
  const used = new Set();

  for (const target of FEATURED_COMMERCIAL) {
    const match = catalog.find(
      (p) => p.name.toLowerCase() === target.toLowerCase()
    );
    if (match) {
      chosen.push(match);
      used.add(match.name.toLowerCase());
    }
  }

  for (const item of catalog) {
    if (chosen.length >= VISIBLE_ALT_SLOTS) break;
    if (!used.has(item.name.toLowerCase())) {
      chosen.push(item);
      used.add(item.name.toLowerCase());
    }
  }

  return chosen.slice(0, VISIBLE_ALT_SLOTS);
}

export function AlternativesDiscoveryCard() {
  const { alternativesCatalog, filters } = useRepos();
  const [slotNames, setSlotNames] = useState([]);
  const [flippingSlots, setFlippingSlots] = useState(() => new Set());
  const [paused, setPaused] = useState(false);
  const swapTimerRef = useRef(null);

  const { initialList, pool, byLower, totalProducts } = useMemo(() => {
    const map = new Map();
    for (const item of alternativesCatalog) {
      map.set(item.name.toLowerCase(), item);
    }
    const eligible = alternativesCatalog.filter(
      (item) => item.repos?.length > 0 && item.count >= 2
    );
    const poolList = eligible.length > VISIBLE_ALT_SLOTS ? eligible : alternativesCatalog;

    return {
      initialList: pickInitialAlternatives(alternativesCatalog),
      pool: poolList,
      byLower: map,
      totalProducts: alternativesCatalog.length,
    };
  }, [alternativesCatalog]);

  const productList = useMemo(() => {
    if (slotNames.length === 0) return initialList;
    const resolved = slotNames
      .map((name) => byLower.get(name.toLowerCase()))
      .filter(Boolean);
    return resolved.length > 0 ? resolved : initialList;
  }, [slotNames, byLower, initialList]);

  useEffect(() => {
    if (paused || pool.length <= VISIBLE_ALT_SLOTS || initialList.length === 0) {
      return undefined;
    }
    if (prefersReducedMotion()) return undefined;

    const intervalId = window.setInterval(() => {
      const slotCount = initialList.length;
      const flipCount = Math.random() < 0.5 ? 1 : 2;
      const indices = new Set();
      while (indices.size < flipCount && indices.size < slotCount) {
        indices.add(Math.floor(Math.random() * slotCount));
      }

      setFlippingSlots(new Set(indices));

      if (swapTimerRef.current) {
        window.clearTimeout(swapTimerRef.current);
      }

      swapTimerRef.current = window.setTimeout(() => {
        setSlotNames((prev) => {
          const current =
            prev.length === slotCount
              ? [...prev]
              : initialList.map((item) => item.name);
          const visibleSet = new Set(current.map((n) => n.toLowerCase()));
          const candidates = pool.filter(
            (item) => !visibleSet.has(item.name.toLowerCase())
          );

          if (candidates.length === 0) return current;

          for (const idx of indices) {
            if (candidates.length === 0) break;
            const pickPos = Math.floor(Math.random() * candidates.length);
            const [replacement] = candidates.splice(pickPos, 1);
            if (replacement) {
              current[idx] = replacement.name;
            }
          }
          return current;
        });
        setFlippingSlots(new Set());
      }, FLIP_SWAP_DELAY_MS);
    }, FLIP_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
      if (swapTimerRef.current) {
        window.clearTimeout(swapTimerRef.current);
        swapTimerRef.current = null;
      }
      setFlippingSlots(new Set());
    };
  }, [paused, pool, initialList]);

  if (productList.length === 0) return null;

  return (
    <section
      aria-label="Open source alternatives"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setPaused(false);
        }
      }}
      className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]"
    >
      <div className="min-w-0">
        <div className="type-eyebrow mb-2.5 inline-flex items-center gap-2">
          <SwapIcon
            size={14}
            className="h-3.5 w-3.5 text-[#4b5563] dark:text-[#9ca3af]"
          />
          <span>Alternatives</span>
        </div>
        <h3 className="type-card-title">
          Open source instead of…
        </h3>
        <p className="type-card-body mt-1.5 text-[13px]">
          Pick a product you pay for and see what could replace it, ranked by
          how much of it each one covers.
        </p>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        {productList.map((prod, idx) => {
          const active =
            filters.alternativeTo?.toLowerCase() === prod.name.toLowerCase();
          const isFlipping = flippingSlots.has(idx);

          return (
            <Link
              key={idx}
              href={getAlternativePath(prod.name)}
              className={`inline-flex items-center gap-2 rounded-full border py-1.5 pl-3 pr-2.5 text-[12.5px] font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:focus-visible:outline-emerald-400 ${
                isFlipping
                  ? "-translate-y-1 scale-95 opacity-0"
                  : "translate-y-0 scale-100 opacity-100"
              } ${
                active
                  ? "border-[#15803d] bg-[#eef7f1] text-[#111827] dark:border-emerald-600 dark:bg-[#18281f] dark:text-[#f3f4f6]"
                  : "border-[#e5e7eb] bg-[#f9fafb] text-[#111827] hover:border-[#d1d5db] hover:bg-[#f3f4f6] dark:border-[#26292e] dark:bg-[#121416] dark:text-[#f3f4f6] dark:hover:border-[#374151] dark:hover:bg-[#1f2226]"
              }`}
            >
              <span>{prod.name}</span>
              {prod.repos.length > 0 && (
                <span className="flex shrink-0 -space-x-1.5">
                  {prod.repos.slice(0, 3).map((r) => {
                    const { owner, name } = splitRepoName(r.repo);
                    return (
                      <OwnerAvatar
                        key={r.repo}
                        owner={owner}
                        ownerId={r.ownerId}
                        size={20}
                        decorative
                        className="rounded-full ring-2 ring-[#f9fafb] dark:ring-[#121416]"
                        title={name}
                      />
                    );
                  })}
                </span>
              )}
              <b className="font-mono text-[11px] font-semibold text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                {prod.count}
              </b>
            </Link>
          );
        })}

        <Link
          href="/alternatives"
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-[#15803d] transition-colors hover:bg-[#eef7f1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:text-emerald-400 dark:hover:bg-[#18281f] dark:focus-visible:outline-emerald-400"
        >
          <span>All {totalProducts} products</span>
          <ArrowRightIcon size={12} />
        </Link>
      </div>
    </section>
  );
}

const VISIBLE_DISCUSSED_SLOTS = 4;

export function BeingDiscussedCard() {
  const { repos, mentions, settings } = useRepos();
  const [slotKeys, setSlotKeys] = useState([]);
  const [flippingSlots, setFlippingSlots] = useState(() => new Set());
  const [paused, setPaused] = useState(false);
  const swapTimerRef = useRef(null);

  const { initialList, pool, byKey } = useMemo(() => {
    const items = selectBeingDiscussed(repos, mentions, {
      limit: 24,
      hideAi: settings.hideAi,
      maxAgeDays: 30,
    });
    const map = new Map();
    for (const item of items) {
      map.set(item.repo.repo, item);
    }
    return {
      initialList: items.slice(0, VISIBLE_DISCUSSED_SLOTS),
      pool: items,
      byKey: map,
    };
  }, [repos, mentions, settings.hideAi]);

  const discussed = useMemo(() => {
    if (slotKeys.length === 0) return initialList;
    const resolved = slotKeys.map((key) => byKey.get(key)).filter(Boolean);
    return resolved.length > 0 ? resolved : initialList;
  }, [slotKeys, byKey, initialList]);

  useEffect(() => {
    if (
      paused ||
      pool.length <= VISIBLE_DISCUSSED_SLOTS ||
      initialList.length === 0
    ) {
      return undefined;
    }
    if (prefersReducedMotion()) return undefined;

    const intervalId = window.setInterval(() => {
      const slotCount = initialList.length;
      const flipCount = Math.random() < 0.5 ? 1 : 2;
      const indices = new Set();
      while (indices.size < flipCount && indices.size < slotCount) {
        indices.add(Math.floor(Math.random() * slotCount));
      }

      setFlippingSlots(new Set(indices));

      if (swapTimerRef.current) {
        window.clearTimeout(swapTimerRef.current);
      }

      swapTimerRef.current = window.setTimeout(() => {
        setSlotKeys((prev) => {
          const current =
            prev.length === slotCount
              ? [...prev]
              : initialList.map((item) => item.repo.repo);
          const visibleSet = new Set(current);
          const candidates = pool.filter(
            (item) => !visibleSet.has(item.repo.repo)
          );

          if (candidates.length === 0) return current;

          for (const idx of indices) {
            if (candidates.length === 0) break;
            const pickPos = Math.floor(Math.random() * candidates.length);
            const [replacement] = candidates.splice(pickPos, 1);
            if (replacement) {
              current[idx] = replacement.repo.repo;
            }
          }
          return current;
        });
        setFlippingSlots(new Set());
      }, FLIP_SWAP_DELAY_MS);
    }, FLIP_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
      if (swapTimerRef.current) {
        window.clearTimeout(swapTimerRef.current);
        swapTimerRef.current = null;
      }
      setFlippingSlots(new Set());
    };
  }, [paused, pool, initialList]);

  if (discussed.length === 0) return null;

  return (
    <section
      aria-label="Being discussed"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setPaused(false);
        }
      }}
      className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]"
    >
      <div className="min-w-0">
        <div className="type-eyebrow mb-2.5 inline-flex items-center gap-2">
          <MessageIcon
            size={14}
            className="h-3.5 w-3.5 text-[#4b5563] dark:text-[#9ca3af]"
          />
          <span>Being discussed</span>
        </div>
        <h3 className="type-card-title">
          What people are talking about
        </h3>
      </div>

      <div className="mt-3.5 space-y-2">
        {discussed.map(({ repo, post }, idx) => {
          const { owner, name } = splitRepoName(repo.repo);
          const isHn = post.site === "hn";
          const sourceLabel = getMentionSourceLabel(post);
          const pointsLabel = formatMentionPoints(post.points);
          const headline = post.title || repo.line || repo.description;
          const isFlipping = flippingSlots.has(idx);

          return (
            <Link
              key={idx}
              href={getRepoPath(repo.repo)}
              className={`group flex items-start gap-2.5 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-2.5 transition-all duration-200 hover:border-[#d1d5db] hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:border-[#26292e] dark:bg-[#121416] dark:hover:border-[#374151] dark:hover:bg-[#1f2226] dark:focus-visible:outline-emerald-400 ${
                isFlipping
                  ? "-translate-y-1 scale-95 opacity-0"
                  : "translate-y-0 scale-100 opacity-100"
              }`}
            >
              <OwnerAvatar
                owner={owner}
                ownerId={repo.ownerId}
                size={28}
                decorative
              />
              <span className="min-w-0 flex-1">
                <b className="type-card-title block truncate text-[13px] transition-colors group-hover:text-[#15803d] dark:group-hover:text-emerald-400">
                  {name}
                </b>
                {headline && (
                  <i className="type-card-body mt-1 line-clamp-2 block text-[12px] not-italic">
                    {headline}
                  </i>
                )}
                <span className="type-meta-sm mt-1.5 inline-flex items-center gap-1.5">
                  {isHn ? (
                    <HackerNewsIcon size={13} />
                  ) : (
                    <RedditIcon size={13} />
                  )}
                  <span className="truncate tabular-nums">
                    {sourceLabel} · {pointsLabel}
                  </span>
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function CollectionDiscoveryCard() {
  const { repos, referenceNowMs, settings } = useRepos();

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

  const featuredCollections = useMemo(
    () => resolveFeaturedCollections(repos),
    [repos]
  );

  if (stack.length === 0) return null;

  const previewItems = stack.slice(0, 6);
  const extraCount = Math.max(0, stack.length - 6);

  return (
    <div className="space-y-4">
      <section
        aria-label="High-signal open-source stack"
        className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]"
      >
        <div className="type-eyebrow mb-2.5 flex items-center gap-2">
          <LayersIcon size={14} className="h-3.5 w-3.5 text-[#4b5563] dark:text-[#9ca3af]" />
          <span>Collection</span>
        </div>
        <h3 className="type-card-title">
          High-signal open-source stack
        </h3>
        <p className="type-card-body mt-1.5 text-[13px]">
          Established tools passing every health check
        </p>

        <div className="mt-3 flex items-center gap-1.5">
          {previewItems.map((r) => (
            <Link
              key={r.repo}
              href={getRepoPath(r.repo)}
              title={r.repo}
              className="rounded-lg transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:focus-visible:outline-emerald-400"
            >
              <OwnerAvatar
                owner={splitRepoName(r.repo).owner}
                ownerId={r.ownerId}
                size={32}
                decorative
              />
              <span className="sr-only">View {r.repo}</span>
            </Link>
          ))}
          {extraCount > 0 && (
            <span className="flex h-8 items-center justify-center rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-2 font-mono text-[11px] font-medium text-[#4b5563] tabular-nums dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
              +{extraCount}
            </span>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#e5e7eb] pt-2.5 text-xs dark:border-[#26292e]">
          <Link
            href="/collections"
            className={buttonClass({ variant: "ghost", active: true })}
          >
            See the stack →
          </Link>
          <Link
            href="/collections"
            className={buttonClass({ variant: "ghost" })}
          >
            All collections
          </Link>
        </div>
      </section>

      {settings.showGithubListCard && (
        <section
        aria-label="High-signal open-source stack"
        className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]"
      >
          <div className="text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
            Source catalog on GitHub
          </div>
          <p className="mt-1 text-xs text-[#6b7280] dark:text-[#9ca3af]">
            Powered by the open starwire dataset, refreshed every two days
          </p>
          <a
            href="https://github.com/boffti/starwire"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2.5 inline-flex min-h-6 items-center gap-1 text-xs font-medium text-[#15803d] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:text-emerald-400 dark:focus-visible:outline-emerald-400"
          >
            boffti/starwire <span aria-hidden="true">↗</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </section>
      )}

      {featuredCollections.length > 0 && (
        <section
          aria-label="Curated collections by role"
          className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4 dark:border-[#26292e] dark:bg-[#17191b]"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="type-eyebrow mb-2.5 flex items-center gap-2">
                <LayersIcon size={14} className="h-3.5 w-3.5 text-[#4b5563] dark:text-[#9ca3af]" />
                <span>Collections</span>
              </div>
              <h3 className="type-card-title">
                Stacks by role
              </h3>
            </div>
            <Link
              href="/collections"
              className="inline-flex min-h-6 items-center text-xs font-medium text-[#15803d] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:text-emerald-400 dark:focus-visible:outline-emerald-400"
            >
              All {RAW_COLLECTIONS.length}
            </Link>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {featuredCollections.map((col) => (
              <Link
                key={col.id}
                href={`/collections?col=${encodeURIComponent(col.id)}`}
                data-tint="color"
                className="surface-card surface-tint tint-capsule inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#111827] dark:text-[#f3f4f6]"
              >
                <span>{col.title}</span>
                <span className="font-mono text-[10px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                  {col.picks.length}
                </span>
              </Link>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#e5e7eb] pt-2.5 text-xs dark:border-[#26292e]">
            <Link
              href="/#collections"
              className={buttonClass({ variant: "ghost", active: true })}
            >
              View stack cards ↓
            </Link>
            <Link
              href="/collections"
              className={buttonClass({ variant: "ghost" })}
            >
              All {RAW_COLLECTIONS.length} →
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
