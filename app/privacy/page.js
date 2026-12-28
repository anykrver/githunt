import Link from "next/link";
import { buttonClass } from "@/components/Button";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Privacy policy",
  description:
    "How Githunt handles browser storage, public repository data, and external links.",
  path: "/privacy",
  ogTitle: "Privacy policy — Githunt",
  imageAlt: "Githunt Privacy policy",
});

export default function PrivacyPolicyPage() {
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[880px] flex-1 px-4 pt-6 pb-20 focus:outline-none">
      <div className="mb-5 flex items-center">
        <Link
          href="/"
          className={buttonClass({ variant: "secondary", className: "shrink-0" })}
        >
          <span aria-hidden="true">←</span>
          <span>Explore</span>
        </Link>
      </div>

      <header className="mb-6 border-b border-[#e5e7eb] pb-5 dark:border-[#26292e]">
        <div>
          <h1 className="text-2xl font-semibold leading-8 tracking-tight text-[#111827] dark:text-[#f3f4f6]">
            Privacy policy
          </h1>
          <p className="mt-1 text-sm leading-6 text-[#4b5563] dark:text-[#9ca3af]">
            Plain-language summary of what Githunt stores and fetches. Last
            updated December 29, 2026.
          </p>
        </div>
      </header>

      <div className="space-y-4">
        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#f3f4f6]">
            1. No accounts or advertising networks
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#4b5563] dark:text-[#9ca3af]">
            You can browse Githunt without creating an account. Githunt does not
            run third-party advertising networks, though it loads Google Tag
            Manager to manage basic site measurement and analytics tags.
          </p>
        </section>

        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#f3f4f6]">
            2. Local browser storage
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#4b5563] dark:text-[#9ca3af]">
            Your preferences and actions stay directly in your browser using{" "}
            <code className="font-mono text-xs text-[#111827] dark:text-[#e5e7eb]">
              localStorage
            </code>
            :
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-[#4b5563] dark:text-[#9ca3af]">
            <li>
              <code className="font-mono text-xs text-[#111827] dark:text-[#e5e7eb]">
                githunt:theme:v1
              </code>{" "}
              — light, dark, or system theme preference.
            </li>
            <li>
              <code className="font-mono text-xs text-[#111827] dark:text-[#e5e7eb]">
                githunt:settings:v1
              </code>{" "}
              — sidebar layout, default sort, and card visibility settings.
            </li>
            <li>
              <code className="font-mono text-xs text-[#111827] dark:text-[#e5e7eb]">
                githunt:saved:v1
              </code>{" "}
              — repositories you bookmark.
            </li>
            <li>
              <code className="font-mono text-xs text-[#111827] dark:text-[#e5e7eb]">
                githunt:newsletter_email
              </code>{" "}
              — remembers the email you subscribed with after sending it to our
              beehiiv newsletter.
            </li>
            <li>
              <code className="font-mono text-xs text-[#111827] dark:text-[#e5e7eb]">
                githunt:submitted_repos:v1
              </code>{" "}
              — local drafts of repository submissions.
            </li>
          </ul>
          <p className="mt-3 text-sm leading-6 text-[#4b5563] dark:text-[#9ca3af]">
            You can clear all of this data at any time through your
            browser&apos;s site data settings.
          </p>
        </section>

        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#f3f4f6]">
            3. Public repository data & third-party requests
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#4b5563] dark:text-[#9ca3af]">
            Catalog metadata is synced from the public{" "}
            <a
              href="https://github.com/boffti/starwire"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#15803d] underline dark:text-emerald-400"
            >
              boffti/starwire
              <span className="sr-only"> (opens in a new tab)</span>
            </a>{" "}
            repository and{" "}
            <a
              href="https://starwire.foo/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#15803d] underline dark:text-emerald-400"
            >
              starwire.foo
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            . When displaying repository pages, Githunt fetches public README
            files, build manifests, and metadata from GitHub (
            <code className="font-mono text-xs">api.github.com</code> and{" "}
            <code className="font-mono text-xs">raw.githubusercontent.com</code>)
            and owner avatars from{" "}
            <code className="font-mono text-xs">avatars.githubusercontent.com</code>.
            Githunt also loads Google Tag Manager (
            <code className="font-mono text-xs">googletagmanager.com</code>) on
            page views, and if you subscribe to the newsletter, your email
            address is sent to beehiiv (
            <code className="font-mono text-xs">api.beehiiv.com</code>) via{" "}
            <code className="font-mono text-xs">/api/newsletter</code>.
          </p>
        </section>

        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#f3f4f6]">
            4. External links
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#4b5563] dark:text-[#9ca3af]">
            Links to GitHub, project websites, Hacker News, Reddit, social share
            targets, and Ask AI tools (ChatGPT, Claude, Perplexity, Grok) leave
            Githunt and are covered by each third party&apos;s own privacy
            policy.
          </p>
        </section>

        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#f3f4f6]">
            5. Changes to this policy
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#4b5563] dark:text-[#9ca3af]">
            If Githunt introduces server-side accounts or changes how analytics
            or newsletter emails are handled, this page will be updated before
            those changes take effect.
          </p>
        </section>
      </div>
    </main>
  );
}
