import { buildEditorialTldr } from "./readmeTldr.js";
import {
  formatAreaLabel,
  formatNumber,
  formatSlugTitle,
  getActivityStatus,
  getInstallCommands,
  splitRepoName,
} from "./repos.js";

/**
 * @typedef {Object} RepoPersona
 * @property {string} title
 * @property {string} description
 * @property {string} skip_if
 *
 * @typedef {Object} RepoFeaturePillar
 * @property {string} title
 * @property {string} description
 *
 * @typedef {Object} RepoStrengthTradeoffItem
 * @property {string} title
 * @property {string} description
 *
 * @typedef {Object} RepoComparisonDimension
 * @property {string} title
 * @property {string} hosted_approach
 * @property {string} self_hosted_approach
 *
 * @typedef {Object} RepoQuickStart
 * @property {string} intro
 * @property {string} language
 * @property {string} command
 *
 * @typedef {Object} RepoSelfHostStep
 * @property {string} step_number
 * @property {string} title
 * @property {string} description
 * @property {string=} code_snippet
 *
 * @typedef {Object} RepoSelfHostGuide
 * @property {string} intro
 * @property {string[]} prerequisites
 * @property {RepoSelfHostStep[]} steps
 *
 * @typedef {Object} RepoTechStack
 * @property {string[]} languages
 * @property {string[]} frameworks
 * @property {string[]} databases
 * @property {string[]} tooling
 *
 * @typedef {Object} RepoFaqItem
 * @property {string} question
 * @property {string} answer
 *
 * @typedef {Object} RepoBreakdown
 * @property {string} tldr
 * @property {RepoPersona[]} who_its_for
 * @property {string[]} problem
 * @property {RepoFeaturePillar[]} how_it_solves
 * @property {{ strengths: RepoStrengthTradeoffItem[], trade_offs: RepoStrengthTradeoffItem[] }} strengths_and_tradeoffs
 * @property {{ heading: string, dimensions: RepoComparisonDimension[] }} vs_alternatives
 * @property {RepoQuickStart} quick_start
 * @property {RepoSelfHostGuide} self_host_guide
 * @property {RepoTechStack} tech_stack
 * @property {RepoFaqItem[]} faq
 *
 * @typedef {Object} RepoDescription
 * @property {{
 *   name: string,
 *   repo: string,
 *   tagline: string,
 *   alternativeTo: string[],
 *   stars: number,
 *   license: string | null,
 *   activityLabel: string,
 *   lastVerified: string | null,
 *   websiteUrl: string | null,
 *   githubUrl: string
 * }} header
 * @property {string} tldr
 * @property {RepoBreakdown} breakdown
 */

