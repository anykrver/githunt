"use client";

import { useId } from "react";
import { MailIcon } from "@/components/Icons";
import NewsletterForm, {
  NEWSLETTER_DESCRIPTION,
  NEWSLETTER_TITLE,
} from "@/components/NewsletterForm";

export default function NewsletterCard() {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="surface-card surface-card--static p-5"
    >
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#eef7f1] text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400">
        <MailIcon size={16} />
      </span>

      <h2
        id={headingId}
        className="mt-4 text-base font-semibold leading-snug tracking-[-0.01em] text-[#111827] dark:text-[#f3f4f6]"
      >
        {NEWSLETTER_TITLE}
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-[#6b7280] dark:text-[#9ca3af]">
        {NEWSLETTER_DESCRIPTION}
      </p>

      <NewsletterForm layout="stacked" />
    </section>
  );
}
