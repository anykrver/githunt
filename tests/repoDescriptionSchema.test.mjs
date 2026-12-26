import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildRepoDescription,
  REPO_DESCRIPTION_JSON_SCHEMA,
  validateRepoDescription,
} from "../lib/repoDescriptionSchema.js";
import { normalizeRepo } from "../lib/repos.js";

test("REPO_DESCRIPTION_JSON_SCHEMA declares all 10 required structured breakdown fields", () => {
  const expected = [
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
  ];
  for (const key of expected) {
    assert.ok(REPO_DESCRIPTION_JSON_SCHEMA.required.includes(key));
  }
});

test("OpenClaw dataset entry satisfies strict schema validation and all reference sections", () => {
  const dataPath = path.join(process.cwd(), "public", "data", "repos.json");
  const rawList = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
  const openclawRaw = rawList.find(
    (item) => (item.repo || "").toLowerCase() === "openclaw/openclaw"
  );
  assert.ok(openclawRaw, "openclaw/openclaw must exist in public/data/repos.json");

  const openclaw = normalizeRepo(openclawRaw);
  const validation = validateRepoDescription(openclaw);
  assert.equal(
    validation.valid,
    true,
    `Expected OpenClaw to pass schema validation, got errors: ${validation.errors.join("; ")}`
  );
  assert.equal(validation.errors.length, 0);

  assert.deepEqual(openclaw.alternativeTo, ["Muse", "Lindy AI", "Grok Bot"]);
  assert.equal(openclaw.license, "MIT");
  assert.ok(openclaw.stars >= 390000);
  assert.equal(openclaw.homepage, "https://openclaw.ai");

  const desc = buildRepoDescription(openclaw, Date.parse("2026-12-23T18:00:00Z"));
  assert.equal(desc.header.name, "openclaw");
  assert.equal(desc.breakdown.who_its_for.length, 4);
  for (const persona of desc.breakdown.who_its_for) {
    assert.ok(persona.title.length > 0);
    assert.ok(persona.description.length > 0);
    assert.ok(persona.skip_if.length > 0);
  }
  assert.ok(desc.breakdown.problem.length >= 1);
  assert.equal(desc.breakdown.how_it_solves.length, 6);
  assert.equal(desc.breakdown.strengths_and_tradeoffs.strengths.length, 4);
  assert.equal(desc.breakdown.strengths_and_tradeoffs.trade_offs.length, 4);
  assert.equal(desc.breakdown.vs_alternatives.dimensions.length, 4);
  assert.equal(
    desc.breakdown.quick_start.command,
    "curl -fsSL https://openclaw.ai/install.sh | bash"
  );
  assert.equal(desc.breakdown.self_host_guide.prerequisites.length, 3);
  assert.equal(desc.breakdown.self_host_guide.steps.length, 4);
  assert.deepEqual(
    desc.breakdown.self_host_guide.steps.map((s) => s.step_number),
    ["01", "02", "03", "04"]
  );
  assert.match(
    desc.breakdown.self_host_guide.steps[1].code_snippet,
    /openclaw onboard --install-daemon/
  );
  assert.match(
    desc.breakdown.self_host_guide.steps[2].code_snippet,
    /18789:127\.0\.0\.1:18789/
  );
  assert.match(
    desc.breakdown.self_host_guide.steps[3].code_snippet,
    /@openclaw\/discord/
  );
  assert.deepEqual(desc.breakdown.tech_stack.languages, [
    "JavaScript",
    "Kotlin",
    "Swift",
    "TypeScript",
  ]);
  assert.deepEqual(desc.breakdown.tech_stack.frameworks, ["Express"]);
  assert.deepEqual(desc.breakdown.tech_stack.databases, ["PostgreSQL"]);
  assert.deepEqual(desc.breakdown.tech_stack.tooling, ["esbuild"]);
  assert.equal(desc.breakdown.faq.length, 5);
});

test("incomplete and legacy repository entries degrade gracefully without crashing", () => {
  const minimal = buildRepoDescription(
    normalizeRepo({ repo: "legacy/minimal-tool", stars: 15 })
  );
  assert.equal(minimal.header.repo, "legacy/minimal-tool");
  assert.ok(minimal.tldr.length > 0);
  assert.equal(minimal.breakdown.who_its_for.length, 0);
  assert.equal(minimal.breakdown.how_it_solves.length, 0);
  assert.equal(minimal.breakdown.faq.length, 0);
  assert.match(
    minimal.breakdown.quick_start.command,
    /^git clone https:\/\/github\.com\/legacy\/minimal-tool\.git$/
  );

  const nullSafe = buildRepoDescription(null);
  assert.equal(nullSafe.header.repo, "unknown/repo");
  assert.ok(nullSafe.tldr.length > 0);
  assert.ok(nullSafe.overview.audience.length > 0);
  assert.ok(nullSafe.displayFaq.length >= 1);

  const unslopSample = buildRepoDescription(
    normalizeRepo({
      repo: "heydamir/unslop",
      description: "A Claude skill that turns vibecoded, AI-looking UI into a designed interface",
      area: "web",
      subarea: "ui",
      forms: ["agent-skill"],
      worksWith: ["claude-code"],
      tags: ["ui-components"],
      stars: 33313,
      language: "JavaScript",
      license: "CC-BY-4.0",
    })
  );
  assert.match(unslopSample.overview.audience, /Claude Code/i);
  assert.match(unslopSample.overview.solution, /designed interface/);
  assert.ok(
    unslopSample.key_facts.some(
      (f) => f.label === "Stars" && f.value === "33,313"
    ),
    "Stars belong in key_facts strip, not overview prose"
  );
  assert.ok(unslopSample.displayFaq.length >= 2);
  assert.ok(unslopSample.use_cases.length >= 2);

  const validation = validateRepoDescription({ repo: "legacy/minimal-tool" });
  assert.equal(validation.valid, false);
  assert.ok(validation.errors.length > 0);
});