export const REPO_DESCRIPTION_JSON_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "RepoDescription",
  type: "object",
  required: [
    "tldr",
    "who_its_for",
    "problem",
    "how_it_solves",
    "strengths_and_tradeoffs",
    "vs_alternatives",
    "quick_start",
    "self_host_guide",
    "tech_stack",
    "faq",
  ],
  properties: {
    tldr: { type: "string", minLength: 1 },
    who_its_for: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        required: ["title", "description", "skip_if"],
        properties: {
          title: { type: "string", minLength: 1 },
          description: { type: "string", minLength: 1 },
          skip_if: { type: "string", minLength: 1 },
        },
      },
    },
    problem: {
      type: "array",
      minItems: 1,
      items: { type: "string", minLength: 1 },
    },
    how_it_solves: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        required: ["title", "description"],
        properties: {
          title: { type: "string", minLength: 1 },
          description: { type: "string", minLength: 1 },
        },
      },
    },
    strengths_and_tradeoffs: {
      type: "object",
      required: ["strengths", "trade_offs"],
      properties: {
        strengths: {
          type: "array",
          minItems: 1,
          items: {
            type: "object",
            required: ["title", "description"],
            properties: {
              title: { type: "string", minLength: 1 },
              description: { type: "string", minLength: 1 },
            },
          },
        },
        trade_offs: {
          type: "array",
          minItems: 1,
          items: {
            type: "object",
            required: ["title", "description"],
            properties: {
              title: { type: "string", minLength: 1 },
              description: { type: "string", minLength: 1 },
            },
          },
        },
      },
    },
    vs_alternatives: {
      type: "object",
      required: ["heading", "dimensions"],
      properties: {
        heading: { type: "string", minLength: 1 },
        dimensions: {
          type: "array",
          minItems: 1,
          items: {
            type: "object",
            required: ["title", "hosted_approach", "self_hosted_approach"],
            properties: {
              title: { type: "string", minLength: 1 },
              hosted_approach: { type: "string", minLength: 1 },
              self_hosted_approach: { type: "string", minLength: 1 },
            },
          },
        },
      },
    },
    quick_start: {
      type: "object",
      required: ["intro", "language", "command"],
      properties: {
        intro: { type: "string", minLength: 1 },
        language: { type: "string", minLength: 1 },
        command: { type: "string", minLength: 1 },
      },
    },
    self_host_guide: {
      type: "object",
      required: ["intro", "prerequisites", "steps"],
      properties: {
        intro: { type: "string", minLength: 1 },
        prerequisites: {
          type: "array",
          items: { type: "string", minLength: 1 },
        },
        steps: {
          type: "array",
          minItems: 1,
          items: {
            type: "object",
            required: ["step_number", "title", "description"],
            properties: {
              step_number: { type: "string", minLength: 1 },
              title: { type: "string", minLength: 1 },
              description: { type: "string", minLength: 1 },
              code_snippet: { type: "string" },
            },
          },
        },
      },
    },
    tech_stack: {
      type: "object",
      required: ["languages", "frameworks", "databases", "tooling"],
      properties: {
        languages: { type: "array", items: { type: "string" } },
        frameworks: { type: "array", items: { type: "string" } },
        databases: { type: "array", items: { type: "string" } },
        tooling: { type: "array", items: { type: "string" } },
      },
    },
    faq: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        required: ["question", "answer"],
        properties: {
          question: { type: "string", minLength: 1 },
          answer: { type: "string", minLength: 1 },
        },
      },
    },
  },
};

function isNonEmptyString(val) {
  return typeof val === "string" && val.trim().length > 0;
}

function toCleanStrings(val) {
  if (!Array.isArray(val)) return [];
  return val.map((item) => String(item || "").trim()).filter(Boolean);
}

