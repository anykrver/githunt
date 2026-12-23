import { ArrowDownIcon, ArrowUpIcon } from "@/components/Icons";

export default function RankDeltaBadge({ delta = 0, className = "" }) {
  const numericDelta = Number(delta) || 0;

  if (numericDelta > 0) {
    return (
      <span
        aria-label={`Moved up ${numericDelta} ${numericDelta === 1 ? "rank" : "ranks"}`}
        title={`Up ${numericDelta}`}
        className={`inline-flex items-center gap-0.5 rounded bg-[#eef7f1] px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-[#15803d] tabular-nums dark:bg-[#18281f] dark:text-emerald-400 ${className}`}
      >
        <ArrowUpIcon size={10} />
        <span>{numericDelta}</span>
      </span>
    );
  }

  if (numericDelta < 0) {
    const magnitude = Math.abs(numericDelta);
    return (
      <span
        aria-label={`Moved down ${magnitude} ${magnitude === 1 ? "rank" : "ranks"}`}
        title={`Down ${magnitude}`}
        className={`inline-flex items-center gap-0.5 rounded bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-rose-700 tabular-nums dark:bg-rose-950/50 dark:text-rose-400 ${className}`}
      >
        <ArrowDownIcon size={10} />
        <span>{magnitude}</span>
      </span>
    );
  }

  return (
    <span
      aria-label="Rank unchanged"
      title="No rank change"
      className={`inline-flex items-center justify-center px-1 font-mono text-[10px] leading-none text-[#9ca3af] tabular-nums dark:text-[#6b7280] ${className}`}
    >
      —
    </span>
  );
}
