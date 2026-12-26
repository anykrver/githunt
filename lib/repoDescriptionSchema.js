import { buildEditorialTldr } from "./readmeTldr.js";
import {
  extractRepoBreakdownFromSignals,
  isSimilarText,
} from "./repoSignals.js";
import {
  formatAreaLabel,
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
  const areaLabel = repo?.area ? formatAreaLabel(repo.area) : "software";
  const subareaLabel = repo?.subarea ? formatSlugTitle(repo.subarea) : null;
  const worksWithList = toCleanStrings(repo?.worksWith).map(formatSlugTitle);
  const altsList = toCleanStrings(repo?.alternativeTo);

  const audience =
    whoItsFor.length > 0
      ? whoItsFor[0].description
      : worksWithList.length > 0
        ? `Developers integrating with ${worksWithList.join(", ")} in ${subareaLabel || areaLabel}.`
        : altsList.length > 0
          ? `Teams evaluating an open-source option alongside ${altsList.slice(0, 2).join(" and ")}.`
          : `Developers working in ${subareaLabel || areaLabel}.`;

  const problemText =
    problem.length > 0
      ? problem[0]
      : altsList.length > 0
        ? `Teams moving off ${altsList.slice(0, 2).join(" and ")} need an inspectable codebase they can deploy and customize directly.`
        : `Building and operating ${(subareaLabel || areaLabel).toLowerCase()} workflows reliably requires inspecting source code and runtime configuration directly.`;

  const solutionText =
    howItSolves.length > 0
      ? `${howItSolves[0].title}: ${howItSolves[0].description}`
      : repo?.description ||
        repo?.line ||
        `${displayName} provides its source code and tooling in this repository.`;

  const differentiators =
    strengths.length > 0
      ? strengths.slice(0, 4).map((s) => `${s.title}. ${s.description}`)
      : [];

  return {
    audience,
    who_is_it_for: audience,
    problem: problemText,
    solution: solutionText,
    differentiators,
    what_makes_it_unique:
      differentiators[0] ||
      `Full source history and issue tracking maintained at github.com/${repo?.repo || "unknown/repo"}.`,
  };
}

function buildDisplayFaq(repo, displayName, curatedFaq, overview) {
  if (curatedFaq.length > 0) return curatedFaq;

  const fullSlug = String(repo?.repo || "unknown/repo").trim() || "unknown/repo";
  const platformsList = toCleanStrings(repo?.platforms).map(formatSlugTitle);
  const worksWithList = toCleanStrings(repo?.worksWith).map(formatSlugTitle);
  const items = [];

  if (platformsList.length > 0 || worksWithList.length > 0) {
    const parts = [];
    if (platformsList.length > 0) {
      parts.push(`targets ${platformsList.join(", ")}`);
    }
    if (worksWithList.length > 0) {
      parts.push(`integrates with ${worksWithList.join(", ")}`);
    }
    items.push({
      question: `Which platforms or ecosystems does ${displayName} support?`,
      answer: `${displayName} ${parts.join(" and ")}.`,
    });
  }

  items.push({
    question: `Where are bug reports, releases, and source history tracked?`,
    answer: `Issues, release notes, and repository history are published at github.com/${fullSlug}.`,
  });

  if (repo?.pushedAt) {
    const dateStr = String(repo.pushedAt).slice(0, 10);
    items.push({
      question: `When was ${displayName} last updated?`,
      answer: `The latest indexed push to this repository occurred on ${dateStr}.`,
    });
  }

  return items.filter(
    (item) =>
      !isSimilarText(item.answer, overview?.solution || "", 0.72) &&
      !isSimilarText(item.answer, overview?.audience || "", 0.78)
  );
}

function buildUseCases(repo, displayName) {
  const items = [];
  const seen = new Set();
  const push = (title, description, source = "metadata") => {
    const cleanTitle = String(title || "").trim();
    const cleanDesc = String(description || "").trim();
    if (!cleanTitle || !cleanDesc) return;
    const key = cleanTitle.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    items.push({
      title: cleanTitle,
      description: cleanDesc,
      label: cleanTitle,
      href: null,
      source,
    });
  };

  if (repo?.description) {
    push(
      `Run ${displayName} locally`,
      repo.description,
      "metadata"
    );
  }
  const alts = toCleanStrings(repo?.alternativeTo).slice(0, 2);
  if (alts.length > 0) {
    push(
      `Evaluate alongside ${alts.join(" or ")}`,
      `Compare workflows and data ownership requirements against ${alts.join(" and ")}.`,
      "metadata"
    );
  }
  const worksWith = toCleanStrings(repo?.worksWith).slice(0, 2).map(formatSlugTitle);
  if (worksWith.length > 0) {
    push(
      `Integrate with ${worksWith.join(" and ")}`,
      `Connect ${displayName} into existing ${worksWith.join(" and ")} pipelines.`,
      "metadata"
    );
  }
  if (items.length < 3) {
    push(
      "Inspect README and build files",
      `Review docs and setup instructions at github.com/${repo?.repo || "unknown/repo"} while live signals load.`,
      "metadata"
    );
  }
  return items.slice(0, 4);
}

