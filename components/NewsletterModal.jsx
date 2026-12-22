"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CloseIcon, MailIcon } from "@/components/Icons";
import { useRepos } from "@/components/RepoProvider";

export default function NewsletterModal() {
  const { newsletterOpen, setNewsletterOpen, setBrowseMode } = useRepos();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    if (!newsletterOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setNewsletterOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [newsletterOpen, setNewsletterOpen]);

  if (!newsletterOpen) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    try {
      window.localStorage.setItem("githunt:newsletter_email", email.trim());
    } catch {
      // ignore
    }
    setSubscribed(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="newsletter-modal-title"
      onClick={() => setNewsletterOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-6 text-[#111827] shadow-xl dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6]"
      >
        <div className="flex items-start justify-between">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef7f1] text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400">
            <MailIcon size={17} />
          </span>
          <button
            type="button"
            onClick={() => setNewsletterOpen(false)}
            aria-label="Close newsletter modal"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6b7280] transition-colors hover:bg-[#f4f5f6] dark:text-[#9ca3af] dark:hover:bg-[#26292e]"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        <h2
          id="newsletter-modal-title"
          className="mt-4 text-lg font-semibold tracking-tight"
        >
          The best new open source, once a week
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#6b7280] dark:text-[#9ca3af]">
          A concise weekly digest of rising repositories, hidden gems under 1k
          stars, and high-signal developer tools. No spam.
        </p>

        {subscribed ? (
          <div className="mt-4 rounded-xl border border-[#15803d]/30 bg-[#dcfce7] p-3.5 text-xs font-medium text-[#15803d] dark:bg-emerald-950/50 dark:text-emerald-300">
            Subscribed {email} for the weekly digest.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              aria-label="Email address"
              className="h-9 flex-1 rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 text-xs text-[#111827] placeholder:text-[#6b7280] focus:ring-2 focus:ring-[#15803d]/30 focus:outline-none dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af]"
            />
            <button
              type="submit"
              className="h-9 shrink-0 rounded-lg bg-[#15803d] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#166534]"
            >
              Subscribe
            </button>
          </form>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-[#e5e7eb] pt-3 text-xs dark:border-[#26292e]">
          <Link
            href="/trending"
            onClick={() => {
              setBrowseMode("trending");
              setNewsletterOpen(false);
            }}
            className="font-medium text-[#15803d] hover:underline dark:text-emerald-400"
          >
            Read past issues →
          </Link>
          <a
            href="/rss.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[11px] text-[#6b7280] hover:underline dark:text-[#9ca3af]"
          >
            RSS Feed
          </a>
        </div>
      </div>
    </div>
  );
}
