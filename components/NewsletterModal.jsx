"use client";

import { useCallback } from "react";
import Button from "@/components/Button";
import { CloseIcon } from "@/components/Icons";
import Modal from "@/components/Modal";
import NewsletterForm, {
  NEWSLETTER_DESCRIPTION,
  NEWSLETTER_TITLE,
} from "@/components/NewsletterForm";
import { useRepos } from "@/components/RepoProvider";

export default function NewsletterModal() {
  const { newsletterOpen, setNewsletterOpen } = useRepos();
  const closeNewsletter = useCallback(
    () => setNewsletterOpen(false),
    [setNewsletterOpen]
  );

  return (
    <Modal
      open={newsletterOpen}
      onClose={closeNewsletter}
      labelledBy="newsletter-modal-title"
      panelClassName="max-w-md p-5"
    >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs leading-4 text-[#4C4C4C] dark:text-[#a3a39e]">
            <span>Weekly digest</span>
            <span aria-hidden="true" className="text-[#CCCCCC] dark:text-[#3f3f3b]">
              ·
            </span>
            <span className="font-mono">Free</span>
          </div>
          <Button
            variant="ghost"
            icon
            onClick={closeNewsletter}
            aria-label="Close newsletter modal"
          >
            <CloseIcon size={14} />
          </Button>
        </div>

        <h2
          id="newsletter-modal-title"
          className="mt-3 text-balance text-base font-semibold leading-6 tracking-normal text-[#141414] dark:text-[#f5f5f4]"
        >
          {NEWSLETTER_TITLE}
        </h2>
        <p className="mt-2 text-[13px] leading-5 text-[#4C4C4C] dark:text-[#a3a39e]">
          {NEWSLETTER_DESCRIPTION}
        </p>

        <NewsletterForm layout="inline" onNavigate={closeNewsletter} />
    </Modal>
  );
}
