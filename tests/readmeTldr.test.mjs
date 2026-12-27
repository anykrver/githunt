import assert from "node:assert/strict";
import test from "node:test";
import {
  buildEditorialTldr,
  generateReadmeTldr,
} from "../lib/readmeTldr.js";

test("returns fallback for empty, whitespace, or non-string input", () => {
  assert.equal(generateReadmeTldr(""), "No summary available.");
  assert.equal(generateReadmeTldr("   \n\n  "), "No summary available.");
  assert.equal(generateReadmeTldr(null), "No summary available.");
  assert.equal(generateReadmeTldr(undefined), "No summary available.");
});

test("strips fenced code blocks, HTML comments, HTML tags, badges, images, HRs, and reference definitions", () => {
  const readme = `
<!-- generated banner -->
<div align="center">
  <img src="./logo.png" alt="Logo" width="120" />
  <h1>Acme CLI</h1>
  [![CI](https://github.com/acme/cli/actions/workflows/ci.yml/badge.svg)](https://github.com/acme/cli/actions)
  [![npm][npm-badge]][npm-url]
</div>

![Screenshot](https://example.com/screen.png)

---

\`\`\`bash
# This looks like prose but is inside a fenced code block and must be ignored completely.
npm install -g acme-cli
\`\`\`

~~~markdown
Another fenced block that should never be picked as the repository summary.
~~~

[npm-badge]: https://img.shields.io/npm/v/acme-cli
[npm-url]: https://www.npmjs.com/package/acme-cli

**Acme CLI** is a _zero-dependency_ command-line tool for [managing releases](https://acme.dev/docs) with \`semver\` safety. It automates changelogs and tags. It also pushes notifications.
`;

  const result = generateReadmeTldr(readme);
  assert.equal(
    result,
    "Acme CLI is a zero-dependency command-line tool for managing releases with semver safety. It automates changelogs and tags."
  );
});

test("skips headings, bullet lists, numbered lists, tables, and short paragraphs (<= 40 chars)", () => {
  const readme = `
# Project Title

Short intro line.

## Features

- First bullet item that is definitely longer than forty characters to verify skipping.
- Second bullet item with even more details about features.

1. First numbered step that is definitely longer than forty characters to verify skipping.
2. Second numbered step.

| Column A | Column B | Column C |
| -------- | -------- | -------- |
| Value one | Value two | Value three with plenty of text |

> A concise, fast Markdown summarizer built for client-side documentation views. It works offline with zero API calls. Third sentence skipped.
`;

  const result = generateReadmeTldr(readme);
  assert.equal(
    result,
    "A concise, fast Markdown summarizer built for client-side documentation views. It works offline with zero API calls."
  );
});

test("handles ATX heading immediately followed by a paragraph without blank line", () => {
  const readme = `# Tooling
This utility inspects local Markdown documents and produces a clean, readable summary without external dependencies.`;
  assert.equal(
    generateReadmeTldr(readme),
    "This utility inspects local Markdown documents and produces a clean, readable summary without external dependencies."
  );
});

test("handles Setext headings and autolinks without dropping them as HTML tags", () => {
  const readme = `My Project
==========

Visit <https://example.com> for documentation covering our fast local search engine and indexing pipeline.`;
  assert.equal(
    generateReadmeTldr(readme),
    "Visit https://example.com for documentation covering our fast local search engine and indexing pipeline."
  );
});

test("preserves snake_case identifiers and handles abbreviations in sentence splitting", () => {
  const readme = `The helper supports e.g. GitHub READMEs and preserves my_function_name cleanly. Second sentence confirms splitting works. Third sentence is omitted.`;
  assert.equal(
    generateReadmeTldr(readme, 2, 280),
    "The helper supports e.g. GitHub READMEs and preserves my_function_name cleanly. Second sentence confirms splitting works."
  );
});

test("respects maxSentences and truncates cleanly at maxChars without cutting words", () => {
  const readme =
    "One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty. Another sentence follows right after it.";

  const oneSentence = generateReadmeTldr(readme, 1, 280);
  assert.equal(
    oneSentence,
    "One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty."
  );

  const truncated = generateReadmeTldr(readme, 2, 50);
  assert.ok(truncated.length <= 50, `Expected <= 50 chars, got ${truncated.length}: ${truncated}`);
  assert.ok(truncated.endsWith("…"));
  // Verify the word before ellipsis is a complete word from the original text.
  const withoutEllipsis = truncated.slice(0, -1);
  const lastWord = withoutEllipsis.split(" ").pop();
  assert.ok(
    ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"].includes(
      lastWord.toLowerCase()
    ),
    `Unexpected truncated word: "${lastWord}" in "${truncated}"`
  );
});

