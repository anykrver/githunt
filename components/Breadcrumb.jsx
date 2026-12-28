import Link from "next/link";
import { Fragment } from "react";
import Button, { buttonClass } from "@/components/Button";

/**
 * Reusable back action + breadcrumb trail used on detail views.
 */
export default function Breadcrumb({
  backLabel,
  backHref,
  onBack,
  items = [],
  className = "",
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex min-w-0 flex-wrap items-center gap-3 ${className}`.trim()}
    >
      {backHref ? (
        <Link
          href={backHref}
          className={buttonClass({ variant: "secondary", className: "shrink-0" })}
        >
          <span aria-hidden="true">←</span>
          <span>{backLabel}</span>
        </Link>
      ) : (
        <Button variant="secondary" onClick={onBack} className="shrink-0">
          <span aria-hidden="true">←</span>
          <span>{backLabel}</span>
        </Button>
      )}

      <ol className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#4b5563] dark:text-[#9ca3af]">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <Fragment key={`${item.label}-${idx}`}>
              {idx > 0 && <li aria-hidden="true">/</li>}
              <li
                aria-current={isLast ? "page" : undefined}
                className={
                  isLast
                    ? "truncate font-medium text-[#111827] dark:text-[#f3f4f6]"
                    : undefined
                }
              >
                {item.href && !isLast ? (
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-[#111827] dark:hover:text-[#f3f4f6]"
                  >
                    {item.label}
                  </Link>
                ) : (
                  item.label
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
