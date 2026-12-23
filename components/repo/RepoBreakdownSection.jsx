"use client";

import { useState } from "react";
import { ChevronDownIcon } from "@/components/Icons";
import CodeSnippetCard from "@/components/repo/CodeSnippetCard";

function BreakdownSectionHeader({ id, eyebrow, title }) {
  return (
    <div id={id} className="scroll-mt-24">
      <div className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#6b7280] dark:text-[#9ca3af]">
        {eyebrow}
      </div>
      <h3 className="group mt-1 flex items-center gap-2 text-lg font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
        <span>{title}</span>
        <a
          href={`#${id}`}
          aria-label={`Anchor link to ${title}`}
          className="font-mono text-sm font-normal text-[#9ca3af] opacity-60 transition-opacity hover:text-[#15803d] hover:opacity-100 group-hover:opacity-100 dark:text-[#6b7280] dark:hover:text-emerald-400"
        >
          #
        </a>
      </h3>
    </div>
  );
}

export default function RepoBreakdownSection({
  breakdown,
  repoName,
  defaultExpanded = false,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [openFaqIndices, setOpenFaqIndices] = useState(() => new Set([0]));

  if (!breakdown) return null;

  const whoItsFor = breakdown.who_its_for || [];
  const problem = breakdown.problem || [];
  const howItSolves = breakdown.how_it_solves || [];
  const strengths = breakdown.strengths_and_tradeoffs?.strengths || [];
  const tradeOffs = breakdown.strengths_and_tradeoffs?.trade_offs || [];
  const vsDimensions = breakdown.vs_alternatives?.dimensions || [];
  const quickStart = breakdown.quick_start;
  const selfHost = breakdown.self_host_guide;
  const selfHostSteps = selfHost?.steps || [];
  const techStack = breakdown.tech_stack || {};
  const faqItems = breakdown.faq || [];

  const techGroups = [
    { label: "Languages", items: techStack.languages || [] },
    { label: "Frameworks", items: techStack.frameworks || [] },
    { label: "Databases", items: techStack.databases || [] },
    { label: "Tooling", items: techStack.tooling || [] },
  ].filter((g) => g.items.length > 0);

  const toggleFaq = (idx) => {
    setOpenFaqIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  return (
    <section
      aria-label="Full breakdown"
      className="min-w-0 rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b]"
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#f9fafb] dark:hover:bg-[#1c1f23]"
      >
        <div className="min-w-0">
          <div className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
            {expanded ? "Hide the full breakdown" : "Read the full breakdown"}
          </div>
          <p className="mt-0.5 text-xs text-[#6b7280] dark:text-[#9ca3af]">
            Who it is for, how it works, trade-offs, self-hosting, quick start, and FAQ
          </p>
        </div>

        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#f4f5f6] text-[#4b5563] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af]">
          <ChevronDownIcon
            size={13}
            className={`transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {expanded && (
        <div className="space-y-9 border-t border-[#e5e7eb] px-5 py-6 sm:px-6 dark:border-[#26292e]">
          {/* 1. Who It's For */}
          {whoItsFor.length > 0 && (
            <div className="space-y-4">
              <BreakdownSectionHeader
                id="who-its-for"
                eyebrow="who it's for"
                title={`Who ${repoName} is for`}
              />
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {whoItsFor.map((persona) => (
                  <div
                    key={persona.title}
                    className="flex flex-col justify-between rounded-xl border border-[#e5e7eb] bg-[#f9fafb]/60 p-4 dark:border-[#26292e] dark:bg-[#111315]"
                  >
                    <div>
                      <h4 className="text-sm font-semibold leading-snug text-[#111827] dark:text-[#f3f4f6]">
                        {persona.title}
                      </h4>
                      <p className="mt-2 text-xs leading-relaxed text-[#4b5563] dark:text-[#9ca3af]">
                        {persona.description}
                      </p>
                    </div>
                    <div className="mt-3 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs leading-relaxed text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200">
                      <span className="font-semibold">Skip if: </span>
                      <span>{persona.skip_if}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. The Problem It Solves */}
          {problem.length > 0 && (
            <div className="space-y-3 border-t border-[#e5e7eb] pt-8 dark:border-[#26292e]">
              <BreakdownSectionHeader
                id="the-problem"
                eyebrow="the problem"
                title="The problem it solves"
              />
              <div className="max-w-[68ch] space-y-3 text-sm leading-6 text-[#374151] dark:text-[#d1d5db]">
                {problem.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
            </div>
          )}

          {/* 3. How It Solves It */}
          {howItSolves.length > 0 && (
            <div className="space-y-4 border-t border-[#e5e7eb] pt-8 dark:border-[#26292e]">
              <BreakdownSectionHeader
                id="how-it-solves-it"
                eyebrow="how it solves it"
                title="How it solves it"
              />
              <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
                {howItSolves.map((pillar) => (
                  <div
                    key={pillar.title}
                    className="border-t border-[#e5e7eb] pt-3 dark:border-[#26292e]"
                  >
                    <h4 className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
                      {pillar.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4b5563] dark:text-[#9ca3af]">
                      {pillar.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Strengths & Trade-offs */}
          {(strengths.length > 0 || tradeOffs.length > 0) && (
            <div className="space-y-4 border-t border-[#e5e7eb] pt-8 dark:border-[#26292e]">
              <BreakdownSectionHeader
                id="strengths-and-trade-offs"
                eyebrow="strengths · trade-offs"
                title="Strengths and trade-offs"
              />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {strengths.length > 0 && (
                  <div className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb]/60 p-4 dark:border-[#26292e] dark:bg-[#111315]">
                    <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#15803d] dark:text-emerald-400">
                      Strengths (+)
                    </div>
                    <ul className="mt-3 space-y-3">
                      {strengths.map((item) => (
                        <li key={item.title} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#eef7f1] font-mono text-[11px] font-bold text-[#15803d] dark:bg-[#18281f] dark:text-emerald-400"
                          >
                            +
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
                              {item.title}
                            </div>
                            <p className="mt-0.5 text-xs leading-relaxed text-[#4b5563] dark:text-[#9ca3af]">
                              {item.description}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {tradeOffs.length > 0 && (
                  <div className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb]/60 p-4 dark:border-[#26292e] dark:bg-[#111315]">
                    <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-400">
                      Trade-offs (-)
                    </div>
                    <ul className="mt-3 space-y-3">
                      {tradeOffs.map((item) => (
                        <li key={item.title} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-50 font-mono text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                          >
                            -
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]">
                              {item.title}
                            </div>
                            <p className="mt-0.5 text-xs leading-relaxed text-[#4b5563] dark:text-[#9ca3af]">
                              {item.description}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. Vs Alternatives */}
          {vsDimensions.length > 0 && (
            <div className="space-y-4 border-t border-[#e5e7eb] pt-8 dark:border-[#26292e]">
              <BreakdownSectionHeader
                id="vs-alternatives"
                eyebrow="versus alternatives"
                title={breakdown.vs_alternatives?.heading || `${repoName} vs alternatives`}
              />
              <div className="overflow-hidden rounded-xl border border-[#e5e7eb] dark:border-[#26292e]">
                <div className="hidden grid-cols-[180px_1fr_1fr] border-b border-[#e5e7eb] bg-[#f9fafb] px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#6b7280] md:grid dark:border-[#26292e] dark:bg-[#111315] dark:text-[#9ca3af]">
                  <div>Dimension</div>
                  <div>Hosted Cloud</div>
                  <div className="text-[#15803d] dark:text-emerald-400">
                    Self-Hosted ({repoName})
                  </div>
                </div>
                <div className="divide-y divide-[#e5e7eb] dark:divide-[#26292e]">
                  {vsDimensions.map((dim) => (
                    <div
                      key={dim.title}
                      className="grid grid-cols-1 gap-2 px-4 py-3 text-xs md:grid-cols-[180px_1fr_1fr] md:gap-4"
                    >
                      <div className="font-semibold text-[#111827] dark:text-[#f3f4f6]">
                        {dim.title}
                      </div>
                      <div className="text-[#6b7280] dark:text-[#9ca3af]">
                        <span className="font-medium text-[#4b5563] md:hidden dark:text-[#d1d5db]">
                          Hosted:{" "}
                        </span>
                        {dim.hosted_approach}
                      </div>
                      <div className="text-[#111827] dark:text-[#e5e7eb]">
                        <span className="font-medium text-[#15803d] md:hidden dark:text-emerald-400">
                          Self-Hosted:{" "}
                        </span>
                        {dim.self_hosted_approach}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. Install / Quick Start */}
          {quickStart?.command && (
            <div className="space-y-3 border-t border-[#e5e7eb] pt-8 dark:border-[#26292e]">
              <BreakdownSectionHeader
                id="quick-start"
                eyebrow="install · quick start"
                title="Quick start"
              />
              {quickStart.intro && (
                <p className="text-sm text-[#4b5563] dark:text-[#9ca3af]">
                  {quickStart.intro}
                </p>
              )}
              <CodeSnippetCard
                code={quickStart.command}
                language={quickStart.language || "bash"}
                copyLabel="Copy quick start command"
              />
            </div>
          )}

          {/* 7. How to Self-Host */}
          {selfHostSteps.length > 0 && (
            <div className="space-y-4 border-t border-[#e5e7eb] pt-8 dark:border-[#26292e]">
              <BreakdownSectionHeader
                id="how-to-self-host"
                eyebrow="guide · self-host"
                title={`How to self-host ${repoName}`}
              />
              {selfHost.intro && (
                <p className="text-sm text-[#4b5563] dark:text-[#9ca3af]">
                  {selfHost.intro}
                </p>
              )}

              {selfHost.prerequisites?.length > 0 && (
                <div className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb]/60 p-4 dark:border-[#26292e] dark:bg-[#111315]">
                  <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#6b7280] dark:text-[#9ca3af]">
                    Prerequisites
                  </div>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#374151] dark:text-[#d1d5db]">
                    {selfHost.prerequisites.map((req, idx) => (
                      <li key={idx}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}

              <ol className="space-y-4">
                {selfHostSteps.map((step) => (
                  <li
                    key={step.step_number}
                    className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb]/40 p-4 dark:border-[#26292e] dark:bg-[#111315]/70"
                  >
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs font-semibold text-[#15803d] tabular-nums dark:text-emerald-400">
                        {step.step_number}
                      </span>
                      <h4 className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
                        {step.title}
                      </h4>
                    </div>
                    <p className="mt-1.5 pl-7 text-xs leading-relaxed text-[#4b5563] dark:text-[#9ca3af]">
                      {step.description}
                    </p>
                    {step.code_snippet && (
                      <div className="mt-3 pl-0 sm:pl-7">
                        <CodeSnippetCard
                          code={step.code_snippet}
                          language="bash"
                          copyLabel={`Copy step ${step.step_number} command`}
                        />
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* 8. Tech Stack Detected from GitHub */}
          {techGroups.length > 0 && (
            <div className="space-y-4 border-t border-[#e5e7eb] pt-8 dark:border-[#26292e]">
              <BreakdownSectionHeader
                id="tech-stack"
                eyebrow="tech stack · detected from GitHub"
                title="What it's built on"
              />
              <div className="grid grid-cols-1 divide-y divide-[#e5e7eb] overflow-hidden rounded-xl border border-[#e5e7eb] sm:grid-cols-2 sm:divide-x sm:divide-y-0 dark:divide-[#26292e] dark:border-[#26292e]">
                {techGroups.map((group, idx) => (
                  <div
                    key={group.label}
                    className={`p-4 ${
                      idx >= 2
                        ? "sm:border-t sm:border-[#e5e7eb] sm:dark:border-[#26292e]"
                        : ""
                    }`}
                  >
                    <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6b7280] dark:text-[#9ca3af]">
                      {group.label}
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {group.items.map((badge) => (
                        <span
                          key={badge}
                          className="rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#e5e7eb]"
                        >
                          {badge}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 9. Frequently Asked Questions */}
          {faqItems.length > 0 && (
            <div className="space-y-4 border-t border-[#e5e7eb] pt-8 dark:border-[#26292e]">
              <BreakdownSectionHeader
                id="faq"
                eyebrow="frequently asked"
                title="FAQ"
              />
              <div className="divide-y divide-[#e5e7eb] overflow-hidden rounded-xl border border-[#e5e7eb] dark:divide-[#26292e] dark:border-[#26292e]">
                {faqItems.map((item, idx) => {
                  const isOpen = openFaqIndices.has(idx);
                  return (
                    <div key={item.question}>
                      <button
                        type="button"
                        onClick={() => toggleFaq(idx)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-xs font-semibold text-[#111827] transition-colors hover:bg-[#f9fafb] dark:text-[#f3f4f6] dark:hover:bg-[#1c1f23]"
                      >
                        <span>{item.question}</span>
                        <ChevronDownIcon
                          size={13}
                          className={`shrink-0 text-[#6b7280] transition-transform ${isOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-[#e5e7eb]/60 bg-[#f9fafb]/50 px-4 py-3 text-xs leading-relaxed text-[#4b5563] dark:border-[#26292e]/60 dark:bg-[#111315]/50 dark:text-[#9ca3af]">
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