test("returns fallback when only non-prose content or short paragraphs remain", () => {
  const readme = `
# Title
[![Badge](https://img.shields.io/badge/a-b-green)](https://example.com)
- Bullet item that is super long and should never become the TL;DR summary paragraph.
- Another long bullet item.
Too short.
`;
  assert.equal(generateReadmeTldr(readme), "No summary available.");
});

test("handles inline HTML stripping, style/script blocks, and GitHub alert blockquotes", () => {
  const readme = `
<style>.hidden { display: none; }</style>
<script>console.log("this should never show up in any readme summary output ever");</script>
> [!NOTE]
> Use <code>generateReadmeTldr()</code> directly in your React components for <strong>instant</strong> summaries with zero network requests.
`;
  assert.equal(
    generateReadmeTldr(readme),
    "Use generateReadmeTldr() directly in your React components for instant summaries with zero network requests."
  );
});

test("buildEditorialTldr generates Sculta-style summary with bold lead name, README facts, and License", () => {
  const readme = `
# Sculta
[![CI](https://img.shields.io/badge/ci-pass-green)](https://example.com)

Sculta is a ~1.7 MB pure-Rust 3D modeling engine for AI agents. It runs as a command-line tool, a WebAssembly module, or a Model Context Protocol server.

Agents describe shapes with a simple pipe language and get back 3D model files for use in design or engineering tools. No graphics card needed. It starts in about 15 ms and uses 6 to 14 MB of memory.

The nearest comparison is headless Blender, which starts 77 to 89 times slower and needs 530 times more disk space.
`;

  const result = buildEditorialTldr({
    markdown: readme,
    repo: {
      repo: "example/sculta",
      description: "Pure-Rust 3D modeling engine for AI agents",
      language: "Rust",
      license: "GPL-3.0",
    },
  });

  assert.equal(result.leadName, "Sculta");
  assert.match(result.text, /^Sculta is a ~1\.7 MB pure-Rust 3D modeling engine for AI agents\./);
  assert.match(result.text, /No graphics card needed\./);
  assert.match(result.text, /starts in about 15 ms/);
  assert.ok(result.text.endsWith("License: GPL-3.0."));
  assert.equal(`${result.leadName}${result.body}`, result.text);
});

test("buildEditorialTldr falls back gracefully to enriched metadata before README loads", () => {
  const result = buildEditorialTldr({
    repo: {
      repo: "walidboulanouar/freefall",
      line: "Voice and screen computer-use agent for macOS that works with any model",
      description:
        "The #1 open-source alternative to OpenAI Skydive. Talk, it clicks. Voice + screen agent for macOS that works with any model.",
      language: "Python",
      license: "MIT",
      forms: ["desktop-app"],
      platforms: ["macos"],
    },
  });

  assert.equal(result.leadName, "Freefall");
  assert.match(result.text, /open-source alternative to OpenAI Skydive/i);
  assert.match(result.text, /Python/);
  assert.ok(result.text.endsWith("License: MIT."));
});

test("buildEditorialTldr preserves curated breakdown.tldr and splits bold lead name", () => {
  const result = buildEditorialTldr({
    markdown: "Ignored README content that is definitely longer than forty characters.",
    repo: {
      repo: "openclaw/openclaw",
      breakdown: {
        tldr: "OpenClaw is a self-hosted personal AI assistant that runs on your machine.",
      },
    },
  });

  assert.equal(result.leadName, "OpenClaw");
  assert.equal(
    result.text,
    "OpenClaw is a self-hosted personal AI assistant that runs on your machine."
  );
  assert.equal(
    result.body,
    " is a self-hosted personal AI assistant that runs on your machine."
  );
});

test("buildEditorialTldr skips security advisories, multi-URL download notices, and dangling 'below' references", () => {
  const readme = `
# Freefall

The #1 open-source alternative to OpenAI Skydive. Talk, it clicks.

It streams your screen and your voice, starts acting while you are still talking, and hands quick judgments to a fast decision model so the big model only plans.

Security: the only official downloads are the release assets at https://github.com/walidboulanouar/freefall/releases and the one-line installer from https://walidboulanouar.github.io/freefall (the install.sh command below) or freefall.run.
`;

  const result = buildEditorialTldr({
    markdown: readme,
    repo: {
      repo: "walidboulanouar/freefall",
      description:
        "The #1 open-source alternative to OpenAI Skydive. Talk, it clicks. Voice + screen agent for macOS that works with any model.",
      language: "Python",
      license: "MIT",
      forms: ["desktop-app"],
      platforms: ["macos"],
    },
  });

  assert.equal(result.leadName, "Freefall");
  assert.doesNotMatch(result.text, /Security:/i);
  assert.doesNotMatch(result.text, /command below/i);
  assert.match(result.text, /streams your screen and your voice/i);
  assert.ok(result.text.endsWith("License: MIT."));
});

