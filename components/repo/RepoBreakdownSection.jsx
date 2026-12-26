"use client";

import { useId, useRef, useState } from "react";
import Button from "@/components/Button";
import {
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
      className="group mb-4 scroll-mt-24 flex items-center gap-2 text-lg font-semibold leading-snug tracking-[-0.015em] text-[#111827] dark:text-[#f3f4f6]"
    >
      <span>{title}</span>
      <a
        href={`#${id}`}
        aria-label={`Direct link to ${title} section`}
        className="rounded px-1 font-mono text-sm font-normal text-[#4b5563] opacity-0 transition-opacity duration-150 hover:text-[#15803d] focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/40 group-hover:opacity-100 dark:text-[#9ca3af] dark:hover:text-emerald-400"
      >
        <span aria-hidden="true">#</span>
      </a>
    </h2>
  );
}

function QuickStartTabs({ methods, repoName }) {
  const baseId = useId();
  const tabRefs = useRef([]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!methods || methods.length === 0) return null;

  const safeIndex = selectedIndex < methods.length ? selectedIndex : 0;
  const activeMethod = methods[safeIndex];
  const hasMultipleTabs = methods.length > 1;

  const handleKeyDown = (event, index) => {
    const last = methods.length - 1;
    let next = null;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;

    if (next !== null) {
      event.preventDefault();
      setSelectedIndex(next);
      tabRefs.current[next]?.focus();
    }
  };

  return (
    <div>
      {hasMultipleTabs && (
        <div
          role="tablist"
          aria-label={`Quick start methods for ${repoName}`}
          className="mb-4 flex flex-wrap gap-1.5 border-b border-[#e5e7eb] pb-3 dark:border-[#26292e]"
        >
          {methods.map((method, idx) => {
            const isSelected = idx === safeIndex;
            const tabId = `${baseId}-tab-${idx}`;
            const panelId = `${baseId}-panel-${idx}`;
            return (
              <Button
                key={method.id || `${method.label}-${idx}`}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={tabId}
                role="tab"
                variant="ghost"
                active={isSelected}
                aria-selected={isSelected}
                aria-controls={panelId}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setSelectedIndex(idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
              >
                {method.label}
              </Button>
            );
          })}
        </div>
      )}

      <div
        id={`${baseId}-panel-${safeIndex}`}
        role={hasMultipleTabs ? "tabpanel" : undefined}
        aria-labelledby={hasMultipleTabs ? `${baseId}-tab-${safeIndex}` : undefined}
        tabIndex={hasMultipleTabs ? 0 : undefined}
        className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/40"
      >
        {activeMethod.sourceLabel && (
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-[#4b5563] dark:text-[#9ca3af]">
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${
                activeMethod.source === "readme"
                  ? "border-[#15803d]/30 bg-[#eef7f1] text-[#15803d] dark:border-emerald-700 dark:bg-[#18281f] dark:text-emerald-300"
                  : "border-[#d1d5db] bg-[#f4f5f6] text-[#374151] dark:border-[#374151] dark:bg-[#0f1112] dark:text-[#d1d5db]"
              }`}
            >
              {activeMethod.sourceLabel}
            </span>
            {activeMethod.intro && <span>{activeMethod.intro}</span>}
          </div>
        )}

        <ol className="list-decimal space-y-5 pl-5 text-sm text-[#111827] marker:font-mono marker:text-xs marker:text-[#4b5563] dark:text-[#f3f4f6] dark:marker:text-[#9ca3af]">
          {(activeMethod.steps || []).map((step, stepIdx) => (
            <li key={`${activeMethod.id || "m"}-step-${stepIdx}`} className="pl-1">
              <h3 className="text-sm font-semibold leading-6 text-[#111827] dark:text-[#f3f4f6]">
                {step.title}
              </h3>
              {step.description && (
                <p className="mt-1 text-xs leading-5 text-[#4b5563] dark:text-[#9ca3af]">
                  {step.description}
                </p>
              )}
              {step.command && (
                <CodeSnippetCard
                  code={step.command}
                  language={step.language || "bash"}
                  label={`${step.title} for ${repoName}`}
                  copyLabel={`Copy ${step.title.toLowerCase()} command for ${repoName}`}
                  className="mt-2.5"
                />
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export default function RepoBreakdownSection({
  keyFacts = [],
  overview,
  useCases = [],
  quickStartGuide,
  techStack,
  faq = [],
  sources = null,
  repoName,
  isLoadingSignals = false,
  defaultExpanded = false,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (!overview && keyFacts.length === 0) return null;

  const techGroups = [
    { label: "Languages", items: techStack?.languages || [] },
    { label: "Build & tooling", items: techStack?.build_tooling || [] },
    { label: "Targets & runtimes", items: techStack?.targets_runtimes || [] },
    { label: "Dependencies", items: techStack?.dependencies || [] },
  ].filter((g) => g.items.length > 0);

  const overviewRows = [
    {
      label: "Audience",
      value: overview?.audience || overview?.who_is_it_for,
      icon: (
        <UsersIcon
          size={15}
          className="text-[#4b5563] dark:text-[#9ca3af]"
        />
      ),
    },
    {
      label: "Problem",
      value: overview?.problem,
      icon: (
        <BulbIcon size={15} className="text-[#4b5563] dark:text-[#9ca3af]" />
      ),
    },
    {
      label: "Solution",
      value: overview?.solution,
      icon: (
        <WrenchIcon
          size={15}
          className="text-[#4b5563] dark:text-[#9ca3af]"
        />
      ),
    },
    {
      label: "Differentiators",
      list:
        Array.isArray(overview?.differentiators) && overview.differentiators.length > 0
          ? overview.differentiators
          : null,
      value:
        !Array.isArray(overview?.differentiators) ||
        overview.differentiators.length === 0
          ? overview?.what_makes_it_unique
          : null,
      icon: (
        <SparkleIcon
          size={15}
          className="text-[#4b5563] dark:text-[#9ca3af]"
        />
      ),
    },
  ].filter((row) => Boolean(row.value || row.list?.length));

  const prerequisites = quickStartGuide?.prerequisites || [];
  const methods = quickStartGuide?.methods || [];

  const tocItems = [
    keyFacts.length > 0 && { id: "key-facts", label: "Key facts" },
    overviewRows.length > 0 && { id: "overview", label: "Overview" },
    useCases.length > 0 && { id: "use-cases", label: "Use cases" },
    methods.length > 0 && { id: "quick-start", label: "Quick start" },
    techGroups.length > 0 && { id: "tech-stack", label: "Tech stack" },
    faq.length > 0 && { id: "faq", label: "FAQ" },
  ].filter(Boolean);

  const sourceBadges = [];
  if (sources?.hasReadme) sourceBadges.push("README.md");
  if (sources?.manifests?.length) sourceBadges.push(...sources.manifests.slice(0, 3));
  if (sources?.workflows?.length) sourceBadges.push(`${sources.workflows.length} CI`);

  return (
    <section
      aria-label="Full breakdown"
      className="min-w-0 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]"
    >
      {/* Expand / Collapse Trigger Bar */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-4 rounded-xl px-5 py-4 text-left font-sans text-xs font-medium transition-colors hover:bg-[#f9fafb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/40 dark:hover:bg-[#1c1f23]"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
              {expanded ? "Hide the full breakdown" : "Read the full breakdown"}
            </span>
            {isLoadingSignals ? (
              <span className="rounded border border-[#e5e7eb] bg-[#f4f5f6] px-1.5 py-0.5 font-mono text-[10px] font-normal text-[#4b5563] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
                Analyzing repo files…
              </span>
            ) : (
              sourceBadges.length > 0 && (
                <span className="rounded border border-[#e5e7eb] bg-[#f4f5f6] px-1.5 py-0.5 font-mono text-[10px] font-normal text-[#4b5563] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
                  {sourceBadges.slice(0, 3).join(" · ")}
                </span>
              )
            )}
          </div>
          <p className="mt-0.5 text-xs font-normal text-[#4b5563] dark:text-[#9ca3af]">
            Key facts, overview, use cases, quick start, tech stack, and FAQ
          </p>
        </div>

        <span
          aria-hidden="true"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#f4f5f6] text-[#4b5563] transition-colors dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]"
        >
          <ChevronDownIcon
            size={13}
            className={`transition-transform duration-150 ${expanded ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {expanded && (
        <div className="border-t border-[#e5e7eb] px-5 py-6 sm:px-6 dark:border-[#26292e]">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-[156px_minmax(0,1fr)]">
            {/* Sticky On-This-Page TOC */}
            {tocItems.length > 0 && (
              <nav
                aria-label="On this page"
                className="md:sticky md:top-20 md:self-start"
              >
                <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#4b5563] dark:text-[#9ca3af]">
                  On this page
                </p>
                <ul className="flex flex-wrap gap-1.5 md:flex-col md:gap-0.5">
                  {tocItems.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="inline-flex rounded-md px-2 py-1 text-xs font-medium text-[#374151] transition-colors hover:bg-[#f4f5f6] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/40 md:flex md:w-full dark:text-[#d1d5db] dark:hover:bg-[#1f2226] dark:hover:text-[#f3f4f6]"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {/* Main Sections */}
            <div className="min-w-0 divide-y divide-[#e5e7eb] dark:divide-[#26292e]">
              {/* 1. Key Facts (<dl>) */}
              {keyFacts.length > 0 && (
                <section aria-labelledby="key-facts" className="pb-6">
                  <SectionHeading id="key-facts" title="Key facts" />
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                    {keyFacts.map((fact) => (
                      <div
                        key={fact.label}
                        className="rounded-lg border border-[#e5e7eb] bg-[#f9fafb] px-3 py-2.5 dark:border-[#26292e] dark:bg-[#111315]"
                      >
                        <dt className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#4b5563] dark:text-[#9ca3af]">
                          {fact.label}
                        </dt>
                        <dd className="mt-1 break-words text-xs font-semibold text-[#111827] tabular-nums dark:text-[#f3f4f6]">
                          {fact.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              {/* 2. Overview */}
              {overviewRows.length > 0 && (
                <section aria-labelledby="overview" className="py-6">
                  <SectionHeading id="overview" title="Overview" />
                  <dl className="divide-y divide-[#f0f2f4] dark:divide-[#202328]">
                    {overviewRows.map((row) => (
                      <div
                        key={row.label}
                        className="grid grid-cols-1 gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-5"
                      >
                        <dt className="flex items-start gap-2 pt-0.5 text-[13px] font-medium text-[#111827] dark:text-[#f3f4f6]">
                          <span className="mt-0.5 shrink-0" aria-hidden="true">
                            {row.icon}
                          </span>
                          <span>{row.label}</span>
                        </dt>
                        <dd className="min-w-0 text-sm leading-6 break-words text-pretty text-[#374151] dark:text-[#d1d5db]">
                          {row.list ? (
                            <ul className="list-disc space-y-1.5 pl-4">
                              {row.list.map((point) => (
                                <li key={point}>{point}</li>
                              ))}
                            </ul>
                          ) : (
                            <p>{row.value}</p>
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              {/* 3. Use Cases (<ul> — title + 1-sentence description) */}
              {useCases.length > 0 && (
                <section aria-labelledby="use-cases" className="py-6">
                  <SectionHeading id="use-cases" title="Use cases" />
                  <ul className="space-y-3">
                    {useCases.map((uc) => (
                      <li
                        key={uc.title || uc.label}
                        className="rounded-lg border border-[#e5e7eb] bg-[#f9fafb] px-4 py-3 dark:border-[#26292e] dark:bg-[#111315]"
                      >
                        <h3 className="text-sm font-semibold leading-snug text-[#111827] dark:text-[#f3f4f6]">
                          {uc.title || uc.label}
                        </h3>
                        {uc.description && (
                          <p className="mt-1 text-xs leading-5 text-[#4b5563] dark:text-[#9ca3af]">
                            {uc.description}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* 4. Quick Start (Prerequisites <ul> + Tabbed Methods + <ol> steps) */}
              {methods.length > 0 && (
                <section aria-labelledby="quick-start" className="py-6">
                  <SectionHeading id="quick-start" title="Quick start" />

                  {prerequisites.length > 0 && (
                    <div className="mb-5 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] px-4 py-3 dark:border-[#26292e] dark:bg-[#111315]">
                      <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#4b5563] dark:text-[#9ca3af]">
                        Prerequisites
                      </h3>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-5 text-[#374151] dark:text-[#d1d5db]">
                        {prerequisites.map((req) => (
                          <li key={req}>{req}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <QuickStartTabs methods={methods} repoName={repoName} />
                </section>
              )}

              {/* 5. Tech Stack (<dl>) */}
              {techGroups.length > 0 && (
                <section aria-labelledby="tech-stack" className="py-6">
                  <SectionHeading id="tech-stack" title="Tech stack" />
                  <dl className="divide-y divide-[#f0f2f4] dark:divide-[#202328]">
                    {techGroups.map((group) => (
                      <div
                        key={group.label}
                        className="grid grid-cols-1 gap-2 py-3.5 first:pt-0 last:pb-0 sm:grid-cols-[150px_minmax(0,1fr)] sm:items-start sm:gap-5"
                      >
                        <dt className="pt-1 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#4b5563] dark:text-[#9ca3af]">
                          {group.label}
                        </dt>
                        <dd className="flex flex-wrap gap-1.5">
                          {group.items.map((badge) => (
                            <span
                              key={`${group.label}-${badge}`}
                              className="rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-2.5 py-1 font-mono text-[11.5px] text-[#1f2937] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#e5e7eb]"
                            >
                              {badge}
                            </span>
                          ))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              {/* 6. FAQ (native <details>/<summary>) */}
              {faq.length > 0 && (
                <section aria-labelledby="faq" className="pt-6">
                  <SectionHeading id="faq" title={`${repoName} FAQ`} />
                  <div className="divide-y divide-[#e5e7eb] rounded-lg border border-[#e5e7eb] dark:divide-[#26292e] dark:border-[#26292e]">
                    {faq.map((item) => (
                      <details key={item.question} className="group">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-medium leading-6 text-[#111827] transition-colors hover:bg-[#f9fafb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#15803d]/40 [&::-webkit-details-marker]:hidden dark:text-[#f3f4f6] dark:hover:bg-[#1c1f23]">
                          <span>{item.question}</span>
                          <span
                            aria-hidden="true"
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#f4f5f6] text-[#4b5563] transition-transform duration-150 group-open:rotate-180 dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]"
                          >
                            <ChevronDownIcon size={12} />
                          </span>
                        </summary>
                        <div className="px-4 pb-4 text-sm leading-6 text-[#374151] dark:text-[#d1d5db]">
                          <p>{item.answer}</p>
                        </div>
                      </details>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
