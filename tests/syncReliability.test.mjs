import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { isValidTldr } from "../lib/readmeTldr.js";
import { fetchRepoSignals, resetGithubApiCooldown } from "../lib/repoSignals.js";
import {
  atomicWriteJson,
  dedupeMergeAndRank,
  fetchWithRetry,
  isValidBreakdown,
  mergeRepoSafely,
  withSyncLock,
} from "../lib/syncUtils.js";

test("isValidTldr and isValidBreakdown reject empty, placeholder, HTML, and error strings", () => {
  assert.equal(isValidTldr(""), false);
  assert.equal(isValidTldr("   "), false);
  assert.equal(isValidTldr(null), false);
  assert.equal(isValidTldr("Too short"), false);
  assert.equal(isValidTldr("No summary available."), false);
  assert.equal(isValidTldr("Error: rate limit exceeded while generating summary"), false);
  assert.equal(isValidTldr("<p>Broken HTML output from failed model</p>"), false);
  assert.equal(isValidTldr("TODO: write a summary later"), false);
  assert.equal(
    isValidTldr("todo.txt — A complete primer on the whys and hows of todo.txt."),
    true
  );
  assert.equal(
    isValidTldr("OpenClaw is a self-hosted personal AI assistant that runs locally."),
    true
  );

  assert.equal(isValidBreakdown(null), false);
  assert.equal(isValidBreakdown({}), false);
  assert.equal(isValidBreakdown({ tldr: "" }), false);
  assert.equal(
    isValidBreakdown({
      tldr: "OpenClaw is a self-hosted personal AI assistant that runs locally.",
    }),
    true
  );
});

test("mergeRepoSafely handles new repos, existing updates, and never overwrites valid content with empty/failed AI output", () => {
  // New repo
  const created = mergeRepoSafely({
    repo: "acme/alpha",
    description: "Fast JSON validator in Rust",
    stars: 420,
    starsToday: 25,
    starsThisWeek: 110,
    language: "Rust",
    license: "MIT",
  });
  assert.equal(created.repo, "acme/alpha");
  assert.equal(created.stars, 420);
  assert.equal(created.breakdown, null);

  // Existing valid curated record
  const existing = {
    ...created,
    rank: 5,
    lastVerified: "2026-12-01",
    alternativeTo: ["AJV"],
    topics: ["json", "validator"],
    breakdown: {
      tldr: "Alpha validates JSON Schema drafts locally in Rust with zero external dependencies.",
    },
  };

  // Upstream returns updated stars + empty/failed breakdown + missing metadata
  const updated = mergeRepoSafely(
    {
      repo: "acme/alpha",
      description: "",
      stars: 500,
      language: null,
      license: "",
      topics: [],
      alternativeTo: [],
      breakdown: { tldr: "" }, // failed/empty AI response
    },
    existing
  );

  assert.equal(updated.stars, 500);
  assert.equal(updated.description, "Fast JSON validator in Rust");
  assert.equal(updated.language, "Rust");
  assert.equal(updated.license, "MIT");
  assert.deepEqual(updated.topics, ["json", "validator"]);
  assert.deepEqual(updated.alternativeTo, ["AJV"]);
  assert.equal(updated.lastVerified, "2026-12-01");
  assert.equal(updated.breakdown.tldr, existing.breakdown.tldr);
});

test("dedupeMergeAndRank deduplicates case-insensitively and is idempotent on repeat syncs", () => {
  const input = [
    { repo: "Acme/Tool", description: "CLI tool", stars: 100, starsToday: 10, starsThisWeek: 50 },
    {
      repo: "acme/tool",
      description: "Rich CLI tool for log inspection",
      stars: 120,
      starsToday: 10,
      starsThisWeek: 50,
      breakdown: { tldr: "Acme Tool inspects structured JSON logs from stdin in real time." },
    },
    { repo: "invalid-slug", description: "Should be skipped", stars: 999 },
    { repo: "beta/lib", description: "Small helper", stars: 50, starsToday: 2, starsThisWeek: 10 },
  ];

  const first = dedupeMergeAndRank(input);
  assert.equal(first.ranked.length, 2);
  assert.equal(first.duplicatesSkipped, 1);
  assert.equal(first.ranked[0].repo.toLowerCase(), "acme/tool");
  assert.equal(
    first.ranked[0].breakdown.tldr,
    "Acme Tool inspects structured JSON logs from stdin in real time."
  );

  // Repeat sync with identical data must be idempotent (same order, no dupes, rankDelta 0).
  const existingMap = new Map(first.ranked.map((r) => [r.repo.toLowerCase(), r]));
  const second = dedupeMergeAndRank(input, existingMap);
  assert.equal(second.ranked.length, 2);
  assert.equal(second.ranked[0].rank, 1);
  assert.equal(second.ranked[0].rankDelta, 0);
  assert.equal(second.ranked[1].rank, 2);
  assert.equal(second.ranked[1].rankDelta, 0);
});

test("fetchWithRetry retries on 429 rate limit and 503 transient errors with backoff", async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls += 1;
    if (calls === 1) {
      return new Response("rate limited", {
        status: 429,
        headers: { "retry-after": "0" },
      });
    }
    if (calls === 2) {
      return new Response("bad gateway", { status: 503 });
    }
    return new Response(JSON.stringify([{ repo: "ok/repo" }]), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  const data = await fetchWithRetry("https://example.test/repos.json", {
    fetchImpl: mockFetch,
    maxRetries: 3,
    baseDelayMs: 5,
    maxDelayMs: 20,
    randomFn: () => 0,
  });

  assert.equal(calls, 3);
  assert.deepEqual(data, [{ repo: "ok/repo" }]);
});

