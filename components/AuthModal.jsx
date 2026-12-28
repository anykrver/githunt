"use client";

import { useState } from "react";
import Button from "@/components/Button";
import { CloseIcon, GitHubIcon, MailIcon } from "@/components/Icons";
import Modal from "@/components/Modal";
import { useRepos } from "@/components/RepoProvider";

export default function AuthModal() {
  const { authOpen, setAuthOpen, setNewsletterOpen } = useRepos();
  const [oauthNotice, setOauthNotice] = useState(false);

  const handleClose = () => {
    setOauthNotice(false);
    setAuthOpen(false);
  };

  return (
    <Modal
      open={authOpen}
      onClose={handleClose}
      labelledBy="auth-modal-title"
      panelClassName="max-w-md p-6"
    >
        <div className="flex items-start justify-between">
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#eef7f1] text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400"
          >
            <GitHubIcon size={18} />
          </span>
          <Button
            variant="ghost"
            icon
            onClick={handleClose}
            aria-label="Close sign-in modal"
          >
            <CloseIcon size={14} />
          </Button>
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
          <Button
            variant="primary"
            onClick={() => setOauthNotice(true)}
            className="w-full"
          >
            <GitHubIcon size={15} />
            <span>Continue with GitHub</span>
          </Button>

          {oauthNotice && (
            <div
              role="status"
              className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              GitHub OAuth isn&apos;t connected yet in this environment. Your
              bookmarks still save automatically in this browser, and you can
              join the weekly top 10 by email below.
            </div>
          )}

          <Button
            variant="secondary"
            onClick={() => {
              handleClose();
              setNewsletterOpen(true);
            }}
            className="w-full"
          >
            <MailIcon size={14} className="text-[#6b7280] dark:text-[#9ca3af]" />
            <span>Get the weekly top 10 by email</span>
          </Button>
        </div>

        <p className="mt-4 text-center text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
          Free forever • No spam, unsubscribe anytime.
        </p>
    </Modal>
  );
}
