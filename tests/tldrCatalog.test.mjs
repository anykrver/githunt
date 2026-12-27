import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { buildEditorialTldr, isValidTldr } from "../lib/readmeTldr.js";
import {
  fetchRepoReadme,
  generateTldrsForRepos,
  isProtectedTldr,
} from "../scripts/generate_tldrs.mjs";

const REPOS_PATH = path.join(process.cwd(), "public", "data", "repos.json");
const ALL_REPOS = JSON.parse(fs.readFileSync(REPOS_PATH, "utf-8"));

const HTML_TAG_RE =
  /<\/?(?:div|span|p|a|br|img|h[1-6]|code|pre|strong|em|b|i|ul|ol|li|table|script|style)\b[^>]*>/i;
const MD_LINK_RE = /\[[^\]]+\]\([^)]+\)/;
const DOUBLE_PUNCT_RE = /\.\.\s|\.\.\.$|\.\.+$|:\.$|\s+\.$|\.\.(?!\w)/;
const SPACE_BEFORE_PUNCT_RE = /([\w)\]])\s+[.,;:!?](?:\s|$)/;
const BAD_FORM_RE = /\ba self hosted\b/i;

test("catalog integrity: public/data/repos.json has all unique repositories", () => {
  assert.ok(Array.isArray(ALL_REPOS), "repos.json must be a JSON array");
  assert.ok(
    ALL_REPOS.length >= 5800,
    `Expected >= 5800 repos in catalog, got ${ALL_REPOS.length}`
  );

  const seen = new Set();
  const dupes = [];
  for (const repo of ALL_REPOS) {
    assert.ok(repo && typeof repo === "object", "Every repo entry must be an object");
    const slug = String(repo.repo || "").trim();
    assert.match(slug, /^[^/\s]+\/[^/\s]+$/, `Invalid repo slug: ${slug}`);
    const lower = slug.toLowerCase();
    if (seen.has(lower)) dupes.push(slug);
    seen.add(lower);
  }
  assert.deepEqual(dupes, [], `Duplicate repository slugs found: ${dupes.slice(0, 10).join(", ")}`);
});

test("all 5,860+ repos produce valid, clean, deterministic TL;DR summaries", () => {
  const failures = [];

  for (const repo of ALL_REPOS) {
    const first = buildEditorialTldr({ repo });
    const text = first?.text || "";

    if (!isValidTldr(text)) {
      failures.push(`${repo.repo}: invalid TL;DR -> ${JSON.stringify(text)}`);
      continue;
    }
    if (`${first.leadName}${first.body}` !== text) {
      failures.push(`${repo.repo}: leadName + body !== text`);
    }
    if (text.length < 35) {
      failures.push(`${repo.repo}: TL;DR too short (${text.length} chars) -> ${text}`);
    }
    if (text.includes("`")) {
      failures.push(`${repo.repo}: contains raw backtick -> ${text}`);
    }
    if (MD_LINK_RE.test(text)) {
      failures.push(`${repo.repo}: contains raw markdown link -> ${text}`);
    }
    if (HTML_TAG_RE.test(text)) {
      failures.push(`${repo.repo}: contains raw HTML tag -> ${text}`);
    }
    if (DOUBLE_PUNCT_RE.test(text)) {
      failures.push(`${repo.repo}: contains doubled punctuation -> ${text}`);
    }
    if (SPACE_BEFORE_PUNCT_RE.test(text)) {
      failures.push(`${repo.repo}: contains space before punctuation -> ${text}`);
    }
    if (repo.license && !repo.breakdown?.tldr) {
      const licLower = String(repo.license).trim().toLowerCase();
      if (!text.toLowerCase().includes(licLower)) {
        failures.push(`${repo.repo}: missing license "${repo.license}" in -> ${text}`);
      }
    }
  }

  assert.equal(
    failures.length,
    0,
    `${failures.length} repo TL;DR failures:\n${failures.slice(0, 20).join("\n")}`
  );

  // Check self-hosted wording normalization across the whole catalog.
  const badSelfHosted = ALL_REPOS.filter((repo) => {
    const rawCombined = `${repo.description || ""} ${repo.line || ""}`;
    if (BAD_FORM_RE.test(rawCombined)) return false;
    return BAD_FORM_RE.test(buildEditorialTldr({ repo }).text);
  });
  assert.equal(
    badSelfHosted.length,
    0,
    `Expected hyphenated "self-hosted service" in generated context, found: ${badSelfHosted
      .slice(0, 5)
      .map((r) => r.repo)
      .join(", ")}`
  );

  // Determinism spot-check across head, middle, and tail of catalog.
  const sampleIndices = [0, 1, 100, Math.floor(ALL_REPOS.length / 2), ALL_REPOS.length - 1];
  for (const idx of sampleIndices) {
    const repo = ALL_REPOS[idx];
    assert.deepEqual(buildEditorialTldr({ repo }), buildEditorialTldr({ repo }));
  }
});

