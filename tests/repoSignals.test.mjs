import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { buildRepoDescription } from "../lib/repoDescriptionSchema.js";
import {
  BANNED_TEMPLATE_PATTERNS,
  extractRepoBreakdownFromSignals,
  isSimilarText,
} from "../lib/repoSignals.js";
import { normalizeRepo } from "../lib/repos.js";

const FIXTURES_DIR = path.join(process.cwd(), "tests", "fixtures");
const REPOS_PATH = path.join(process.cwd(), "public", "data", "repos.json");
const FIXED_NOW_MS = Date.parse("2026-12-26T12:00:00Z");

const FIXTURE_FILES = [
  "anomalyco__blood.json",
  "thesysdev__openui.json",
  "kalil0321__reverse-api-engineer.json",
  "future-agi__future-agi.json",
  "sparse__tiny-makefile-tool.json",
];

function loadRepos() {
  return JSON.parse(fs.readFileSync(REPOS_PATH, "utf-8"));
}

function assertNoBannedTemplates(text, context) {
  for (const pattern of BANNED_TEMPLATE_PATTERNS) {
    assert.equal(
      pattern.test(text),
      false,
      `${context} matched banned template pattern ${pattern}: ${text.slice(0, 200)}`
    );
  }
}

for (const fixtureFile of FIXTURE_FILES) {
  test(`content quality checks pass for real fixture ${fixtureFile}`, () => {
    const fixture = JSON.parse(
      fs.readFileSync(path.join(FIXTURES_DIR, fixtureFile), "utf-8")
    );
    const catalog = loadRepos();
    const rawRepo =
      catalog.find((r) => r.repo.toLowerCase() === fixture.repo.toLowerCase()) || {
        repo: fixture.repo,
        description: fixture.description,
        language: fixture.language,
        license: fixture.license,
        stars: 120,
        forks: 14,
        pushedAt: "2026-12-25T00:00:00Z",
        topics: ["cli", "aggregator", "logs"],
        tags: ["logs", "c"],
      };
    const repo = normalizeRepo(rawRepo);

    const out = extractRepoBreakdownFromSignals({
      repo,
      readme: fixture.readme,
      manifests: fixture.manifests,
      workflows: fixture.workflows,
      topLevel: fixture.topLevel,
      languages: fixture.languages,
      branch: fixture.branch,
      nowMs: FIXED_NOW_MS,
    });

    // 1. Key Facts strip exists and separates license/language/stars from Overview
    assert.ok(out.key_facts.length >= 3, "key_facts must include core repo metadata");
    assert.ok(
      out.key_facts.some((f) => f.label === "License"),
      "key_facts must include License"
    );

    // 2. Overview: no banned template phrases, non-empty concrete fields
    assert.ok(out.overview.audience.length >= 20, "overview.audience must be meaningful");
    assert.ok(out.overview.problem.length >= 20, "overview.problem must be meaningful");
    assert.ok(out.overview.solution.length >= 20, "overview.solution must be meaningful");
    assert.ok(
      Array.isArray(out.overview.differentiators) && out.overview.differentiators.length >= 1,
      "overview.differentiators must list real strengths/signals"
    );
    assertNoBannedTemplates(JSON.stringify(out.overview), `${fixture.repo} overview`);

    // 3. Use cases: 3-5 concrete workflows, no raw topics, no numeric 01/02 labels
    assert.ok(
      out.use_cases.length >= 3 && out.use_cases.length <= 5,
      `Expected 3-5 use cases for ${fixture.repo}, got ${out.use_cases.length}`
    );
    const rawTopics = new Set(
      [...(repo.topics || []), ...(repo.tags || [])].map((t) =>
        t.toLowerCase().replace(/[-_]+/g, " ")
      )
    );
    for (const uc of out.use_cases) {
      assert.ok(uc.title.length >= 3, `use case title too short: ${uc.title}`);
      assert.ok(uc.description.length >= 20, `use case description too short: ${uc.description}`);
      assert.equal(/^\d{1,2}$/.test(uc.title.trim()), false, `numeric use case label forbidden: ${uc.title}`);
      assert.equal(
        rawTopics.has(uc.title.toLowerCase().replace(/[-_]+/g, " ")),
        false,
        `use case must not dump raw GitHub topic tag: ${uc.title}`
      );
      assertNoBannedTemplates(`${uc.title} ${uc.description}`, `${fixture.repo} use_case`);
    }

    // 4. Quick start: never git clone-only when manifests/CI exist; manifest methods labeled
    assert.ok(out.quick_start.methods.length >= 1, "quick_start must have at least one method");
    const hasBuildFiles =
      Object.keys(fixture.manifests || {}).length > 0 ||
      Object.keys(fixture.workflows || {}).length > 0;
    if (hasBuildFiles) {
      const onlyClone = out.quick_start.methods.every((m) =>
        m.steps.every((st) => /^git\s+clone\b/i.test(st.command.trim()))
      );
      assert.equal(onlyClone, false, `${fixture.repo} must not fall back to git clone alone`);
    }
    for (const method of out.quick_start.methods) {
      assert.ok(method.label && method.sourceLabel, "every method must be labeled with its source");
      if (method.source === "manifest" || method.source === "ci") {
        assert.match(method.sourceLabel, /inferred from/i);
      }
      assert.ok(method.steps.length >= 1);
      for (const st of method.steps) {
        assert.ok(st.title && st.command);
      }
    }

    // 5. Tech stack: strictly grouped into the 4 target categories
    assert.ok(Array.isArray(out.tech_stack.languages) && out.tech_stack.languages.length >= 1);
    assert.ok(Array.isArray(out.tech_stack.build_tooling));
    assert.ok(Array.isArray(out.tech_stack.targets_runtimes));
    assert.ok(Array.isArray(out.tech_stack.dependencies));
    assert.ok(
      out.tech_stack.build_tooling.length >= 1,
      `expected real build_tooling for ${fixture.repo}`
    );

    // 6. FAQ: non-empty, no banned templates, no Overview duplication
    assert.ok(out.faq.length >= 2, `expected at least 2 FAQs for ${fixture.repo}`);
    for (const item of out.faq) {
      assert.ok(item.question.endsWith("?"));
      assert.ok(item.answer.length >= 24);
      assertNoBannedTemplates(`${item.question} ${item.answer}`, `${fixture.repo} faq`);
      assert.equal(
        isSimilarText(item.answer, out.overview.solution, 0.72),
        false,
        `FAQ repeats Overview solution for ${fixture.repo}: ${item.answer}`
      );
      assert.equal(
        isSimilarText(item.answer, out.overview.audience, 0.78),
        false,
        `FAQ repeats Overview audience for ${fixture.repo}: ${item.answer}`
      );
    }

    // 7. End-to-end check through buildRepoDescription
    const built = buildRepoDescription(repo, FIXED_NOW_MS, fixture);
    assertNoBannedTemplates(
      JSON.stringify({
        overview: built.overview,
        use_cases: built.use_cases,
        quick_start: built.quick_start_guide,
        faq: built.displayFaq,
      }),
      `${fixture.repo} built description`
    );
  });
}

