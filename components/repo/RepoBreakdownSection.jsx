"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRightIcon,
  BulbIcon,
  ChevronDownIcon,
  SparkleIcon,
  UsersIcon,
  WrenchIcon,
} from "@/components/Icons";
import CodeSnippetCard from "@/components/repo/CodeSnippetCard";

function SectionHeading({ id, title }) {
  return (
    <h2
      id={id}
      className="group mb-5 scroll-mt-24 flex items-center gap-2 text-[19px] font-semibold leading-snug tracking-[-0.015em] text-[#111827] dark:text-[#f3f4f6]"
    >
      <span>{title}</span>
      <a
        href={`#${id}`}
        aria-label={`Link to ${title}`}
        className="font-mono text-sm font-normal text-[#9ca3af] opacity-0 transition-opacity duration-150 hover:text-[#15803d] group-hover:opacity-100 dark:text-[#6b7280] dark:hover:text-emerald-400"
      >
        #
      </a>
    </h2>
  );
}

export default function RepoBreakdownSection({
  overview,
  faq = [],
  useCases = [],
  breakdown,
  repoName,
  defaultExpanded = false,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (!breakdown && !overview) return null;

  const whoItsFor = breakdown?.who_its_for || [];
  const strengths = breakdown?.strengths_and_tradeoffs?.strengths || [];
  const tradeOffs = breakdown?.strengths_and_tradeoffs?.trade_offs || [];
  const quickStart = breakdown?.quick_start;
  const selfHost = breakdown?.self_host_guide;
  const selfHostSteps = selfHost?.steps || [];
  const techStack = breakdown?.tech_stack || {};
  const faqItems = faq.length > 0 ? faq : breakdown?.faq || [];

  const techGroups = [
    { label: "Languages", items: techStack.languages || [] },
    { label: "Frameworks", items: techStack.frameworks || [] },
    { label: "Databases", items: techStack.databases || [] },
    { label: "Tooling", items: techStack.tooling || [] },
  ].filter((g) => g.items.length > 0);

  const overviewRows = [
    {
      label: "Who it's for",
      value: overview?.who_is_it_for,
      icon: (
        <UsersIcon
          size={15}
          className="text-[#6b7280] dark:text-[#9ca3af]"
        />
      ),
      personas: whoItsFor,
    },
    {
      label: "Problem",
      value: overview?.problem,
      icon: (
        <BulbIcon size={15} className="text-[#6b7280] dark:text-[#9ca3af]" />
      ),
    },
    {
      label: "Solution",
      value: overview?.solution,
      icon: (
        <WrenchIcon
          size={15}
          className="text-[#6b7280] dark:text-[#9ca3af]"
        />
      ),
    },
    {
      label: "What makes it unique",
      value: overview?.what_makes_it_unique,
      icon: (
        <SparkleIcon
          size={15}
          className="text-[#6b7280] dark:text-[#9ca3af]"
        />
      ),
    },
  ].filter((row) => Boolean(row.value));

  return (
    <section
      aria-label="Full breakdown"
      className="min-w-0 overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]"
    >
      {/* Expand / Collapse Trigger Bar */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-4 rounded-xl px-5 py-4 text-left font-sans text-xs font-medium transition-colors hover:bg-[#f9fafb] dark:hover:bg-[#1c1f23]"
      >
        <div className="min-w-0">
          <div className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
            {expanded ? "Hide the full breakdown" : "Read the full breakdown"}
          </div>
          <p className="mt-0.5 text-xs font-normal text-[#6b7280] dark:text-[#9ca3af]">
            Overview, FAQ, use cases, quick start, and setup notes
          </p>
        </div>

        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#f4f5f6] text-[#4b5563] transition-colors dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
          <ChevronDownIcon
            size={13}
            className={`transition-transform duration-150 ${expanded ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {expanded && (
        <div className="max-w-none divide-y divide-[#e5e7eb] border-t border-[#e5e7eb] px-5 sm:px-6 dark:divide-[#26292e] dark:border-[#26292e]">
          {/* 1. Overview */}
          {overviewRows.length > 0 && (
            <div className="py-7">
              <SectionHeading id="overview" title="Overview" />

              <dl className="divide-y divide-[#f0f2f4] dark:divide-[#202328]">
                {overviewRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-1 gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-6"
                  >
                    <dt className="flex items-start gap-2.5 pt-0.5 text-[13px] font-medium text-[#111827] dark:text-[#f3f4f6]">
                      <span className="mt-0.5 shrink-0">{row.icon}</span>
                      <span>{row.label}</span>
                    </dt>
                    <dd className="min-w-0 text-[14px] leading-6 break-words text-pretty text-[#4b5563] dark:text-[#9ca3af]">
                      <p>{row.value}</p>

                      {row.personas && row.personas.length > 0 && (
                        <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 border-t border-[#f0f2f4] pt-4 sm:grid-cols-2 dark:border-[#202328]">
                          {row.personas.map((persona) => (
                            <li key={persona.title} className="min-w-0">
                              <div className="text-[13px] font-medium text-[#111827] dark:text-[#f3f4f6]">
                                {persona.title}
                              </div>
                              <p className="mt-1 text-[12.5px] leading-5 text-[#6b7280] dark:text-[#9ca3af]">
                                <span className="font-medium text-[#4b5563] dark:text-[#d1d5db]">
                                  Skip if:{" "}
                                </span>
                                {persona.skip_if}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* 2. FAQ */}
          {faqItems.length > 0 && (
            <div className="py-7">
              <SectionHeading id="faq" title={`${repoName} FAQ`} />

              <dl className="divide-y divide-[#f0f2f4] dark:divide-[#202328]">
                {faqItems.map((item) => (
                  <div key={item.question} className="py-4 first:pt-0 last:pb-0">
                    <dt className="text-[14.5px] font-medium leading-6 text-[#111827] dark:text-[#f3f4f6]">
                      {item.question}
                    </dt>
                    <dd className="mt-1.5 text-[14px] leading-6 break-words text-pretty text-[#4b5563] dark:text-[#9ca3af]">
                      {item.answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* 3. Numbered Use Cases */}
          {useCases.length > 0 && (
            <div className="py-7">
              <SectionHeading id="use-cases" title="Use cases" />

              <ol className="divide-y divide-[#f0f2f4] dark:divide-[#202328]">
                {useCases.map((uc, idx) => (
                  <li
                    key={uc.label}
                    className="flex items-baseline gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <span className="w-6 shrink-0 font-mono text-[11.5px] text-[#9ca3af] tabular-nums dark:text-[#6b7280]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {uc.href ? (
                      <Link
                        href={uc.href}
                        className="group flex min-w-0 flex-1 items-baseline justify-between gap-3 text-[14px] leading-6 break-words text-[#111827] transition-colors hover:text-[#15803d] dark:text-[#f3f4f6] dark:hover:text-emerald-400"
                      >
                        <span className="group-hover:underline">
                          {uc.label}
                        </span>
                        <ArrowUpRightIcon
                          size={13}
                          className="shrink-0 translate-y-[1px] text-[#9ca3af] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#15803d] dark:text-[#6b7280] dark:group-hover:text-emerald-400"
                        />
                      </Link>
                    ) : (
                      <span className="min-w-0 flex-1 text-[14px] leading-6 break-words text-[#374151] dark:text-[#d1d5db]">
                        {uc.label}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* 4. Quick Start */}
          {quickStart?.command && (
            <div className="py-7">
              <SectionHeading id="quick-start" title="Quick start" />
              <CodeSnippetCard
                code={quickStart.command}
                language={quickStart.language || "bash"}
                copyLabel="Copy quick start command"
              />
            </div>
          )}

          {/* 5. Strengths & Trade-offs */}
          {(strengths.length > 0 || tradeOffs.length > 0) && (
            <div className="py-7">
              <SectionHeading
                id="strengths-and-trade-offs"
                title="Strengths and trade-offs"
              />
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                {strengths.length > 0 && (
                  <div>
                    <h3 className="mb-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#15803d] dark:text-emerald-400">
                      Strengths
                    </h3>
                    <ul className="space-y-3">
                      {strengths.map((item) => (
                        <li
                          key={item.title}
                          className="flex items-baseline gap-2.5 text-[14px] leading-6 text-[#4b5563] dark:text-[#9ca3af]"
                        >
                          <span
                            aria-hidden="true"
                            className="w-3 shrink-0 font-mono text-[13px] font-semibold text-[#15803d] dark:text-emerald-400"
                          >
                            +
                          </span>
                          <span className="min-w-0">
                            <span className="font-medium text-[#111827] dark:text-[#f3f4f6]">
                              {item.title}
                            </span>{" "}
                            — {item.description}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {tradeOffs.length > 0 && (
                  <div>
                    <h3 className="mb-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
                      Trade-offs
                    </h3>
                    <ul className="space-y-3">
                      {tradeOffs.map((item) => (
                        <li
                          key={item.title}
                          className="flex items-baseline gap-2.5 text-[14px] leading-6 text-[#4b5563] dark:text-[#9ca3af]"
                        >
                          <span
                            aria-hidden="true"
                            className="w-3 shrink-0 font-mono text-[13px] font-semibold text-[#9ca3af] dark:text-[#6b7280]"
                          >
                            –
                          </span>
                          <span className="min-w-0">
                            <span className="font-medium text-[#111827] dark:text-[#f3f4f6]">
                              {item.title}
                            </span>{" "}
                            — {item.description}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6. Self-host Guide */}
          {selfHostSteps.length > 0 && (
            <div className="py-7">
              <SectionHeading
                id="how-to-self-host"
                title={`How to self-host ${repoName}`}
              />
              <ol className="divide-y divide-[#f0f2f4] dark:divide-[#202328]">
                {selfHostSteps.map((step) => (
                  <li key={step.step_number} className="py-5 first:pt-0 last:pb-0">
                    <div className="flex items-baseline gap-4">
                      <span className="w-6 shrink-0 font-mono text-[11.5px] text-[#9ca3af] tabular-nums dark:text-[#6b7280]">
                        {step.step_number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[14.5px] font-medium leading-6 text-[#111827] dark:text-[#f3f4f6]">
                          {step.title}
                        </div>
                        <p className="mt-1 text-[14px] leading-6 text-[#4b5563] dark:text-[#9ca3af]">
                          {step.description}
                        </p>
                        {step.code_snippet && (
                          <CodeSnippetCard
                            code={step.code_snippet}
                            language="bash"
                            copyLabel={`Copy step ${step.step_number} command`}
                            className="mt-3.5"
                          />
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* 7. Grouped Tech Stack */}
          {techGroups.length > 0 && (
            <div className="py-7">
              <SectionHeading id="tech-stack" title="Tech stack" />
              <dl className="divide-y divide-[#f0f2f4] dark:divide-[#202328]">
                {techGroups.map((group) => (
                  <div
                    key={group.label}
                    className="grid grid-cols-1 gap-2 py-3.5 first:pt-0 last:pb-0 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center sm:gap-6"
                  >
                    <dt className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
                      {group.label}
                    </dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {group.items.map((badge) => (
                        <span
                          key={`${group.label}-${badge}`}
                          className="rounded-md bg-[#f4f5f6] px-2.5 py-1 font-mono text-[11.5px] text-[#374151] dark:bg-[#0f1112] dark:text-[#d1d5db]"
                        >
                          {badge}
                        </span>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
