"use client";

import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import { ArrowUpRightIcon } from "@/components/Icons";
import { useRepos } from "@/components/RepoProvider";

export const NEWSLETTER_STORAGE_KEY = "githunt:newsletter_email";
export const NEWSLETTER_RSS_URL =
  "https://rss.beehiiv.com/feeds/UcTox4uP9g.xml";
export const NEWSLETTER_TITLE = "The best new open source, once a week";
export const NEWSLETTER_DESCRIPTION =
  "Rising repositories and developer tools, sent weekly. Unsubscribe anytime.";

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
  const errorId = useId();
  const savedEmail = useSyncExternalStore(
    subscribeNewsletter,
    getNewsletterSnapshot,
    getNewsletterServerSnapshot
  );
  const [email, setEmail] = useState("");
  const [sessionEmail, setSessionEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const subscribedEmail = sessionEmail || savedEmail;
  const isStacked = layout === "stacked";

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        setError(
          payload?.error || "Could not subscribe right now. Please try again."
        );
        return;
      }

      try {
        window.localStorage.setItem(NEWSLETTER_STORAGE_KEY, trimmed);
        window.dispatchEvent(new Event(NEWSLETTER_EVENT));
      } catch {
        // ignore storage errors
      }
      setSessionEmail(trimmed);
      setEmail("");
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {subscribedEmail ? (
        <div
          role="status"
          className="mt-4 rounded-lg border border-[#15803d]/30 bg-[#eef7f1] px-3 py-2 text-xs leading-5 text-[#15803d] dark:border-emerald-800 dark:bg-[#18281f] dark:text-emerald-300"
        >
          Subscribed {subscribedEmail} — next issue arrives weekly.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-4"
        >
          <div
            className={`flex gap-2 ${
              isStacked ? "flex-col" : "flex-row max-[340px]:flex-col"
            }`}
          >
            <label htmlFor={inputId} className="sr-only">
              Email address
            </label>
            <input
              id={inputId}
              type="email"
              required
              autoComplete="email"
              disabled={submitting}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError("");
              }}
              placeholder="you@domain.com"
              className={`h-9 min-w-0 rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] px-3 text-xs text-[#111827] placeholder:text-[#6b7280] transition-colors focus:border-[#15803d]/60 focus:bg-[#ffffff] focus:ring-2 focus:ring-[#15803d]/20 focus:outline-none disabled:opacity-60 dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:placeholder:text-[#9ca3af] dark:focus:border-emerald-600 dark:focus:bg-[#17191b] ${
                isStacked ? "w-full" : "flex-1"
              }`}
            />
            <button
              type="submit"
              disabled={submitting}
              className={`inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-[#111827] px-3.5 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-[#1f2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 disabled:opacity-60 dark:bg-[#f3f4f6] dark:text-[#111827] dark:hover:bg-[#e5e7eb] ${
                isStacked ? "w-full" : ""
              }`}
            >
              {submitting ? "Subscribing…" : "Subscribe"}
            </button>
          </div>
          {error && (
            <p
              id={errorId}
              role="alert"
              className="mt-2 text-xs leading-4 text-rose-700 dark:text-rose-400"
            >
              {error}
            </p>
          )}
        </form>
      )}

      {showFooter && (
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#e5e7eb] pt-3 text-xs leading-4 dark:border-[#26292e]">
          <Link
            href="/trending"
            onClick={() => {
              setBrowseMode("trending");
              onNavigate?.();
            }}
            className="font-medium text-[#111827] transition-colors hover:text-[#15803d] dark:text-[#e5e7eb] dark:hover:text-emerald-400"
          >
            Read past issues →
          </Link>
          <a
            href={NEWSLETTER_RSS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono text-xs text-[#4b5563] transition-colors hover:text-[#111827] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6]"
          >
            <span>RSS feed</span>
            <ArrowUpRightIcon size={12} />
          </a>
        </div>
      )}
    </>
  );
}