test("sparse-README repo infers build commands clearly from Makefile and Dockerfile", () => {
  const fixture = JSON.parse(
    fs.readFileSync(path.join(FIXTURES_DIR, "sparse__tiny-makefile-tool.json"), "utf-8")
  );
  const out = extractRepoBreakdownFromSignals({
    repo: normalizeRepo({
      repo: fixture.repo,
      description: fixture.description,
      language: fixture.language,
      license: fixture.license,
      stars: 42,
      forks: 5,
    }),
    readme: fixture.readme,
    manifests: fixture.manifests,
    workflows: fixture.workflows,
    topLevel: fixture.topLevel,
    languages: fixture.languages,
    branch: fixture.branch,
    nowMs: FIXED_NOW_MS,
  });

  const makeMethod = out.quick_start.methods.find((m) => /make/i.test(m.label));
  const dockerMethod = out.quick_start.methods.find((m) => /docker/i.test(m.label));
  assert.ok(makeMethod, "must infer Make method from Makefile");
  assert.equal(makeMethod.sourceLabel, "Inferred from Makefile");
  assert.ok(dockerMethod, "must infer Docker method from Dockerfile");
  assert.equal(dockerMethod.sourceLabel, "Inferred from Dockerfile");
  assert.ok(out.tech_stack.targets_runtimes.some((t) => /alpine:3\.20/i.test(t)));
});

test("metadata-only SSR fallback stays free of banned templates and raw topic use cases", () => {
  const catalog = loadRepos();
  const blood = normalizeRepo(
    catalog.find((r) => r.repo.toLowerCase() === "anomalyco/blood")
  );
  const fallback = buildRepoDescription(blood, FIXED_NOW_MS, null);
  assertNoBannedTemplates(
    JSON.stringify({
      overview: fallback.overview,
      use_cases: fallback.use_cases,
      faq: fallback.displayFaq,
    }),
    "anomalyco/blood SSR fallback"
  );
  assert.equal(
    fallback.use_cases.some((u) => u.title.toLowerCase() === "webassembly"),
    false,
    "SSR fallback must not dump raw topic tags as use cases"
  );
});
