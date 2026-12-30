"use client";

import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/Button";
import { CheckIcon, ChevronDownIcon, ExternalLinkIcon } from "@/components/Icons";

const CONTACT_EMAIL = "hello@githunt.tech";

const PLANS = [
  {
    id: "silver",
    name: "Silver",
    description: "Your ad rotates across every page of the directory.",
    monthlyPrice: 49,
    yearlyPrice: 39,
    highlighted: false,
    features: [
      "Ad cards in repo listings and sidebars",
      "Ad entries in SaaS alternatives lists",
      "Corner card across every route",
      "Clean UTM click-through tracking",
    ],
  },
  {
    id: "gold",
    name: "Gold",
    badge: "Most popular",
    description:
      "Adds the top banner, repo detail sidebar, and your logo in the sponsor grid.",
    monthlyPrice: 99,
    yearlyPrice: 79,
    highlighted: true,
    features: [
      "Everything in Silver",
      "Banner at the top of every page",
      "Sidebar card on every repository page",
      "Sponsor logo on the homepage grid",
      "Shown twice as often as Silver",
    ],
  },
  {
    id: "platinum",
    name: "Platinum",
    description:
      "Maximum visibility: every placement, rotating twice as often as Gold.",
    monthlyPrice: 199,
    yearlyPrice: 159,
    highlighted: false,
    features: [
      "Everything in Gold",
      "Shown twice as often as Gold",
      "Weekly newsletter sponsor mention",
      "Priority creative review & support",
    ],
  },
];

const PLACEMENTS = [
  {
    key: "in-list",
    title: "In-list ads",
    tier: "All tiers",
    tierHighlight: false,
    description:
      "Native cards blended into repository listings, sidebars, and SaaS alternatives comparisons.",
  },
  {
    key: "corner",
    title: "Corner ad",
    tier: "All tiers",
    tierHighlight: false,
    description:
      "A compact, low-noise sponsor card anchored cleanly in the bottom corner of pages.",
  },
  {
    key: "banner",
    title: "Banner",
    tier: "Gold and Platinum",
    tierHighlight: true,
    description:
      "A single-line announcement bar at the top of pages and in repository detail sidebars.",
  },
  {
    key: "sponsor-logo",
    title: "Sponsor logo",
    tier: "Gold and Platinum",
    tierHighlight: true,
    description:
      "Featured logo placement in the homepage sponsor grid and project attribution.",
  },
];