test("fetchWithRetry fails cleanly on malformed JSON without pointless retries and handles timeouts", async () => {
  let jsonCalls = 0;
  await assert.rejects(
    () =>
      fetchWithRetry("https://example.test/bad.json", {
        fetchImpl: async () => {
          jsonCalls += 1;
          return new Response("{not valid json", { status: 200 });
        },
        maxRetries: 3,
        baseDelayMs: 5,
      }),
    (err) => err.code === "MALFORMED_JSON"
  );
  assert.equal(jsonCalls, 1);

  let timeoutCalls = 0;
  await assert.rejects(
    () =>
      fetchWithRetry("https://example.test/slow.json", {
        fetchImpl: (_url, { signal }) =>
          new Promise((_, reject) => {
            timeoutCalls += 1;
            signal.addEventListener("abort", () => {
              const e = new Error("Aborted");
              e.name = "AbortError";
              reject(e);
            });
          }),
        timeoutMs: 25,
        maxRetries: 1,
        baseDelayMs: 5,
      }),
    (err) => err.code === "TIMEOUT"
  );
  assert.equal(timeoutCalls, 2);
});

test("withSyncLock blocks concurrent syncs and atomicWriteJson writes valid JSON safely", async () => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });

  const p1 = withSyncLock("test:lock", async () => {
    await gate;
    return "first";
  });

  await assert.rejects(
    () => withSyncLock("test:lock", async () => "second"),
    (err) => err.code === "SYNC_LOCKED"
  );

  release();
  assert.equal(await p1, "first");
  // Lock releases cleanly after completion.
  assert.equal(await withSyncLock("test:lock", async () => "third"), "third");

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "githunt-sync-test-"));
  const target = path.join(tmpDir, "repos.json");
  try {
    await atomicWriteJson(target, [{ repo: "acme/atomic", stars: 10 }]);
    const parsed = JSON.parse(await fs.readFile(target, "utf-8"));
    assert.deepEqual(parsed, [{ repo: "acme/atomic", stars: 10 }]);
    const files = await fs.readdir(tmpDir);
    assert.deepEqual(files, ["repos.json"]);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test("fetchRepoSignals sends User-Agent and optional token, respects 403 rate-limit cooldown, and falls back to raw", async () => {
  resetGithubApiCooldown();
  const baseNow = 1_700_000_000_000;
  const resetSec = Math.floor((baseNow + 120_000) / 1000);
  const calls = [];

  const mockFetch = async (url, init = {}) => {
    calls.push({ url, headers: init.headers || {} });
    if (url.startsWith("https://api.github.com/")) {
      return new Response("API rate limit exceeded", {
        status: 403,
        headers: {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(resetSec),
        },
      });
    }
    if (url.endsWith("/HEAD/README.md")) {
      return new Response("# Rate Limit Test\n\nFallback readme works.", { status: 200 });
    }
    return new Response("Not Found", { status: 404 });
  };

  try {
    const first = await fetchRepoSignals("acme", "rate-limit-one", undefined, {
      fetchImpl: mockFetch,
      githubToken: "test-token",
      userAgent: "githunt-test/1.0",
      nowMs: baseNow,
    });

    assert.match(first.readme, /Fallback readme works/);
    const firstApiCalls = calls.filter((c) => c.url.startsWith("https://api.github.com/"));
    const firstRawCalls = calls.filter((c) => c.url.startsWith("https://raw.githubusercontent.com/"));
    assert.equal(firstApiCalls.length, 4);
    assert.ok(firstRawCalls.length > 0);
    for (const c of firstApiCalls) {
      assert.equal(c.headers["User-Agent"], "githunt-test/1.0");
      assert.equal(c.headers.Authorization, "Bearer test-token");
      assert.equal(c.headers.Accept, "application/vnd.github+json");
    }
    for (const c of firstRawCalls) {
      assert.equal(c.headers.Authorization, undefined);
      assert.equal(c.headers["User-Agent"], "githunt-test/1.0");
    }

    // Subsequent call during cooldown window must skip api.github.com completely.
    const callsBeforeSecond = calls.length;
    const second = await fetchRepoSignals("acme", "rate-limit-two", undefined, {
      fetchImpl: mockFetch,
      githubToken: "test-token",
      userAgent: "githunt-test/1.0",
      nowMs: baseNow + 30_000,
    });
    assert.match(second.readme, /Fallback readme works/);
    const secondApiCalls = calls
      .slice(callsBeforeSecond)
      .filter((c) => c.url.startsWith("https://api.github.com/"));
    assert.equal(secondApiCalls.length, 0);

    // After X-RateLimit-Reset passes, api.github.com is probed again.
    const callsBeforeThird = calls.length;
    await fetchRepoSignals("acme", "rate-limit-three", undefined, {
      fetchImpl: mockFetch,
      nowMs: baseNow + 125_000,
    });
    const thirdApiCalls = calls
      .slice(callsBeforeThird)
      .filter((c) => c.url.startsWith("https://api.github.com/"));
    assert.equal(thirdApiCalls.length, 4);
  } finally {
    resetGithubApiCooldown();
  }
});
