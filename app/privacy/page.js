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

      <header className="mb-6 border-b border-[#E0E0E0] pb-5 dark:border-[#2d2d2a]">
        <div>
          <h1 className="text-2xl font-semibold leading-8 tracking-tight text-[#141414] dark:text-[#f5f5f4]">
            Privacy policy
          </h1>
          <p className="mt-1 text-sm leading-6 text-[#4C4C4C] dark:text-[#a3a39e]">
            Plain-language summary of what Githunt stores and fetches. Last
            updated December 29, 2026.
          </p>
        </div>
      </header>

      <div className="space-y-4">
        <section className="rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-5 dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
          <h2 className="text-base font-semibold text-[#141414] dark:text-[#f5f5f4]">
            1. No accounts or advertising networks
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#4C4C4C] dark:text-[#a3a39e]">
            You can browse Githunt without creating an account. Githunt does not
            run third-party advertising networks, though it loads Google Tag
            Manager to manage basic site measurement and analytics tags.
          </p>
        </section>

        <section className="rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-5 dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
          <h2 className="text-base font-semibold text-[#141414] dark:text-[#f5f5f4]">
            2. Local browser storage
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#4C4C4C] dark:text-[#a3a39e]">
            Your preferences and actions stay directly in your browser using{" "}
            <code className="font-mono text-xs text-[#141414] dark:text-[#E0E0E0]">
              localStorage
            </code>
            :
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-[#4C4C4C] dark:text-[#a3a39e]">
            <li>
              <code className="font-mono text-xs text-[#141414] dark:text-[#E0E0E0]">
                githunt:theme:v1
              </code>{" "}
              — light, dark, or system theme preference.
            </li>
            <li>
              <code className="font-mono text-xs text-[#141414] dark:text-[#E0E0E0]">
                githunt:settings:v1
              </code>{" "}
              — sidebar layout, default sort, and card visibility settings.
            </li>
            <li>
              <code className="font-mono text-xs text-[#141414] dark:text-[#E0E0E0]">
                githunt:saved:v1
              </code>{" "}
              — repositories you bookmark.
            </li>
            <li>
              <code className="font-mono text-xs text-[#141414] dark:text-[#E0E0E0]">
                githunt:newsletter_email
              </code>{" "}
              — remembers the email you subscribed with after sending it to our
              beehiiv newsletter.
            </li>
            <li>
              <code className="font-mono text-xs text-[#141414] dark:text-[#E0E0E0]">
                githunt:submitted_repos:v1
              </code>{" "}
              — local drafts of repository submissions.
            </li>
          </ul>
          <p className="mt-3 text-sm leading-6 text-[#4C4C4C] dark:text-[#a3a39e]">
            You can clear all of this data at any time through your
            browser&apos;s site data settings.
          </p>
        </section>

        <section className="rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-5 dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
          <h2 className="text-base font-semibold text-[#141414] dark:text-[#f5f5f4]">
            3. Public repository data & third-party requests
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#4C4C4C] dark:text-[#a3a39e]">
            Catalog metadata is synced from the public{" "}
            <a
              href="https://github.com/boffti/starwire"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#15803D] underline dark:text-[#34d399]"
            >
              boffti/starwire
              <span className="sr-only"> (opens in a new tab)</span>
            </a>{" "}
            repository and{" "}
            <a
              href="https://starwire.foo/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#15803D] underline dark:text-[#34d399]"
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

        <section className="rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-5 dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
          <h2 className="text-base font-semibold text-[#141414] dark:text-[#f5f5f4]">
            4. External links
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#4C4C4C] dark:text-[#a3a39e]">
            Links to GitHub, project websites, Hacker News, Reddit, social share
            targets, and Ask AI tools (ChatGPT, Claude, Perplexity, Grok) leave
            Githunt and are covered by each third party&apos;s own privacy
            policy.
          </p>
        </section>

        <section className="rounded-lg border border-[#E0E0E0] bg-[#ffffff] p-5 dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
          <h2 className="text-base font-semibold text-[#141414] dark:text-[#f5f5f4]">
            5. Changes to this policy
          </h2>
          <p className="mt-2 text-sm leading-6 text-[#4C4C4C] dark:text-[#a3a39e]">
            If Githunt introduces server-side accounts or changes how analytics
            or newsletter emails are handled, this page will be updated before
            those changes take effect.
          </p>
        </section>
      </div>
    </main>
  );
}