export default function AdvertiseView({
  totalRepos = 0,
  areasCount = 0,
  alternativesCount = 0,
  topAreas = [],
  faqs = [],
}) {
  const [billing, setBilling] = useState("month");
  const [openFaq, setOpenFaq] = useState(0);

  const maxAreaCount = Math.max(
    1,
    ...topAreas.map((area) => Number(area.count) || 0)
  );

  return (
    <div className="flex flex-col gap-20 sm:gap-24">
      {/* Centered Hero */}
      <header className="mx-auto flex w-full max-w-2xl flex-col items-center gap-3 text-center">
        <h1 className="text-[32px] font-[550] leading-[1.08] tracking-[-0.025em] text-[#141414] sm:text-[42px] dark:text-[#f5f5f4]">
          Advertise on Githunt
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-[#4C4C4C] sm:text-lg dark:text-[#d4d4d0]">
          Reach developers, tech leaders, and founders browsing{" "}
          <strong className="font-medium text-[#141414] tabular-nums dark:text-[#f5f5f4]">
            {totalRepos.toLocaleString()} open-source repos
          </strong>{" "}
          to adopt across {areasCount} software areas.
        </p>
      </header>

      {/* Pricing Plans */}
      <section id="plans" aria-label="Sponsorship plans" className="scroll-mt-20">
        <div className="flex w-full flex-col items-center gap-8">
          {/* Monthly / Yearly Toggle */}
          <div
            role="radiogroup"
            aria-label="Billing period"
            className="inline-flex rounded-md border border-[#E0E0E0] bg-[#F3F4FA] p-[3px] text-[13px] dark:border-[#2d2d2a] dark:bg-[#1a1a19]"
          >
            {[
              { value: "month", label: "Monthly" },
              { value: "year", label: "Yearly (save 20%)" },
            ].map((option) => {
              const checked = billing === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => setBilling(option.value)}
                  className={`cursor-pointer rounded-[4px] px-3 py-1.5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:focus-visible:outline-[#34d399] ${
                    checked
                      ? "bg-[#FFFFFF] text-[#141414] dark:bg-[#222220] dark:text-[#f5f5f4]"
                      : "text-[#7C7C7C] hover:text-[#141414] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* 3-Column Tier Grid */}
          <div className="grid w-full max-w-[1000px] grid-cols-1 gap-5 md:grid-cols-3">
            {PLANS.map((plan) => {
              const price =
                billing === "year" ? plan.yearlyPrice : plan.monthlyPrice;
              const subject = `Githunt Sponsorship — ${plan.name} (${billing === "year" ? "Yearly" : "Monthly"})`;
              return (
                <article
                  key={plan.id}
                  className={`relative flex flex-col gap-7 rounded-lg border bg-[#FFFFFF] p-5 dark:bg-[#1a1a19] ${
                    plan.highlighted
                      ? "border-[#15803D]/50 dark:border-[#34d399]/60"
                      : "border-[#E0E0E0] dark:border-[#2d2d2a]"
                  }`}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xl font-[550] tracking-tight text-[#141414] dark:text-[#f5f5f4]">
                        {plan.name}
                      </h2>
                      {plan.badge && (
                        <span className="inline-flex shrink-0 items-center rounded-full bg-[#15803D]/10 px-2.5 py-0.5 text-xs font-medium text-[#15803D] dark:bg-[#34d399]/15 dark:text-[#34d399]">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-[#7C7C7C] dark:text-[#a3a39e]">
                      {plan.description}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="flex items-baseline gap-1">
                    <span className="self-start text-sm font-medium text-[#7C7C7C] dark:text-[#a3a39e]">
                      $
                    </span>
                    <span className="text-[40px] font-semibold leading-none tracking-tight text-[#141414] tabular-nums dark:text-[#f5f5f4]">
                      {price}
                    </span>
                    <span className="text-sm text-[#7C7C7C] dark:text-[#a3a39e]">
                      /month
                    </span>
                  </div>

                  {/* Features */}
                  <ul className="flex flex-1 flex-col gap-2.5 text-sm text-[#4C4C4C] dark:text-[#d4d4d0]">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded bg-[#15803D] text-white dark:bg-[#34d399] dark:text-[#09120c]"
                        >
                          <CheckIcon size={11} />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`}
                    className={buttonClass({
                      variant: plan.highlighted ? "primary" : "secondary",
                      className: "w-full justify-between",
                    })}
                  >
                    <span>Choose {plan.name}</span>
                    <ExternalLinkIcon size={14} className="opacity-75" />
                  </a>
                </article>
              );
            })}
          </div>

          <p className="text-center text-xs text-[#7C7C7C] dark:text-[#a3a39e]">
            Need a custom package or bundle?{" "}
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=Custom%20Githunt%20Sponsorship`}
              className="font-medium text-[#141414] underline decoration-[#E0E0E0] underline-offset-4 hover:text-[#15803D] dark:text-[#f5f5f4] dark:decoration-[#3f3f3b] dark:hover:text-[#34d399]"
            >
              Contact {CONTACT_EMAIL}
            </a>
          </p>
        </div>
      </section>

      {/* Placements Preview Grid */}
      <section
        aria-labelledby="placements-heading"
        className="grid grid-cols-1 items-start gap-8 border-t border-[#E0E0E0] pt-16 md:grid-cols-3 lg:gap-10 dark:border-[#2d2d2a]"
      >
        <div className="flex flex-col gap-3 md:col-span-1">
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-medium text-[#15803D] dark:text-[#34d399]">
              Placements
            </p>
            <h2
              id="placements-heading"
              className="text-2xl font-[550] leading-tight tracking-tight text-[#141414] dark:text-[#f5f5f4]"
            >
              Where your ad appears
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#4C4C4C] dark:text-[#d4d4d0]">
            Every tier rotates across the directory. Gold and Platinum add the top banner and homepage sponsor logo.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 md:col-span-2">
          {PLACEMENTS.map((placement) => (
            <div key={placement.key} className="flex flex-col gap-3.5">
              {/* Wireframe Preview Box */}
              <div
                aria-hidden="true"
                className="grid h-44 place-items-center overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#F3F4FA] p-5 select-none dark:border-[#2d2d2a] dark:bg-[#1a1a19]"
              >
                {placement.key === "in-list" && (
                  <div className="relative flex w-52 flex-col gap-2.5 rounded-lg border border-[#E0E0E0] bg-[#FFFFFF] p-4 dark:border-[#2d2d2a] dark:bg-[#121211]">
                    <span className="absolute -top-2.5 left-3 rounded-full border border-[#E0E0E0] bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-medium text-[#7C7C7C] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:text-[#a3a39e]">
                      Ad
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="size-4 shrink-0 rounded-full bg-[#15803D] dark:bg-[#34d399]" />
                      <span className="truncate text-xs font-semibold text-[#141414] dark:text-[#f5f5f4]">
                        Your brand
                      </span>
                    </div>
                    <p className="line-clamp-2 text-[11px] leading-snug text-[#7C7C7C] dark:text-[#a3a39e]">
                      Reach developers evaluating open-source tools to adopt.
                    </p>
                    <span className="mt-0.5 inline-flex h-7 w-full items-center justify-center rounded-md bg-[#141414] text-[11px] font-medium text-[#FFFFFF] dark:bg-[#f5f5f4] dark:text-[#121211]">
                      Learn more
                    </span>
                  </div>
                )}

                {placement.key === "corner" && (
                  <div className="relative size-full">
                    <div className="flex flex-col gap-2">
                      <span className="h-1.5 w-1/2 rounded-full bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
                      <span className="h-1.5 w-3/4 rounded-full bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
                      <span className="h-1.5 w-2/3 rounded-full bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
                    </div>
                    <div className="absolute right-0 bottom-0 flex w-44 flex-col gap-1.5 rounded-lg border border-[#E0E0E0] bg-[#FFFFFF] p-3.5 dark:border-[#2d2d2a] dark:bg-[#121211]">
                      <span className="absolute -top-2.5 right-3 rounded-full border border-[#E0E0E0] bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-medium text-[#7C7C7C] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:text-[#a3a39e]">
                        Ad
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="size-3.5 shrink-0 rounded-full bg-[#15803D] dark:bg-[#34d399]" />
                        <span className="truncate text-xs font-semibold text-[#141414] dark:text-[#f5f5f4]">
                          Your brand
                        </span>
                      </div>
                      <p className="line-clamp-2 text-[11px] leading-snug text-[#7C7C7C] dark:text-[#a3a39e]">
                        Short one-line pitch for builders.
                      </p>
                    </div>
                  </div>
                )}

                {placement.key === "banner" && (
                  <div className="flex w-full flex-col gap-3.5">
                    <div className="flex items-center gap-2.5 rounded-lg border border-[#E0E0E0] bg-[#FFFFFF] px-3.5 py-2.5 dark:border-[#2d2d2a] dark:bg-[#121211]">
                      <span className="rounded-full border border-[#E0E0E0] bg-[#F3F4FA] px-2 py-0.5 text-[10px] font-medium text-[#7C7C7C] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:text-[#a3a39e]">
                        Ad
                      </span>
                      <span className="truncate text-xs text-[#7C7C7C] dark:text-[#a3a39e]">
                        <strong className="font-medium text-[#141414] dark:text-[#f5f5f4]">
                          Your brand
                        </strong>{" "}
                        · Your one-line pitch
                      </span>
                    </div>
                    <div className="flex flex-col gap-2">
                      <span className="h-1.5 w-2/3 rounded-full bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
                      <span className="h-1.5 w-1/2 rounded-full bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
                    </div>
                  </div>
                )}

                {placement.key === "sponsor-logo" && (
                  <div className="grid w-full grid-cols-3 gap-px overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#E0E0E0] dark:border-[#2d2d2a] dark:bg-[#2d2d2a]">
                    <div className="grid h-14 place-items-center bg-[#FFFFFF] px-2 dark:bg-[#121211]">
                      <span className="h-2 w-12 rounded-full bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
                    </div>
                    <div className="grid h-14 place-items-center bg-[#FFFFFF] px-2 dark:bg-[#121211]">
                      <span className="truncate text-xs font-semibold text-[#141414] dark:text-[#f5f5f4]">
                        Your brand
                      </span>
                    </div>
                    <div className="grid h-14 place-items-center bg-[#FFFFFF] px-2 dark:bg-[#121211]">
                      <span className="h-2 w-10 rounded-full bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
                    </div>
                    <div className="grid h-14 place-items-center bg-[#FFFFFF] px-2 dark:bg-[#121211]">
                      <span className="h-2 w-11 rounded-full bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
                    </div>
                    <div className="grid h-14 place-items-center bg-[#FFFFFF] px-2 dark:bg-[#121211]">
                      <span className="h-2 w-14 rounded-full bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
                    </div>
                    <div className="grid h-14 place-items-center bg-[#FFFFFF] px-2 dark:bg-[#121211]">
                      <span className="h-2 w-9 rounded-full bg-[#E0E0E0] dark:bg-[#2d2d2a]" />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-medium text-[#141414] dark:text-[#f5f5f4]">
                    {placement.title}
                  </h3>
                  <span
                    className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      placement.tierHighlight
                        ? "border border-[#E0E0E0] bg-[#FFFFFF] text-[#4C4C4C] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:text-[#d4d4d0]"
                        : "bg-[#F3F4FA] text-[#7C7C7C] dark:bg-[#222220] dark:text-[#a3a39e]"
                    }`}
                  >
                    {placement.tier}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#4C4C4C] dark:text-[#d4d4d0]">
                  {placement.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Audience / Catalog Footprint */}
      <section
        aria-labelledby="audience-heading"
        className="grid grid-cols-1 items-start gap-8 border-t border-[#E0E0E0] pt-16 md:grid-cols-3 lg:gap-10 dark:border-[#2d2d2a]"
      >
        <div className="flex flex-col items-start gap-3 md:col-span-1">
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-medium text-[#15803D] dark:text-[#34d399]">
              Audience
            </p>
            <h2
              id="audience-heading"
              className="text-2xl font-[550] leading-tight tracking-tight text-[#141414] dark:text-[#f5f5f4]"
            >
              Who you&apos;re reaching
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#4C4C4C] dark:text-[#d4d4d0]">
            Developers come here to compare tools and replace paid software, so they are actively evaluating new solutions.
          </p>
          <Link
            href="/how"
            className="text-sm font-medium text-[#141414] underline decoration-[#E0E0E0] underline-offset-4 transition-colors hover:text-[#15803D] hover:decoration-current dark:text-[#f5f5f4] dark:decoration-[#3f3f3b] dark:hover:text-[#34d399]"
          >
            How Githunt works
          </Link>
        </div>

        <div className="flex flex-col gap-10 md:col-span-2">
          <dl className="grid grid-cols-3 divide-x divide-[#E0E0E0] border-y border-[#E0E0E0] dark:divide-[#2d2d2a] dark:border-[#2d2d2a]">
            <div className="flex flex-col-reverse gap-1.5 py-6 pr-4 sm:pr-6">
              <dt className="text-xs text-[#7C7C7C] sm:text-sm dark:text-[#a3a39e]">
                Tracked repos
              </dt>
              <dd className="text-2xl font-semibold tracking-tight text-[#141414] tabular-nums sm:text-3xl dark:text-[#f5f5f4]">
                {totalRepos.toLocaleString()}
              </dd>
            </div>
            <div className="flex flex-col-reverse gap-1.5 px-4 py-6 sm:px-6">
              <dt className="text-xs text-[#7C7C7C] sm:text-sm dark:text-[#a3a39e]">
                Software areas
              </dt>
              <dd className="text-2xl font-semibold tracking-tight text-[#141414] tabular-nums sm:text-3xl dark:text-[#f5f5f4]">
                {areasCount.toLocaleString()}
              </dd>
            </div>
            <div className="flex flex-col-reverse gap-1.5 py-6 pl-4 sm:pl-6">
              <dt className="text-xs text-[#7C7C7C] sm:text-sm dark:text-[#a3a39e]">
                SaaS alternatives
              </dt>
              <dd className="text-2xl font-semibold tracking-tight text-[#141414] tabular-nums sm:text-3xl dark:text-[#f5f5f4]">
                {alternativesCount.toLocaleString()}
              </dd>
            </div>
          </dl>

          {topAreas.length > 0 && (
            <div className="flex flex-col gap-4">
              <span className="text-sm font-medium text-[#141414] dark:text-[#f5f5f4]">
                Top software areas
              </span>
              <ul className="flex flex-col gap-3">
                {topAreas.map((area) => {
                  const pct = Math.max(
                    6,
                    Math.round(((Number(area.count) || 0) / maxAreaCount) * 100)
                  );
                  return (
                    <li
                      key={area.value}
                      className="grid grid-cols-[8.5rem_1fr_3.5rem] items-center gap-3 text-sm"
                    >
                      <Link
                        href={`/area/${encodeURIComponent(area.value)}`}
                        className="truncate text-[#4C4C4C] hover:text-[#15803D] dark:text-[#d4d4d0] dark:hover:text-[#34d399]"
                      >
                        {area.label}
                      </Link>
                      <span
                        aria-hidden="true"
                        className="h-1.5 overflow-hidden rounded-full bg-[#F3F4FA] dark:bg-[#222220]"
                      >
                        <span
                          className="block h-full rounded-full bg-[#15803D]/75 dark:bg-[#34d399]/80"
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="text-end text-xs text-[#7C7C7C] tabular-nums dark:text-[#a3a39e]">
                        {area.count.toLocaleString()}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* FAQ Accordion */}
      <section
        aria-labelledby="faq-heading"
        className="grid grid-cols-1 items-start gap-8 border-t border-[#E0E0E0] pt-16 md:grid-cols-3 lg:gap-10 dark:border-[#2d2d2a]"
      >
        <div className="flex flex-col items-start gap-3 md:col-span-1">
          <div className="flex flex-col gap-1.5">
            <p className="text-xs font-medium text-[#15803D] dark:text-[#34d399]">
              FAQ
            </p>
            <h2
              id="faq-heading"
              className="text-2xl font-[550] leading-tight tracking-tight text-[#141414] dark:text-[#f5f5f4]"
            >
              Questions, answered
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#4C4C4C] dark:text-[#d4d4d0]">
            Still unsure, or need a custom deal? Tell us about your product and we&apos;ll get back to you.
          </p>
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=Advertising%20on%20Githunt`}
            className="text-sm font-medium text-[#141414] underline decoration-[#E0E0E0] underline-offset-4 transition-colors hover:text-[#15803D] hover:decoration-current dark:text-[#f5f5f4] dark:decoration-[#3f3f3b] dark:hover:text-[#34d399]"
          >
            Contact us
          </a>
        </div>

        <div className="flex flex-col gap-3 md:col-span-2">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            const panelId = `advertise-faq-panel-${idx}`;
            return (
              <div
                key={faq.question}
                className="overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#FFFFFF] dark:border-[#2d2d2a] dark:bg-[#1a1a19]"
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 p-5 text-left text-sm font-medium text-[#141414] transition-colors hover:bg-[#F3F4FA]/60 sm:text-base focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#f5f5f4] dark:hover:bg-[#222220]/60 dark:focus-visible:outline-[#34d399]"
                  >
                    <span>{faq.question}</span>
                    <ChevronDownIcon
                      size={16}
                      className={`shrink-0 text-[#7C7C7C] transition-transform duration-150 dark:text-[#a3a39e] ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div
                    id={panelId}
                    className="border-t border-[#E0E0E0] p-5 text-sm leading-relaxed text-[#4C4C4C] dark:border-[#2d2d2a] dark:text-[#d4d4d0]"
                  >
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="flex flex-col items-center gap-5 border-t border-[#E0E0E0] pt-16 text-center dark:border-[#2d2d2a]">
        <h2 className="max-w-lg text-2xl font-[550] leading-tight tracking-tight text-[#141414] dark:text-[#f5f5f4]">
          Ready to reach open-source builders on Githunt?
        </h2>
        <a
          href="#plans"
          className={buttonClass({ variant: "primary" })}
        >
          Choose a plan
        </a>
      </section>
    </div>
  );
}
