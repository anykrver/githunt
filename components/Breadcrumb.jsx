import Link from "next/link";
import { Fragment } from "react";

function HomeIcon({ size = 15 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-label="Home"
      className="shrink-0"
    >
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  );
}

/**
 * Compact breadcrumb trail: Home icon / parent / current page.
 */
export default function Breadcrumb({ items = [], className = "" }) {
  const normalizedItems = items.length > 0 ? items : [{ label: "Home", href: "/" }];

  return (
    <nav
      aria-label="Breadcrumbs"
      className={`flex min-w-0 flex-row flex-wrap items-center gap-x-2 gap-y-1 text-sm ${className}`.trim()}
    >
      {normalizedItems.map((item, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === normalizedItems.length - 1;
        const isHome = isFirst && (item.href === "/" || item.label?.toLowerCase() === "home");

        return (
          <Fragment key={`${item.label}-${idx}`}>
            {idx > 0 && (
              <span
                aria-hidden="true"
                className="pointer-events-none select-none text-sm text-[#CCCCCC] dark:text-[#3f3f3b]"
              >
                /
              </span>
            )}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="group -m-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-sm p-0.5 text-[#7C7C7C] transition-colors hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
              >
                {isHome ? <HomeIcon /> : item.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? "page" : undefined}
                className={`-m-0.5 inline-flex items-center gap-1.5 p-0.5 ${
                  isLast
                    ? "line-clamp-1 font-medium text-[#141414] dark:text-[#f5f5f4]"
                    : "shrink-0 text-[#7C7C7C] dark:text-[#a3a39e]"
                }`}
              >
                {isHome ? <HomeIcon /> : item.label}
              </span>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
