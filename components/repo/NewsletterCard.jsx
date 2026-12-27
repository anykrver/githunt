"use client";

import { useId } from "react";
import NewsletterForm, {
  NEWSLETTER_DESCRIPTION,
  NEWSLETTER_TITLE,
} from "@/components/NewsletterForm";

export default function NewsletterCard() {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      data-tint="color"
      className="surface-card surface-card--static surface-tint tint-cluster p-5"
      style={{ "--tint": "#729ad4" }}
    >
      <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
        <span>Weekly digest</span>
        <span>Free</span>
      </div>

      <h2
        id={headingId}
        className="mt-3 text-balance text-base font-semibold leading-6 tracking-normal text-[#111827] dark:text-[#f3f4f6]"
      >
        {NEWSLETTER_TITLE}
      </h2>
      <p className="mt-2 text-[13px] leading-5 text-[#4b5563] dark:text-[#9ca3af]">
        {NEWSLETTER_DESCRIPTION}
      </p>

      <NewsletterForm layout="compact" />
    </section>
  );
}
