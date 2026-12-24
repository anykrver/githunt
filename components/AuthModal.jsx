"use client";

import { useEffect, useState } from "react";
import { CloseIcon, GitHubIcon, MailIcon } from "@/components/Icons";
import { useRepos } from "@/components/RepoProvider";

export default function AuthModal() {
  const { authOpen, setAuthOpen, setNewsletterOpen } = useRepos();
  const [oauthNotice, setOauthNotice] = useState(false);

  useEffect(() => {
    if (!authOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setAuthOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authOpen, setAuthOpen]);

  if (!authOpen) return null;

  const handleClose = () => {
    setOauthNotice(false);
    setAuthOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-6 text-[#111827] shadow-xl dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6]"
      >
        <div className="flex items-start justify-between">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef7f1] text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400">
            <GitHubIcon size={18} />
          </span>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close sign-in modal"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6b7280] transition-colors hover:bg-[#f4f5f6] dark:text-[#9ca3af] dark:hover:bg-[#26292e]"
          >
            <CloseIcon size={14} />
          </button>
        </div>

        <h2
          id="auth-modal-title"
          className="mt-4 text-lg font-semibold tracking-tight"
        >
          Sign in to Githunt
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#6b7280] dark:text-[#9ca3af]">
          Sync bookmarked repos across devices, upvote breakout projects, and
          receive the weekly top 10 open-source digest.
        </p>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={() => setOauthNotice(true)}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#111827] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1f2937] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/40 dark:bg-[#f3f4f6] dark:text-[#111827] dark:hover:bg-[#e5e7eb]"
          >
            <GitHubIcon size={15} />
            <span>Continue with GitHub</span>
          </button>

          {oauthNotice && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              GitHub OAuth isn&apos;t connected yet in this environment. Your
              bookmarks still save automatically in this browser, and you can
              join the weekly top 10 by email below.
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              handleClose();
              setNewsletterOpen(true);
            }}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-4 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
          >
            <MailIcon size={14} className="text-[#6b7280] dark:text-[#9ca3af]" />
            <span>Get the weekly top 10 by email</span>
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
          Free forever • No spam, unsubscribe anytime.
        </p>
      </div>
    </div>
  );
}
