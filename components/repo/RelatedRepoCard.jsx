import Link from "next/link";
import { ScaleIcon, StarIcon } from "@/components/Icons";
import OwnerAvatar from "@/components/OwnerAvatar";
import { formatNumber, getRepoPath, splitRepoName } from "@/lib/repos";

/**
 * Reusable tinted repository summary card used for peer alternatives and
 * similar open-source tools on the repository detail page.
 */
export default function RelatedRepoCard({
  repo,
  metaLabel,
  metaValue,
  tint = null,
  rank,
}) {
  const { owner, name } = splitRepoName(repo.repo);

  return (
    <article
      data-tint={tint ? "color" : undefined}
      className="surface-card surface-tint tint-card relative flex gap-3.5 p-5 max-sm:p-4"
      data-rank={rank}
      style={tint ? { "--tint": tint } : undefined}
    >
      <OwnerAvatar
        owner={owner}
        ownerId={repo.ownerId}
        size={40}
        decorative
        className="flex-none self-start object-contain"
        style={{ width: 40, height: 40, borderRadius: 9 }}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-w-0 items-start gap-2">
          <h3 className="min-w-0 flex-1 truncate pt-0.5 text-[16px] font-semibold leading-tight tracking-[-0.015em] text-[#111827] dark:text-[#f3f4f6]">
            <Link
              href={getRepoPath(repo.repo)}
              className="surface-hit rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:focus-visible:outline-emerald-400"
            >
              {name}
            </Link>
          </h3>
        </div>

        <p className="mt-1.5 flex min-w-0 items-center gap-[7px] whitespace-nowrap text-[13px]">
          <span className="flex-none text-[#4b5563] dark:text-[#9ca3af]">
            {metaLabel}
          </span>
          <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#374151] dark:text-[#d1d5db]">
            <span className="truncate">{metaValue}</span>
          </span>
        </p>

        <p className="mt-2 line-clamp-2 text-[14px] leading-normal text-[#4b5563] dark:text-[#9ca3af]">
          {repo.line || repo.description}
        </p>

        <ul
          aria-label="Project facts"
          className="card-facts mt-auto min-w-0 pt-3.5 font-mono text-[12px] leading-none text-[#6b7280] dark:text-[#9ca3af]"
        >
          <li className="min-w-0" data-fact="stars">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[12px] font-normal tabular-nums text-[#6b7280] dark:text-[#9ca3af]">
              <StarIcon
                size={14}
                className="flex-none translate-y-[0.1px] text-[#6b7280] dark:text-[#9ca3af]"
              />
              <span>
                {formatNumber(repo.stars)}
                <span className="sr-only"> GitHub stars</span>
              </span>
            </span>
          </li>
          <li className="flex min-w-0 items-center gap-1.5" data-fact="license">
            {repo.license && (
              <>
                <ScaleIcon
                  size={14}
                  className="size-3.5 flex-none text-[#6b7280] dark:text-[#9ca3af]"
                />
                <span className="truncate" title={repo.license}>
                  <span aria-hidden="true">{repo.license}</span>
                  <span className="sr-only">License {repo.license}</span>
                </span>
              </>
            )}
          </li>
        </ul>
      </div>
    </article>
  );
}
