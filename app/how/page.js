import Link from "next/link";
import { buttonClass } from "@/components/Button";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "How Githunt works",
  description:
    "How Githunt ranks open-source repositories, computes heat scores, and verifies vital signs.",
  path: "/how",
  ogTitle: "How Githunt works — Githunt",
  imageAlt: "How Githunt ranks open-source repositories",
});

export default function HowItWorksPage() {
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[880px] flex-1 px-4 py-8 focus:outline-none">
      <div className="mb-5 flex items-center">
        <Link
          href="/"
          className={buttonClass({ variant: "secondary", className: "shrink-0" })}
        >
          <span aria-hidden="true">←</span>
          <span>Back to the list</span>
        </Link>
      </div>

      <div className="mb-6 border-b border-[#e5e7eb] pb-4 dark:border-[#26292e]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
            How Githunt works
          </h1>
          <p className="mt-1 text-sm text-[#6b7280] dark:text-[#9ca3af]">
            Ranking methodology, signal checks, vital signs, and setup effort.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#f3f4f6]">
            1. Data sources & refresh cadence
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#6b7280] dark:text-[#9ca3af]">
            Githunt syncs open-source repository picks from the{" "}
            <a
              href="https://github.com/boffti/starwire"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#15803d] underline dark:text-emerald-400"
            >
              starwire
              <span className="sr-only"> (opens in a new tab)</span>
            </a>{" "}
            catalog into <code className="font-mono">/data/repos.json</code>{" "}
            every 6 hours via automated GitHub Actions. Each entry keeps
            taxonomy facets (area, subarea, forms, platforms, integrations,
            alternatives) alongside live GitHub metrics.
          </p>
        </section>

        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#f3f4f6]">
            2. The Heat formula
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#6b7280] dark:text-[#9ca3af]">
            Raw weekly stars favor huge legacy repositories. To surface
            fast-growing projects of every size, <strong>Trending</strong> ranks
            repositories by heat:
          </p>
          <pre
            tabIndex={0}
            aria-label="Heat formula, scrollable"
            className="mt-3 overflow-x-auto rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] p-3.5 font-mono text-xs text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:focus-visible:outline-emerald-400"
          >
            heat = starsThisWeek / sqrt(stars + 100)
          </pre>
        </section>

        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#f3f4f6]">
            3. Five &ldquo;Worth a look&rdquo; signal checks
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#6b7280] dark:text-[#9ca3af]">
            The default <strong>Worth a look</strong> sort starts from daily
            star pace (<code className="font-mono">(starsThisWeek / 7) / √(stars + 100)</code>)
            and applies five health checks. Each failed applicable check scales
            the score down proportionally to a <code className="font-mono">0.25</code>{" "}
            floor:
          </p>
          <ul className="mt-3 space-y-2 text-sm text-[#111827] dark:text-[#f3f4f6]">
            <li>
              <strong>Picked:</strong> Picked by more than one curated source (
              <code className="font-mono">picks &gt; 1</code>).
            </li>
            <li>
              <strong>Age:</strong> Repository is older than 90 days since{" "}
              <code className="font-mono">createdAt</code>.
            </li>
            <li>
              <strong>Last push:</strong> Updated within the last 30 days (
              <code className="font-mono">pushedAt</code>).
            </li>
            <li>
              <strong>Forks:</strong> For repos with ≥ 200 stars, fork ratio is
              at least 3% (<code className="font-mono">forks / stars &gt;= 0.03</code>).
            </li>
            <li>
              <strong>Biggest day:</strong> Weekly gain isn&apos;t concentrated in
              a single viral spike (&lt; 60% on one day).
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#f3f4f6]">
            4. Vital signs & setup effort
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#6b7280] dark:text-[#9ca3af]">
            Full repository pages (<code className="font-mono">/repo/owner/repo</code>)
            display <strong>Vital signs</strong> (Subarea Momentum rank, 12-week
            activity sparkline, release timeline, and issue ratio) plus a
            subarea peer comparison table. Setup effort is labeled{" "}
            <strong>Quick</strong> (CLI, library, extension),{" "}
            <strong>Moderate</strong> (desktop, web, mobile app), or{" "}
            <strong>Hands-on</strong> (self-hosted infrastructure or local
            models).
          </p>
        </section>
      </div>
    </main>
  );
}