/**
 * Validate a repo or breakdown object strictly against REPO_DESCRIPTION_JSON_SCHEMA.
 * Accepts either `{ breakdown: ... }` (full repo object) or a bare breakdown object.
 * @param {any} input
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateRepoDescription(input) {
  const errors = [];
  if (!input || typeof input !== "object") {
    return { valid: false, errors: ["Input must be an object."] };
  }

  const hasWrapper = "breakdown" in input || "repo" in input;
  const breakdown = hasWrapper ? input.breakdown : input;

  if (hasWrapper && "repo" in input) {
    if (!isNonEmptyString(input.repo)) {
      errors.push("header.repo must be a non-empty string.");
    }
    if (typeof input.stars !== "number" || !Number.isFinite(input.stars)) {
      errors.push("header.stars must be a finite number.");
    }
  }

  if (!breakdown || typeof breakdown !== "object") {
    errors.push("breakdown object is required.");
    return { valid: false, errors };
  }

  if (!isNonEmptyString(breakdown.tldr)) {
    errors.push("tldr must be a non-empty string.");
  }

  if (!Array.isArray(breakdown.who_its_for) || breakdown.who_its_for.length === 0) {
    errors.push("who_its_for must be a non-empty array.");
  } else {
    breakdown.who_its_for.forEach((persona, idx) => {
      if (!isNonEmptyString(persona?.title)) {
        errors.push(`who_its_for[${idx}].title is required.`);
      }
      if (!isNonEmptyString(persona?.description)) {
        errors.push(`who_its_for[${idx}].description is required.`);
      }
      if (!isNonEmptyString(persona?.skip_if)) {
        errors.push(`who_its_for[${idx}].skip_if is required.`);
      }
    });
  }

  const problemList = Array.isArray(breakdown.problem)
    ? breakdown.problem
    : isNonEmptyString(breakdown.problem)
      ? [breakdown.problem]
      : [];
  if (problemList.length === 0 || problemList.some((p) => !isNonEmptyString(p))) {
    errors.push("problem must contain at least one non-empty paragraph.");
  }

  if (!Array.isArray(breakdown.how_it_solves) || breakdown.how_it_solves.length === 0) {
    errors.push("how_it_solves must be a non-empty array.");
  } else {
    breakdown.how_it_solves.forEach((item, idx) => {
      if (!isNonEmptyString(item?.title)) {
        errors.push(`how_it_solves[${idx}].title is required.`);
      }
      if (!isNonEmptyString(item?.description)) {
        errors.push(`how_it_solves[${idx}].description is required.`);
      }
    });
  }

  const st = breakdown.strengths_and_tradeoffs;
  if (!st || typeof st !== "object") {
    errors.push("strengths_and_tradeoffs is required.");
  } else {
    if (!Array.isArray(st.strengths) || st.strengths.length === 0) {
      errors.push("strengths_and_tradeoffs.strengths must be a non-empty array.");
    } else {
      st.strengths.forEach((item, idx) => {
        if (!isNonEmptyString(item?.title) || !isNonEmptyString(item?.description)) {
          errors.push(`strengths_and_tradeoffs.strengths[${idx}] requires title and description.`);
        }
      });
    }
    if (!Array.isArray(st.trade_offs) || st.trade_offs.length === 0) {
      errors.push("strengths_and_tradeoffs.trade_offs must be a non-empty array.");
    } else {
      st.trade_offs.forEach((item, idx) => {
        if (!isNonEmptyString(item?.title) || !isNonEmptyString(item?.description)) {
          errors.push(`strengths_and_tradeoffs.trade_offs[${idx}] requires title and description.`);
        }
      });
    }
  }

  const vs = breakdown.vs_alternatives;
  if (!vs || typeof vs !== "object" || !isNonEmptyString(vs.heading)) {
    errors.push("vs_alternatives.heading is required.");
  }
  if (!Array.isArray(vs?.dimensions) || vs.dimensions.length === 0) {
    errors.push("vs_alternatives.dimensions must be a non-empty array.");
  } else {
    vs.dimensions.forEach((dim, idx) => {
      if (
        !isNonEmptyString(dim?.title) ||
        !isNonEmptyString(dim?.hosted_approach) ||
        !isNonEmptyString(dim?.self_hosted_approach)
      ) {
        errors.push(
          `vs_alternatives.dimensions[${idx}] requires title, hosted_approach, and self_hosted_approach.`
        );
      }
    });
  }

  const qs = breakdown.quick_start;
  if (
    !qs ||
    typeof qs !== "object" ||
    !isNonEmptyString(qs.intro) ||
    !isNonEmptyString(qs.language) ||
    !isNonEmptyString(qs.command)
  ) {
    errors.push("quick_start requires intro, language, and command.");
  }

  const sh = breakdown.self_host_guide;
  if (!sh || typeof sh !== "object" || !isNonEmptyString(sh.intro)) {
    errors.push("self_host_guide.intro is required.");
  }
  if (!Array.isArray(sh?.prerequisites)) {
    errors.push("self_host_guide.prerequisites must be an array.");
  }
  if (!Array.isArray(sh?.steps) || sh.steps.length === 0) {
    errors.push("self_host_guide.steps must be a non-empty array.");
  } else {
    sh.steps.forEach((step, idx) => {
      if (
        !isNonEmptyString(step?.step_number) ||
        !isNonEmptyString(step?.title) ||
        !isNonEmptyString(step?.description)
      ) {
        errors.push(
          `self_host_guide.steps[${idx}] requires step_number, title, and description.`
        );
      }
    });
  }

  const ts = breakdown.tech_stack;
  if (
    !ts ||
    typeof ts !== "object" ||
    !Array.isArray(ts.languages) ||
    !Array.isArray(ts.frameworks) ||
    !Array.isArray(ts.databases) ||
    !Array.isArray(ts.tooling)
  ) {
    errors.push(
      "tech_stack requires languages, frameworks, databases, and tooling arrays."
    );
  }

  if (!Array.isArray(breakdown.faq) || breakdown.faq.length === 0) {
    errors.push("faq must be a non-empty array.");
  } else {
    breakdown.faq.forEach((item, idx) => {
      if (!isNonEmptyString(item?.question) || !isNonEmptyString(item?.answer)) {
        errors.push(`faq[${idx}] requires question and answer.`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

function buildFallbackTldr(repo) {
  return buildEditorialTldr({ repo }).text;
}

function buildOverviewData(
  repo,
  displayName,
  { whoItsFor, problem, howItSolves, strengths }
) {
  const areaLabel = repo?.area ? formatAreaLabel(repo.area) : "Open-source";
  const subareaLabel = repo?.subarea ? formatSlugTitle(repo.subarea) : null;
  const worksWithList = toCleanStrings(repo?.worksWith).map(formatSlugTitle);
  const formsList = toCleanStrings(repo?.forms).map(formatSlugTitle);
  const altsList = toCleanStrings(repo?.alternativeTo);
  const licenseText = repo?.license || "open-source";
  const starsCount = Number(repo?.stars) || 0;

  const whoIsItFor =
    whoItsFor.length > 0
      ? whoItsFor[0].description
      : `${
          worksWithList.length > 0
            ? `Builders using ${worksWithList.join(", ")}`
            : "Developers and teams"
        } looking for ${
          formsList.length > 0
            ? `an open-source ${formsList[0].toLowerCase()}`
            : "an open-source tool"
        } in ${subareaLabel || areaLabel}.`;

  const problemText =
    problem.length > 0
      ? problem[0]
      : altsList.length > 0
        ? `Commercial tools like ${altsList.slice(0, 2).join(" and ")} often lock workflows behind paid seats and closed infrastructure, making it harder to inspect, self-host, or customize behavior.`
        : `Adopting ${subareaLabel ? subareaLabel.toLowerCase() : "developer"} workflows often means piecing together closed SaaS tools or fragile one-off scripts without source visibility.`;

  const solutionText =
    howItSolves.length > 0
      ? `${howItSolves[0].title}: ${howItSolves[0].description}`
      : `${
          repo?.description || repo?.line || `${displayName} ships an open-source implementation`
        }${repo?.language ? ` Written in ${repo.language}` : ""}${repo?.license ? ` under the ${repo.license} license.` : "."}`.trim();

  const uniqueParts = [];
  if (starsCount > 0) uniqueParts.push(`${formatNumber(starsCount)} GitHub stars`);
  if (altsList.length > 0) {
    uniqueParts.push(`direct replacement for ${altsList.slice(0, 2).join(", ")}`);
  }
  if (worksWithList.length > 0) {
    uniqueParts.push(`integrates cleanly with ${worksWithList.slice(0, 2).join(", ")}`);
  }
  uniqueParts.push(`${licenseText} licensing with full source access on GitHub`);

  const uniqueText =
    strengths.length > 0
      ? `${strengths[0].title}. ${strengths[0].description}`
      : `${displayName} combines ${uniqueParts.join(", ")}.`;

  return {
    who_is_it_for: whoIsItFor,
    problem: problemText,
    solution: solutionText,
    what_makes_it_unique: uniqueText,
  };
}

function buildDisplayFaq(repo, displayName, curatedFaq) {
  if (curatedFaq.length > 0) return curatedFaq;

  const formsList = toCleanStrings(repo?.forms).map(formatSlugTitle);
  const platformsList = toCleanStrings(repo?.platforms).map(formatSlugTitle);
  const worksWithList = toCleanStrings(repo?.worksWith).map(formatSlugTitle);
  const altsList = toCleanStrings(repo?.alternativeTo);
  const licenseText = repo?.license || "its repository license";
  const areaText = repo?.subarea
    ? `${formatAreaLabel(repo.area)} / ${formatSlugTitle(repo.subarea)}`
    : repo?.area
      ? formatAreaLabel(repo.area)
      : "open-source software";

  const stackDetailParts = [];
  if (formsList.length > 0) stackDetailParts.push(`packaged as ${formsList.join(", ")}`);
  if (repo?.language) stackDetailParts.push(`written in ${repo.language}`);
  if (platformsList.length > 0) stackDetailParts.push(`running on ${platformsList.join(", ")}`);
  if (worksWithList.length > 0) stackDetailParts.push(`built for ${worksWithList.join(", ")}`);

  return [
    {
      question: `How much does ${displayName} cost?`,
      answer: `${displayName} is free and open-source software hosted on GitHub under ${licenseText}.`,
    },
    {
      question: `What does ${displayName} run on or integrate with?`,
      answer:
        stackDetailParts.length > 0
          ? `${displayName} is ${stackDetailParts.join(", ")}.`
          : `${displayName} is distributed directly from GitHub for ${areaText.toLowerCase()}.`,
    },
    {
      question: `Who is ${displayName} built for?`,
      answer:
        altsList.length > 0
          ? `${displayName} is built for developers and teams seeking an open-source alternative to ${altsList.slice(0, 3).join(", ")} in ${areaText}.`
          : `${displayName} is built for developers and builders working in ${areaText}.`,
    },
  ];
}

function buildUseCases(repo) {
  const seen = new Set();
  const items = [];
  const pushItem = (label, query) => {
    const clean = String(label || "").trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    items.push({
      label: clean,
      href: query ? `/?q=${encodeURIComponent(query)}` : null,
    });
  };

  if (repo?.subarea) {
    pushItem(formatSlugTitle(repo.subarea), repo.subarea);
  }
  for (const form of toCleanStrings(repo?.forms).slice(0, 2)) {
    pushItem(formatSlugTitle(form), form);
  }
  for (const alt of toCleanStrings(repo?.alternativeTo).slice(0, 2)) {
    pushItem(`${alt} alternative`, alt);
  }
  for (const tag of [...toCleanStrings(repo?.tags), ...toCleanStrings(repo?.topics)].slice(0, 3)) {
    pushItem(formatSlugTitle(tag), tag);
  }
  if (items.length === 0 && repo?.area) {
    pushItem(formatAreaLabel(repo.area), repo.area);
  }
  return items.slice(0, 4);
}

/**
 * Resolve structured RepoDescription for any repo (curated breakdown or safe graceful fallback).
 * Ensures incomplete or legacy repos render safely without crashing.
 * @param {any} repo
 * @param {number=} nowMs
 * @returns {RepoDescription & { overview: any, displayFaq: RepoFaqItem[], use_cases: Array<{ label: string, href: string | null }> }}
 */