test("regression checks for real edge-case repositories in catalog", () => {
  const bySlug = new Map(ALL_REPOS.map((r) => [r.repo.toLowerCase(), r]));

  const todoTxt = bySlug.get("todotxt/todo.txt");
  assert.ok(todoTxt, "todotxt/todo.txt should exist in catalog");
  const todoRes = buildEditorialTldr({ repo: todoTxt });
  assert.equal(isValidTldr(todoRes.text), true);
  assert.doesNotMatch(todoRes.text, /‼/);

  const weekly = bySlug.get("ruanyf/weekly");
  assert.ok(weekly, "ruanyf/weekly should exist in catalog");
  const weeklyRes = buildEditorialTldr({ repo: weekly });
  assert.match(weeklyRes.text, /newsletter|technology links/i);

  const lsposed = bySlug.get("lsposed/lsposed");
  assert.ok(lsposed, "LSPosed/LSPosed should exist in catalog");
  assert.match(buildEditorialTldr({ repo: lsposed }).text, /Xposed framework|Android/i);

  const homelab = bySlug.get("djamelinfo/my-homelab");
  assert.ok(homelab, "djamelinfo/My-homelab should exist in catalog");
  assert.match(buildEditorialTldr({ repo: homelab }).text, /Home Assistant|homelab/i);

  const genoffice = bySlug.get("genspark-ai/genoffice");
  assert.ok(genoffice, "genspark-ai/genoffice should exist in catalog");
  assert.ok(!buildEditorialTldr({ repo: genoffice }).text.includes("`"));

  const openclaw = bySlug.get("openclaw/openclaw");
  assert.ok(openclaw?.breakdown?.tldr, "openclaw/openclaw curated TL;DR should exist");
  assert.equal(isProtectedTldr(openclaw), true);
  assert.equal(
    buildEditorialTldr({ repo: openclaw, markdown: "Completely different README prose that should never replace curated text." }).text,
    openclaw.breakdown.tldr
  );
});

