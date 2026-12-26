"use client";

import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import Button from "@/components/Button";
import { useRepos } from "@/components/RepoProvider";

export const NEWSLETTER_STORAGE_KEY = "githunt:newsletter_email";
export const NEWSLETTER_TITLE = "The best new open source, once a week";
export const NEWSLETTER_DESCRIPTION =
  "A concise weekly digest of rising repositories, hidden gems, and high-signal developer tools. Free, unsubscribe anytime.";

const NEWSLETTER_EVENT = "githunt:newsletter-updated";

function subscribeNewsletter(listener) {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event) => {
    if (!event.key || event.key === NEWSLETTER_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(NEWSLETTER_EVENT, listener);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(NEWSLETTER_EVENT, listener);
  };
}

function getNewsletterSnapshot() {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(NEWSLETTER_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

function getNewsletterServerSnapshot() {
  return "";
}

export default function NewsletterForm({
  layout = "inline",
  onNavigate,
  showFooter = true,
}) {
  const { setBrowseMode } = useRepos();
  const inputId = useId();
  const savedEmail = useSyncExternalStore(
    subscribeNewsletter,
    getNewsletterSnapshot,
    getNewsletterServerSnapshot
  );
  const [email, setEmail] = useState("");
  const [sessionEmail, setSessionEmail] = useState("");

  const subscribedEmail = sessionEmail || savedEmail;
  const isStacked = layout === "stacked";

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    try {
      window.localStorage.setItem(NEWSLETTER_STORAGE_KEY, trimmed);
      window.dispatchEvent(new Event(NEWSLETTER_EVENT));
    } catch {
      // ignore storage errors
    }
    setSessionEmail(trimmed);
    setEmail("");
  };

  return (
    <>
      {subscribedEmail ? (
        <div
          role="status"
          className="mt-4 rounded-lg border border-[#15803d]/30 bg-[#eef7f1] px-3.5 py-2.5 text-xs font-medium text-[#15803d] dark:border-emerald-800 dark:bg-[#18281f] dark:text-emerald-300"
        >
          Subscribed {subscribedEmail} for the weekly digest.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className={`mt-4 flex gap-2 ${isStacked ? "flex-col" : "flex-row"}`}
        >
          <label htmlFor={inputId} className="sr-only">
            Email address
          </label>
          <input
            id={inputId}
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@domain.com"
            className={`h-9 min-w-0 rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 text-xs text-[#111827] placeholder:text-[#6b7280] transition-colors focus:border-[#15803d]/50 focus:bg-[#ffffff] focus:ring-2 focus:ring-[#15803d]/20 focus:outline-none dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af] dark:focus:border-emerald-700 dark:focus:bg-[#17191b] ${
              isStacked ? "w-full" : "flex-1"
            }`}
          />
          <Button
            type="submit"
            variant="primary"
            className={isStacked ? "w-full" : ""}
          >
            Subscribe
          </Button>
        </form>
      )}

      {showFooter && (
        <div className="mt-4 flex items-center justify-between border-t border-[#e5e7eb] pt-3 text-xs dark:border-[#26292e]">
          <Link
            href="/trending"
            onClick={() => {
              setBrowseMode("trending");
              onNavigate?.();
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
      )}
    </>
  );
}