function buildKeyFacts(repo, activityLabel, verifiedLabel, nowMs) {
  const facts = [];
  if (repo?.language) {
    facts.push({ label: "Primary language", value: repo.language });
  }
  facts.push({ label: "License", value: repo?.license || "Not specified" });
  if (Number(repo?.stars) > 0) {
    facts.push({
      label: "Stars",
      value: Number(repo.stars).toLocaleString("en-US"),
    });
  }
  if (Number(repo?.forks) > 0) {
    facts.push({
      label: "Forks",
      value: Number(repo.forks).toLocaleString("en-US"),
    });
  }
  if (activityLabel) {
    facts.push({ label: "Activity", value: activityLabel });
  }
  if (repo?.pushedAt) {
    const days = Math.max(0, Math.round((nowMs - Date.parse(repo.pushedAt)) / 86400000));
    if (Number.isFinite(days)) {
      facts.push({ label: "Last push", value: days === 0 ? "Today" : `${days}d ago` });
    }
  }
  if (verifiedLabel) {
    facts.push({ label: "Last verified", value: String(verifiedLabel).slice(0, 10) });
  }
  return facts;
}

/**
 * Resolve structured RepoDescription for any repo (curated breakdown, live repo signals, or clean non-boilerplate fallback).
 * Ensures incomplete or legacy repos render safely without crashing.
 * @param {any} repo
 * @param {number=} nowMs
 * @param {any=} signals
 * @returns {RepoDescription & { key_facts: any[], overview: any, displayFaq: RepoFaqItem[], use_cases: any[], quick_start_guide: any, grounded_tech_stack: any, sources: any }}
 */