test("generateTldrsForRepos auto-generates TL;DRs for new upcoming repos and protects curated/README entries", async () => {
  const existingCurated = {
    repo: "openclaw/openclaw",
    description: "Personal AI assistant",
    breakdown: {
      tldr: "OpenClaw is a curated self-hosted personal AI assistant that runs locally.",
    },
  };
  const existingReadmeBacked = {
    repo: "acme/readme-backed",
    description: "Log viewer",
    breakdown: {
      tldr: "ReadmeBacked is a terminal log viewer written in Rust with fast filtering.",
      tldr_source: "readme",
    },
  };
  const existingMetadataOnly = {
    repo: "acme/meta-only",
    description: "Fast JSON validator",
    language: "Go",
    license: "MIT",
    breakdown: {
      tldr: "Meta-only is a fast JSON validator. It is written in Go. License: MIT.",
      tldr_source: "metadata",
    },
  };
  const newRepoWithReadme = {
    repo: "acme/new-rich",
    description: "Zero-config SQLite backup CLI",
    language: "Rust",
    license: "Apache-2.0",
  };
  const newRepoMissingReadme = {
    repo: "acme/new-no-readme",
    description: "Lightweight HTTP proxy for local testing",
    language: "Go",
    license: "MIT",
  };

  const previousSlugs = new Set([
    "openclaw/openclaw",
    "acme/readme-backed",
    "acme/meta-only",
  ]);

  const fakeReadmes = {
    "acme/new-rich": `# NewRich\n\nNewRich snapshots live SQLite databases safely using the online backup API with point-in-time recovery.\n\n## Features\n\n- Incremental WAL archiving: ships compressed frames to S3-compatible object storage.\n- Integrity checks: verifies every backup checksum automatically before pruning old copies.\n`,
    "acme/meta-only": `# MetaOnly\n\nMetaOnly validates JSON Schema Draft 2020-12 payloads from stdin or files in CI pipelines with structured error output.\n`,
    "acme/new-no-readme": "",
    "openclaw/openclaw": "# Should NEVER overwrite curated TL;DR",
    "acme/readme-backed": "# Should NEVER overwrite README TL;DR",
  };

  const { repos: updated, stats } = await generateTldrsForRepos(
    [
      existingCurated,
      existingReadmeBacked,
      existingMetadataOnly,
      newRepoWithReadme,
      newRepoMissingReadme,
    ],
    {
      previousSlugs,
      fetchReadmes: true,
      maxFetch: 10,
      concurrency: 3,
      readmeFetcher: async (slug) => fakeReadmes[slug.toLowerCase()] || "",
    }
  );

  assert.equal(stats.newDetected, 2);
  assert.equal(stats.skippedProtected, 2);
  assert.equal(stats.updatedFromReadme, 2); // new-rich + meta-only upgraded
  assert.equal(stats.updatedFromMetadata, 1); // new-no-readme fallback

  const bySlug = new Map(updated.map((r) => [r.repo.toLowerCase(), r]));
  assert.equal(bySlug.get("openclaw/openclaw").breakdown.tldr, existingCurated.breakdown.tldr);
  assert.equal(
    bySlug.get("acme/readme-backed").breakdown.tldr,
    existingReadmeBacked.breakdown.tldr
  );
  assert.equal(bySlug.get("acme/meta-only").breakdown.tldr_source, "readme");
  assert.match(bySlug.get("acme/meta-only").breakdown.tldr, /JSON Schema Draft 2020-12/i);
  assert.equal(bySlug.get("acme/new-rich").breakdown.tldr_source, "readme");
  assert.match(bySlug.get("acme/new-rich").breakdown.tldr, /Incremental WAL archiving/i);
  assert.equal(bySlug.get("acme/new-no-readme").breakdown.tldr_source, "metadata");
  assert.match(bySlug.get("acme/new-no-readme").breakdown.tldr, /Lightweight HTTP proxy/i);
});

test("fetchRepoReadme falls back across branches on 404 and handles failures cleanly", async () => {
  const seen = [];
  const md = await fetchRepoReadme("acme/example", {
    timeoutMs: 1000,
    maxRetries: 0,
    fetchImpl: async (url) => {
      seen.push(url);
      if (url.endsWith("/main/README.md")) {
        return new Response("# Example\n\nWorks cleanly.", { status: 200 });
      }
      return new Response("Not Found", { status: 404 });
    },
  });
  assert.match(md, /Works cleanly/);
  assert.ok(seen.length >= 2);

  // Returns empty string cleanly on 429/500 without throwing.
  const failed = await fetchRepoReadme("acme/ratelimited", {
    timeoutMs: 1000,
    maxRetries: 0,
    fetchImpl: async () => new Response("rate limited", { status: 429 }),
  });
  assert.equal(failed, "");
});
