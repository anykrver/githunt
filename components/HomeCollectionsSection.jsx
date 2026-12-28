import Link from "next/link";
import { buttonClass } from "@/components/Button";
import { LayersIcon, SwapIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { RAW_COLLECTIONS } from "@/lib/collections";
import { splitRepoName } from "@/lib/repos";

const COLLECTION_CARD_TINTS = [
  "#10b981",
  "#a086df",
  null,
  "#729ad4",
  "#efb055",
  "#47a8b9",
];

/**
 * Full-width homepage curated collections band styled identically to the
 * "Similar open-source tools" grid on repository detail pages.
 */
export default function HomeCollectionsSection({ collections = [] }) {
  if (!Array.isArray(collections) || collections.length === 0) return null;

  return (
    <section
      id="collections"
      aria-labelledby="home-collections-heading"
      className="group/section mx-auto w-full max-w-[1160px] scroll-mt-24 border-t border-[#e5e7eb] px-4 pt-10 pb-12 dark:border-[#26292e]"
    >
      <div className="mb-3 inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#4b5563] dark:text-[#9ca3af]">
        <LayersIcon
          size={14}
          className="h-3.5 w-3.5 text-[#4b5563] dark:text-[#9ca3af]"
        />
        <span>curated stacks</span>
      </div>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <h2
          id="home-collections-heading"
          className="max-w-3xl text-2xl font-semibold leading-tight text-[#111827] sm:text-[25px] dark:text-[#f3f4f6]"
        >
          Collections by role
          <a
            href="#collections"
            className="ml-2 rounded px-0.5 font-mono text-base font-normal text-[#4b5563] opacity-0 transition-opacity duration-200 hover:text-[#15803d] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] group-hover/section:opacity-100 dark:text-[#9ca3af] dark:hover:text-emerald-400 dark:focus-visible:outline-emerald-400"
            aria-label="Link to Collections by role"
          >
            <span aria-hidden="true">#</span>
          </a>
        </h2>

        <Link
          href="/collections"
          className={buttonClass({ variant: "secondary" })}
        >
          <span>All {RAW_COLLECTIONS.length} collections</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>

      <div
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        data-zone="home-collections"
      >
        {collections.map((col, idx) => {
          const tint = COLLECTION_CARD_TINTS[idx % COLLECTION_CARD_TINTS.length];
          const leadPreview = col.previewRepos?.[0] || null;
          const leadOwner = leadPreview
            ? splitRepoName(leadPreview.repo).owner
            : "";

          return (
            <article
              key={col.id}
              data-tint={tint ? "color" : undefined}
              className="surface-card surface-tint tint-card relative flex gap-3.5 p-5 max-sm:p-4"
              data-rank={idx + 1}
              style={tint ? { "--tint": tint } : undefined}
            >
              {leadOwner ? (
                <OwnerAvatar
                  owner={leadOwner}
                  ownerId={leadPreview.ownerId}
                  size={40}
                  decorative
                  className="flex-none self-start object-contain"
                  style={{ width: 40, height: 40, borderRadius: 9 }}
                />
              ) : (
                <div className="flex h-10 w-10 flex-none items-center justify-center rounded-[9px] border border-[#e5e7eb] bg-[#f9fafb] text-[#15803d] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-emerald-400">
                  <LayersIcon size={18} />
                </div>
              )}

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex min-w-0 items-start gap-2">
                  <h3 className="min-w-0 flex-1 truncate pt-0.5 text-[16px] font-semibold leading-tight tracking-[-0.015em] text-[#111827] dark:text-[#f3f4f6]">
                    <Link
                      href={`/collections?col=${encodeURIComponent(col.id)}`}
                      className="surface-hit rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:focus-visible:outline-emerald-400"
                    >
                      {col.title}
                    </Link>
                  </h3>
                </div>

                {col.replacedPreview && (
                  <p className="mt-1.5 flex min-w-0 items-center gap-[7px] whitespace-nowrap text-[13px]">
                    <span className="flex-none text-[#4b5563] dark:text-[#9ca3af]">
                      Replaces
                    </span>
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#374151] dark:text-[#d1d5db]">
                      <span className="truncate">{col.replacedPreview}</span>
                    </span>
                  </p>
                )}

                <p className="mt-2 line-clamp-2 text-[14px] leading-normal text-[#4b5563] dark:text-[#9ca3af]">
                  {col.intro}
                </p>

                <ul
                  aria-label="Collection facts"
                  className="card-facts mt-auto min-w-0 pt-3.5 font-mono text-[12px] leading-none text-[#6b7280] dark:text-[#9ca3af]"
                >
                  <li
                    className="flex min-w-0 items-center gap-2"
                    data-fact="tools"
                  >
                    {col.previewRepos?.length > 0 && (
                      <span className="flex shrink-0 -space-x-1.5">
                        {col.previewRepos.slice(0, 3).map((item) => (
                          <OwnerAvatar
                            key={item.repo}
                            owner={splitRepoName(item.repo).owner}
                            ownerId={item.ownerId}
                            size={18}
                            decorative
                            className="rounded-full ring-1 ring-white dark:ring-[#17191b]"
                          />
                        ))}
                      </span>
                    )}
                    <span className="whitespace-nowrap tabular-nums">
                      {col.toolsCount} tools
                    </span>
                  </li>
                  {col.replacedTotal > 0 && (
                    <li
                      className="flex min-w-0 items-center gap-1.5"
                      data-fact="replaces"
                    >
                      <SwapIcon
                        size={13}
                        className="size-3.5 flex-none text-[#6b7280] dark:text-[#9ca3af]"
                      />
                      <span className="whitespace-nowrap tabular-nums">
                        {col.replacedTotal} SaaS replaced
                      </span>
                    </li>
                  )}
                </ul>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
