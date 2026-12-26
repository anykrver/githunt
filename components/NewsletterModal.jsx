"use client";

import { useEffect } from "react";
import Button from "@/components/Button";
import { CloseIcon, MailIcon } from "@/components/Icons";
import NewsletterForm, {
  NEWSLETTER_DESCRIPTION,
  NEWSLETTER_TITLE,
} from "@/components/NewsletterForm";
import { useRepos } from "@/components/RepoProvider";

export default function NewsletterModal() {
  const { newsletterOpen, setNewsletterOpen } = useRepos();

  useEffect(() => {
    if (!newsletterOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setNewsletterOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [newsletterOpen, setNewsletterOpen]);

  if (!newsletterOpen) return null;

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
        className="w-full max-w-md rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 text-[#111827] shadow-xl dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6]"
      >
        <div className="flex items-start justify-between">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eef7f1] text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400">
            <MailIcon size={16} />
          </span>
          <Button
            variant="ghost"
            icon
            onClick={() => setNewsletterOpen(false)}
            aria-label="Close newsletter modal"
          >
            <CloseIcon size={14} />
          </Button>
        </div>

        <h2
          id="newsletter-modal-title"
          className="mt-4 text-base font-semibold leading-snug tracking-[-0.01em] text-[#111827] dark:text-[#f3f4f6]"
        >
          {NEWSLETTER_TITLE}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#6b7280] dark:text-[#9ca3af]">
          {NEWSLETTER_DESCRIPTION}
        </p>

        <NewsletterForm
          layout="inline"
          onNavigate={() => setNewsletterOpen(false)}
        />
      </div>
    </div>
  );
}