test("buildEditorialTldr targets 100-160 words for rich READMEs with problem, workflow, and features", () => {
  const readme = `
# NovaTrace

NovaTrace is a lightweight OpenTelemetry trace viewer for local development.

## Why

Cloud observability dashboards require Docker stacks, sign-up accounts, and cloud billing just to inspect a few hundred spans from a local service.

## How it works

1. Start the local collector on port 4317 with one binary.
2. Point your application's OTLP exporter at localhost.
3. Inspect correlated logs, latencies, and error stacks in the browser UI.

## Features

- Zero-config ingestion: accepts OTLP over gRPC and HTTP automatically.
- SQLite persistence: stores traces in a single local file for fast offline querying.
- Flamegraph timeline: highlights slow spans and database bottlenecks immediately.
- [ ] Cloud team sync: planned enterprise collaboration workspace.

## Roadmap

- Multi-region clustering and S3 cold archival are planned for v2.0.
`;

  const result = buildEditorialTldr({
    markdown: readme,
    repo: {
      repo: "acme/novatrace",
      description: "Lightweight local OpenTelemetry trace viewer",
      language: "Go",
      license: "Apache-2.0",
    },
  });

  const words = result.text.split(/\s+/).length;
  assert.ok(words >= 90 && words <= 165, `Expected ~100-160 words, got ${words}: ${result.text}`);
  assert.match(result.text, /Cloud observability dashboards require/i);
  assert.match(result.text, /Workflow:/i);
  assert.match(result.text, /Zero-config ingestion/i);
  assert.match(result.text, /SQLite persistence/i);
  assert.doesNotMatch(result.text, /Cloud team sync/i, "Unchecked task list items must not be presented as implemented");
  assert.doesNotMatch(result.text, /Multi-region clustering|S3 cold archival/i, "Roadmap items must not be presented as implemented");
  assert.ok(result.text.endsWith("License: Apache-2.0."));
});

test("buildEditorialTldr strips language switchers, Discord invites, and chart footnotes", () => {
  const readme = `
# WinRust

English · Русский · Українська · 日本語 · Português (Brasil) · 简体中文 · 繁體中文 (台灣) · 한국어 · Español · Français · Türkçe · Deutsch

WinRust is a native Windows shell replacement written in Rust with a taskbar, file manager, NTFS search, and task manager.

Discord: https://discord.com/invite/example123

The figures cover each production as a whole, including supporting sessions. Model cost is an estimate at historical rates and excludes GPU charges.
`;

  const result = buildEditorialTldr({
    markdown: readme,
    repo: {
      repo: "HuhDept/WinRust",
      description: "Windows shell replacement with taskbar, file manager and search in Rust",
      language: "Rust",
      license: "Apache-2.0",
    },
  });

  assert.doesNotMatch(result.text, /Русский|日本語|한국어|Deutsch/);
  assert.doesNotMatch(result.text, /discord/i);
  assert.doesNotMatch(result.text, /figures cover|Model cost is an estimate/i);
  assert.match(result.text, /Windows shell replacement/i);
  assert.ok(result.text.endsWith("License: Apache-2.0."));
});

test("buildEditorialTldr rejects empty/placeholder curated breakdown.tldr and uses verified facts instead", () => {
  const emptyRes = buildEditorialTldr({
    markdown: "AcmeTool compiles TypeScript config files into typed runtime validators with zero dependencies.",
    repo: {
      repo: "acme/acmetool",
      language: "TypeScript",
      license: "MIT",
      breakdown: { tldr: "   " },
    },
  });
  assert.match(emptyRes.text, /AcmeTool compiles TypeScript config files/i);

  const placeholderRes = buildEditorialTldr({
    markdown: "AcmeTool compiles TypeScript config files into typed runtime validators with zero dependencies.",
    repo: {
      repo: "acme/acmetool",
      language: "TypeScript",
      license: "MIT",
      breakdown: { tldr: "No summary available." },
    },
  });
  assert.match(placeholderRes.text, /AcmeTool compiles TypeScript config files/i);
});

test("buildEditorialTldr never pads sparse or missing README repos with fabricated claims", () => {
  const sparse = buildEditorialTldr({
    markdown: "",
    repo: {
      repo: "acme/tiny",
      line: "Minimal CSV column printer",
      language: "C",
      license: "ISC",
    },
  });
  const words = sparse.text.split(/\s+/).length;
  assert.ok(words <= 25, `Expected concise factual fallback, got ${words} words: ${sparse.text}`);
  assert.match(sparse.text, /Minimal CSV column printer/i);
  assert.ok(sparse.text.endsWith("License: ISC."));
});