export function buildRepoDescription(repo, nowMs = Date.now(), signals = null) {
  const safeRepo = repo && typeof repo === "object" ? repo : {};
  const fullSlug = String(safeRepo.repo || "unknown/repo").trim() || "unknown/repo";
  const { name } = splitRepoName(fullSlug);
  const displayName = safeRepo.name || name || fullSlug;
  const activity = getActivityStatus(safeRepo.pushedAt, nowMs);
  const activityLabel =
    activity.level === "active"
      ? "Active this week"
      : activity.level === "amber"
        ? "Updated recently"
        : "Snapshot archived";
  const lastVerified = safeRepo.lastVerified || safeRepo.firstSeen || null;
  const rawBreakdown =
    safeRepo.breakdown && typeof safeRepo.breakdown === "object"
      ? safeRepo.breakdown
      : null;

  const hasLiveSignals = Boolean(
    signals &&
      typeof signals === "object" &&
      ((signals.readme && signals.readme.trim()) ||
        (signals.manifests && Object.keys(signals.manifests).length > 0) ||
        (signals.workflows && Object.keys(signals.workflows).length > 0) ||
        (signals.topLevel && signals.topLevel.length > 0))
  );

  const signalBreakdown = hasLiveSignals
    ? extractRepoBreakdownFromSignals({
        repo: safeRepo,
        readme: signals.readme || "",
        manifests: signals.manifests || {},
        workflows: signals.workflows || {},
        topLevel: signals.topLevel || [],
        languages: signals.languages || {},
        branch: signals.branch || "HEAD",
        nowMs,
      })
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

  const selfHostSteps = Array.isArray(rawBreakdown?.self_host_guide?.steps)
    ? rawBreakdown.self_host_guide.steps.filter(
        (s) =>
          s &&
          isNonEmptyString(s.step_number) &&
          isNonEmptyString(s.title) &&
          isNonEmptyString(s.description)
      )
    : [];

  const curatedTechStack = {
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

  // Choose grounded signal output when available and repo doesn't have curated breakdown
  const fallbackOverview = buildOverviewData(safeRepo, displayName, {
    whoItsFor,
    problem,
    howItSolves,
    strengths,
  });

  const overview =
    rawBreakdown || !signalBreakdown
      ? fallbackOverview
      : {
          ...signalBreakdown.overview,
          who_is_it_for: signalBreakdown.overview.audience,
          what_makes_it_unique: signalBreakdown.overview.differentiators[0] || "",
        };

  const keyFacts = signalBreakdown
    ? signalBreakdown.key_facts
    : buildKeyFacts(safeRepo, activityLabel, lastVerified, nowMs);

  const useCases =
    rawBreakdown && howItSolves.length > 0
      ? howItSolves.slice(0, 5).map((item) => ({
          title: item.title,
          description: item.description,
          label: item.title,
          href: null,
          source: "curated",
        }))
      : signalBreakdown
        ? signalBreakdown.use_cases
        : buildUseCases(safeRepo, displayName);

  const curatedQuickStartGuide =
    rawBreakdown?.quick_start && isNonEmptyString(rawBreakdown.quick_start.command)
      ? {
          prerequisites: toCleanStrings(rawBreakdown?.self_host_guide?.prerequisites),
          methods: [
            {
              id: "curated-quick",
              label: "Quick start",
              source: "readme",
              sourceLabel: "Curated guide",
              intro: rawBreakdown.quick_start.intro || `Run ${displayName}.`,
              steps: [
                {
                  title: "Install / start",
                  description: rawBreakdown.quick_start.intro || `Run ${displayName}.`,
                  language: rawBreakdown.quick_start.language || "bash",
                  command: rawBreakdown.quick_start.command,
                },
              ],
            },
            ...(selfHostSteps.length > 0
              ? [
                  {
                    id: "curated-self-host",
                    label: "Self-host",
                    source: "readme",
                    sourceLabel: "Curated guide",
                    intro: rawBreakdown?.self_host_guide?.intro || "",
                    steps: selfHostSteps.map((s) => ({
                      title: s.title,
                      description: s.description,
                      language: "bash",
                      command: s.code_snippet || "",
                    })),
                  },
                ]
              : []),
          ],
          primary: {
            intro: rawBreakdown.quick_start.intro || "",
            language: rawBreakdown.quick_start.language || "bash",
            command: rawBreakdown.quick_start.command,
          },
        }
      : null;

  const fallbackQuickStartGuide = {
    prerequisites: [],
    methods: [
      {
        id: "fallback-primary",
        label: recommendedCmd.label,
        source: "fallback",
        sourceLabel: "Waiting for repository manifests",
        intro: `Default command for ${displayName} (${recommendedCmd.label}).`,
        steps: [
          {
            title: "Fetch repository",
            description: `Run ${recommendedCmd.label} to inspect ${fullSlug}.`,
            language: "bash",
            command: recommendedCmd.command,
          },
        ],
      },
    ],
    primary: {
      intro: `Clone or run ${displayName} using ${recommendedCmd.label}.`,
      language: "bash",
      command: recommendedCmd.command,
    },
  };

  const quickStartGuide =
    curatedQuickStartGuide || signalBreakdown?.quick_start || fallbackQuickStartGuide;

  const quickStart = quickStartGuide.primary?.steps?.[0]
    ? {
        intro: quickStartGuide.primary.intro || `Get started with ${displayName}.`,
        language: quickStartGuide.primary.steps[0].language || "bash",
        command: quickStartGuide.primary.steps[0].command,
      }
    : {
        intro: quickStartGuide.primary?.intro || `Clone or run ${displayName}.`,
        language: quickStartGuide.primary?.language || "bash",
        command: quickStartGuide.primary?.command || recommendedCmd.command,
      };

  const groundedTechStack =
    !rawBreakdown && signalBreakdown
      ? signalBreakdown.tech_stack
      : {
          languages: curatedTechStack.languages,
          build_tooling: curatedTechStack.tooling,
          targets_runtimes: toCleanStrings(safeRepo.platforms).map(formatSlugTitle),
          dependencies: [
            ...curatedTechStack.frameworks,
            ...curatedTechStack.databases,
          ],
        };

  const displayFaq =
    faq.length > 0
      ? faq
      : signalBreakdown
        ? signalBreakdown.faq
        : buildDisplayFaq(safeRepo, displayName, faq, overview);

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
      activityLabel,
      lastVerified,
      websiteUrl: safeRepo.homepage || null,
      githubUrl: `https://github.com/${fullSlug}`,
    },
    tldr,
    key_facts: keyFacts,
    overview,
    displayFaq,
    use_cases: useCases,
    quick_start_guide: quickStartGuide,
    grounded_tech_stack: groundedTechStack,
    sources: signalBreakdown?.sources || {
      branch: "HEAD",
      hasReadme: false,
      manifests: [],
      workflows: [],
      topDirs: [],
    },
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
      tech_stack: curatedTechStack,
      faq,
    },
  };
}
