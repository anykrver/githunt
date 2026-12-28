"use client";

import { useId, useRef, useState } from "react";
import {
  BulbIcon,
  CheckIcon,
  ChevronDownIcon,
  LayersIcon,
  MessageCircleIcon,
  TerminalIcon,
  UsersIcon,
  WrenchIcon,
} from "@/components/Icons";
import CodeSnippetCard from "@/components/repo/CodeSnippetCard";

function SectionHeading({ id, title, eyebrow, Icon }) {
  return (
    <>
      {eyebrow && (
        <div className="mb-2 inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
          {Icon && (
            <Icon
              size={13}
              className="h-3.5 w-3.5 text-[#6b7280] dark:text-[#9ca3af]"
            />
          )}
          <span>{eyebrow}</span>
        </div>
      )}
      <h2
        id={id}
        className="mb-4 scroll-mt-28 text-[20px] font-semibold leading-tight tracking-[-0.02em] text-[#111827] sm:text-[22px] dark:text-[#f3f4f6]"
      >
        {title}
        <a
          href={`#${id}`}
          aria-label={`Direct link to ${title} section`}
          className="ml-2 rounded px-0.5 font-mono text-sm font-normal text-[#4b5563] opacity-0 transition-opacity duration-200 hover:text-[#15803d] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] group-hover/section:opacity-100 dark:text-[#9ca3af] dark:hover:text-emerald-400 dark:focus-visible:outline-emerald-400"
        >
          <span aria-hidden="true">#</span>
        </a>
      </h2>
    </>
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
  const steps = activeMethod.steps || [];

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
          className="mb-4 flex flex-wrap gap-1 border-b border-[#e5e7eb] pb-2 dark:border-[#26292e]"
        >
          {methods.map((method, idx) => {
            const isSelected = idx === safeIndex;
            const tabId = `${baseId}-tab-${idx}`;
            const panelId = `${baseId}-panel-${idx}`;
            return (
              <button
                key={method.id || `${method.label}-${idx}`}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                id={tabId}
                role="tab"
                aria-selected={isSelected}
                aria-controls={panelId}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setSelectedIndex(idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`inline-flex h-8 shrink-0 items-center rounded-md px-3 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:focus-visible:outline-emerald-400 ${
                  isSelected
                    ? "bg-[#eef7f1] text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400"
                    : "text-[#4b5563] hover:bg-[#f4f5f6] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:bg-[#1f2226] dark:hover:text-[#f3f4f6]"
                }`}
              >
                {method.label}
              </button>
            );
          })}
        </div>
      )}

      <div
        id={`${baseId}-panel-${safeIndex}`}
        role={hasMultipleTabs ? "tabpanel" : undefined}
        aria-labelledby={hasMultipleTabs ? `${baseId}-tab-${safeIndex}` : undefined}
        tabIndex={hasMultipleTabs ? 0 : undefined}
        className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:focus-visible:outline-emerald-400"
      >
        {(activeMethod.sourceLabel || activeMethod.intro) && (
          <p className="mb-4 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[13px] leading-normal text-[#6b7280] dark:text-[#9ca3af]">
            {activeMethod.sourceLabel && (
              <span className="font-mono text-[12px] text-[#15803d] dark:text-emerald-400">
                {activeMethod.sourceLabel}
              </span>
            )}
            {activeMethod.intro && (
              <span className="text-[#4b5563] dark:text-[#d1d5db]">
                {activeMethod.sourceLabel ? `· ${activeMethod.intro}` : activeMethod.intro}
              </span>
            )}
          </p>
        )}

        <ol
          className={`space-y-5 text-[14px] text-[#111827] dark:text-[#f3f4f6] ${
            steps.length > 1
              ? "list-decimal pl-5 marker:font-mono marker:text-[12px] marker:text-[#6b7280] dark:marker:text-[#9ca3af]"
              : "list-none pl-0"
          }`}
        >
          {steps.map((step, stepIdx) => (
            <li
              key={`${activeMethod.id || "m"}-step-${stepIdx}`}
              className={steps.length > 1 ? "pl-1" : ""}
            >
              <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#111827] dark:text-[#f3f4f6]">
                {step.title}
              </h3>
              {step.description && (
                <p className="mt-1 text-[14px] leading-6 text-[#4b5563] dark:text-[#9ca3af]">
                  {step.description}
                </p>
              )}
              {step.command && (
                <CodeSnippetCard
                  code={step.command}
                  language={step.language || "bash"}
                  label={`${step.title} for ${repoName}`}
                  copyLabel={`Copy ${step.title.toLowerCase()} command for ${repoName}`}
                  className="mt-3"
                />
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

const OVERVIEW_ICON_SLOT =
  "flex h-4 w-4 shrink-0 items-center justify-center text-[#4b5563] dark:text-[#9ca3af]";

export default function RepoBreakdownSection({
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
      Icon: UsersIcon,
    },
    {
      label: "Problem",
      value: overview?.problem,
      Icon: BulbIcon,
    },
    {
      label: "Solution",
      value: overview?.solution,
      Icon: WrenchIcon,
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
      Icon: CheckIcon,
    },
  ].filter((row) => Boolean(row.value || row.list?.length));

  const prerequisites = quickStartGuide?.prerequisites || [];
  const methods = quickStartGuide?.methods || [];

  const tocItems = [
    overviewRows.length > 0 && { id: "overview", label: "Overview" },
    useCases.length > 0 && { id: "use-cases", label: "Use cases" },
    methods.length > 0 && { id: "quick-start", label: "Quick start" },
    techGroups.length > 0 && { id: "tech-stack", label: "Tech stack" },
    faq.length > 0 && { id: "faq", label: "FAQ" },
  ].filter(Boolean);

  if (tocItems.length === 0) return null;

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
        className="flex w-full items-center justify-between gap-4 rounded-xl px-5 py-4 text-left font-sans text-xs font-medium transition-colors hover:bg-[#f9fafb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:hover:bg-[#1c1f23] dark:focus-visible:outline-emerald-400"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#111827] dark:text-[#f3f4f6]">
              {expanded ? "Hide the full breakdown" : "Read the full breakdown"}
            </span>
            {isLoadingSignals ? (
              <span className="font-mono text-[12px] font-normal leading-none text-[#6b7280] dark:text-[#9ca3af]">
                Analyzing repo files
              </span>
            ) : (
              sourceBadges.length > 0 && (
                <span className="font-mono text-[12px] font-normal leading-none text-[#6b7280] dark:text-[#9ca3af]">
                  {sourceBadges.slice(0, 3).join(" · ")}
                </span>
              )
            )}
          </div>
          <p className="mt-1 text-[13px] font-normal leading-normal text-[#6b7280] dark:text-[#9ca3af]">
            Overview, use cases, quick start, tech stack, and FAQ
          </p>
        </div>

        <span
          aria-hidden="true"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#4b5563] dark:text-[#9ca3af]"
        >
          <ChevronDownIcon
            size={16}
            className={`transition-transform duration-150 ${expanded ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {expanded && (
        <div className="min-w-0 border-t border-[#e5e7eb] dark:border-[#26292e]">
          {/* Sticky Horizontal On-This-Page TOC (preserves full reading width) */}
          {tocItems.length > 0 && (
            <nav
              aria-label="On this page"
              className="sticky top-14 z-10 flex flex-wrap items-center gap-1 border-b border-[#e5e7eb] bg-[#ffffff]/95 px-5 py-2 backdrop-blur-sm dark:border-[#26292e] dark:bg-[#17191b]/95"
            >
              <span className="mr-2 font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
                On this page
              </span>
              <ul className="flex flex-wrap items-center gap-1">
                {tocItems.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="inline-flex min-h-6 items-center rounded-md px-2 py-1 text-[13px] font-medium text-[#4b5563] transition-colors hover:bg-[#f4f5f6] hover:text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:text-[#d1d5db] dark:hover:bg-[#1f2226] dark:hover:text-[#f3f4f6] dark:focus-visible:outline-emerald-400"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {/* Main Sections (full-width, quiet hairlines instead of nested boxes) */}
          <div className="min-w-0 divide-y divide-[#e5e7eb] px-5 dark:divide-[#26292e]">
            {/* 1. Overview (<dl>) */}
            {overviewRows.length > 0 && (
              <section aria-labelledby="overview" className="group/section py-6">
                <SectionHeading
                  id="overview"
                  title="Overview"
                  eyebrow="summary"
                  Icon={BulbIcon}
                />
                <dl className="divide-y divide-[#f0f2f4] dark:divide-[#202328]">
                  {overviewRows.map(({ label, value, list, Icon }) => (
                    <div
                      key={label}
                      className="grid grid-cols-1 gap-1.5 py-3.5 first:pt-0 last:pb-0 sm:grid-cols-[156px_minmax(0,1fr)] sm:gap-6"
                    >
                      <dt className="flex items-center gap-2 self-start text-[13px] font-medium leading-6 text-[#374151] dark:text-[#d1d5db]">
                        <span className={OVERVIEW_ICON_SLOT} aria-hidden="true">
                          <Icon size={15} />
                        </span>
                        <span>{label}</span>
                      </dt>
                      <dd className="min-w-0 text-[14px] leading-6 break-words text-pretty text-[#4b5563] [overflow-wrap:anywhere] dark:text-[#9ca3af]">
                        {list ? (
                          <ul className="list-disc space-y-1.5 pl-4">
                            {list.map((point) => (
                              <li key={point}>{point}</li>
                            ))}
                          </ul>
                        ) : (
                          <p>{value}</p>
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {/* 2. Use Cases (<ul> — clean hairline rows) */}
            {useCases.length > 0 && (
              <section aria-labelledby="use-cases" className="group/section py-6">
                <SectionHeading
                  id="use-cases"
                  title="Use cases"
                  eyebrow="workflows"
                  Icon={WrenchIcon}
                />
                <ul className="divide-y divide-[#f0f2f4] dark:divide-[#202328]">
                  {useCases.map((uc) => (
                    <li
                      key={uc.title || uc.label}
                      className="py-3.5 first:pt-0 last:pb-0"
                    >
                      <h3 className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#111827] dark:text-[#f3f4f6]">
                        {uc.title || uc.label}
                      </h3>
                      {uc.description && (
                        <p className="mt-1 text-[14px] leading-6 text-[#4b5563] [overflow-wrap:anywhere] dark:text-[#9ca3af]">
                          {uc.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* 3. Quick Start (Prerequisites <ul> + Tabbed Methods + <ol> steps) */}
            {methods.length > 0 && (
              <section aria-labelledby="quick-start" className="group/section py-6">
                <SectionHeading
                  id="quick-start"
                  title="Quick start"
                  eyebrow="getting started"
                  Icon={TerminalIcon}
                />

                {prerequisites.length > 0 && (
                  <div className="mb-5 rounded-lg bg-[#f4f5f6] px-4 py-3.5 dark:bg-[#0f1112]">
                    <h3 className="font-mono text-[11px] font-medium uppercase leading-none tracking-[0.12em] text-[#4b5563] dark:text-[#9ca3af]">
                      Prerequisites
                    </h3>
                    <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-[14px] leading-6 text-[#4b5563] [overflow-wrap:anywhere] dark:text-[#9ca3af]">
                      {prerequisites.map((req) => (
                        <li key={req}>{req}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <QuickStartTabs methods={methods} repoName={repoName} />
              </section>
            )}

            {/* 4. Tech Stack (<dl>) */}
            {techGroups.length > 0 && (
              <section aria-labelledby="tech-stack" className="group/section py-6">
                <SectionHeading
                  id="tech-stack"
                  title="Tech stack"
                  eyebrow="under the hood"
                  Icon={LayersIcon}
                />
                <dl className="divide-y divide-[#f0f2f4] dark:divide-[#202328]">
                  {techGroups.map((group) => (
                    <div
                      key={group.label}
                      className="grid grid-cols-1 gap-2 py-3.5 first:pt-0 last:pb-0 sm:grid-cols-[156px_minmax(0,1fr)] sm:items-start sm:gap-6"
                    >
                      <dt className="pt-0.5 text-[13px] font-medium leading-6 text-[#374151] dark:text-[#d1d5db]">
                        {group.label}
                      </dt>
                      <dd className="flex min-w-0 flex-wrap gap-1.5">
                        {group.items.map((badge) => (
                          <span
                            key={`${group.label}-${badge}`}
                            className="max-w-full rounded-md bg-[#f4f5f6] px-2.5 py-1.5 font-mono text-[12px] leading-none text-[#1f2937] break-words [overflow-wrap:anywhere] dark:bg-[#0f1112] dark:text-[#e5e7eb]"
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

            {/* 5. FAQ (native <details>/<summary>, quiet hairlines) */}
            {faq.length > 0 && (
              <section aria-labelledby="faq" className="group/section py-6">
                <SectionHeading
                  id="faq"
                  title={`${repoName} FAQ`}
                  eyebrow="common questions"
                  Icon={MessageCircleIcon}
                />
                <div className="divide-y divide-[#f0f2f4] dark:divide-[#202328]">
                  {faq.map((item) => (
                    <details key={item.question} className="group">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded py-3.5 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#111827] transition-colors hover:text-[#15803d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] [&::-webkit-details-marker]:hidden dark:text-[#f3f4f6] dark:hover:text-emerald-400 dark:focus-visible:outline-emerald-400">
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          {item.question}
                        </span>
                        <ChevronDownIcon
                          size={16}
                          className="shrink-0 text-[#6b7280] transition-transform duration-150 group-open:rotate-180 dark:text-[#9ca3af]"
                        />
                      </summary>
                      <div className="pb-4 text-[14px] leading-6 text-[#4b5563] [overflow-wrap:anywhere] dark:text-[#9ca3af]">
                        <p>{item.answer}</p>
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