export function buildRepoDescription(repo, nowMs = Date.now()) {
  const safeRepo = repo && typeof repo === "object" ? repo : {};
  const fullSlug = String(safeRepo.repo || "unknown/repo").trim() || "unknown/repo";
  const { name } = splitRepoName(fullSlug);
  const displayName = safeRepo.name || name || fullSlug;
  const activity = getActivityStatus(safeRepo.pushedAt, nowMs);
  const rawBreakdown =
    safeRepo.breakdown && typeof safeRepo.breakdown === "object"
      ? safeRepo.breakdown
      : null;

  const installMeta = getInstallCommands(fullSlug, safeRepo.language);
  const recommendedCmd =
    installMeta.commands[installMeta.recommended] || installMeta.commands.git;

  const tldr = isNonEmptyString(rawBreakdown?.tldr)
    ? rawBreakdown.tldr.trim()
    : buildFallbackTldr(safeRepo);

  const whoItsFor = Array.isArray(rawBreakdown?.who_its_for)
    ? rawBreakdown.who_its_for.filter(
        (p) =>
          p &&
          isNonEmptyString(p.title) &&
          isNonEmptyString(p.description) &&
          isNonEmptyString(p.skip_if)
      )
    : [];

  const problem = Array.isArray(rawBreakdown?.problem)
    ? rawBreakdown.problem.map((p) => String(p || "").trim()).filter(Boolean)
    : isNonEmptyString(rawBreakdown?.problem)
      ? [rawBreakdown.problem.trim()]
      : [];

  const howItSolves = Array.isArray(rawBreakdown?.how_it_solves)
    ? rawBreakdown.how_it_solves.filter(
        (p) => p && isNonEmptyString(p.title) && isNonEmptyString(p.description)
      )
    : [];

  const strengthsRaw = rawBreakdown?.strengths_and_tradeoffs?.strengths;
  const tradeOffsRaw = rawBreakdown?.strengths_and_tradeoffs?.trade_offs;
  const strengths = Array.isArray(strengthsRaw)
    ? strengthsRaw.filter(
        (s) => s && isNonEmptyString(s.title) && isNonEmptyString(s.description)
      )
    : [];
  const tradeOffs = Array.isArray(tradeOffsRaw)
    ? tradeOffsRaw.filter(
        (t) => t && isNonEmptyString(t.title) && isNonEmptyString(t.description)
      )
    : [];

  const vsDimensions = Array.isArray(rawBreakdown?.vs_alternatives?.dimensions)
    ? rawBreakdown.vs_alternatives.dimensions.filter(
        (d) =>
          d &&
          isNonEmptyString(d.title) &&
          isNonEmptyString(d.hosted_approach) &&
          isNonEmptyString(d.self_hosted_approach)
      )
    : [];

  const quickStart =
    rawBreakdown?.quick_start &&
    isNonEmptyString(rawBreakdown.quick_start.command)
      ? {
          intro:
            rawBreakdown.quick_start.intro ||
            `Run the command below to get started with ${displayName}.`,
          language: rawBreakdown.quick_start.language || "bash",
          command: rawBreakdown.quick_start.command,
        }
      : {
          intro: `Clone or run ${displayName} using ${recommendedCmd.label}.`,
          language: "bash",
          command: recommendedCmd.command,
        };

  const selfHostSteps = Array.isArray(rawBreakdown?.self_host_guide?.steps)
    ? rawBreakdown.self_host_guide.steps.filter(
        (s) =>
          s &&
          isNonEmptyString(s.step_number) &&
          isNonEmptyString(s.title) &&
          isNonEmptyString(s.description)
      )
    : [];

  const techStack = {
    languages: toCleanStrings(
      rawBreakdown?.tech_stack?.languages ??
        (safeRepo.language ? [safeRepo.language] : [])
    ),
    frameworks: toCleanStrings(rawBreakdown?.tech_stack?.frameworks),
    databases: toCleanStrings(rawBreakdown?.tech_stack?.databases),
    tooling: toCleanStrings(rawBreakdown?.tech_stack?.tooling),
  };

  const faq = Array.isArray(rawBreakdown?.faq)
    ? rawBreakdown.faq.filter(
        (f) => f && isNonEmptyString(f.question) && isNonEmptyString(f.answer)
      )
    : [];

  const overview = buildOverviewData(safeRepo, displayName, {
    whoItsFor,
    problem,
    howItSolves,
    strengths,
  });
  const displayFaq = buildDisplayFaq(safeRepo, displayName, faq);
  const useCases = buildUseCases(safeRepo);

  return {
    header: {
      name: displayName,
      repo: fullSlug,
      tagline:
        safeRepo.line ||
        safeRepo.description ||
        "Open-source repository indexed by Githunt.",
      alternativeTo: toCleanStrings(safeRepo.alternativeTo),
      stars: Number(safeRepo.stars) || 0,
      license: safeRepo.license || null,
      activityLabel:
        activity.level === "active"
          ? "Active this week"
          : activity.level === "amber"
            ? "Updated recently"
            : "Snapshot archived",
      lastVerified: safeRepo.lastVerified || safeRepo.firstSeen || null,
      websiteUrl: safeRepo.homepage || null,
      githubUrl: `https://github.com/${fullSlug}`,
    },
    tldr,
    overview,
    displayFaq,
    use_cases: useCases,
    breakdown: {
      tldr,
      who_its_for: whoItsFor,
      problem,
      how_it_solves: howItSolves,
      strengths_and_tradeoffs: {
        strengths,
        trade_offs: tradeOffs,
      },
      vs_alternatives: {
        heading:
          rawBreakdown?.vs_alternatives?.heading ||
          `${displayName} vs Commercial Alternatives`,
        dimensions: vsDimensions,
      },
      quick_start: quickStart,
      self_host_guide: {
        intro:
          rawBreakdown?.self_host_guide?.intro ||
          `Steps to deploy ${displayName} on your own machine or server.`,
        prerequisites: toCleanStrings(
          rawBreakdown?.self_host_guide?.prerequisites
        ),
        steps: selfHostSteps,
      },
      tech_stack: techStack,
      faq,
    },
  };
}
