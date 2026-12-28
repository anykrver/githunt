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
      <div className="type-eyebrow flex items-center justify-between gap-2">
        <span>Weekly digest</span>
        <span>Free</span>
      </div>

      <h2
        id={headingId}
        className="type-card-title mt-3 text-balance"
      >
        {NEWSLETTER_TITLE}
      </h2>
      <p className="type-card-body mt-2">
        {NEWSLETTER_DESCRIPTION}
      </p>

      <NewsletterForm layout="compact" />
    </section>
  );
}
