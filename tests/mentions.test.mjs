import assert from "node:assert/strict";
import test from "node:test";
import {
  formatMentionPoints,
  getMentionSourceLabel,
  normalizeMentionsPayload,
  selectBeingDiscussed,
} from "../lib/mentions.js";

const SAMPLE_REPOS = [
  { repo: "emberian/swarmholler", area: "productivity", ownerId: 704250 },
  { repo: "LEXUGE/robotic", area: "security", ownerId: 13804737 },
  { repo: "openai/math", area: "science", ownerId: 14957082 },
  { repo: "Vinay-Umrethe/heretic", area: "ai", ownerId: 175500353 },
  { repo: "old/repo", area: "dev", ownerId: 123 },
];

const SAMPLE_MENTIONS = {
  updated: "2026-12-25T03:36:42.103Z",
  repos: {
    "emberian/swarmholler": [
      {
        s: "reddit",
        t: "Search Anna's Archive locally",
        u: "https://www.reddit.com/r/DataHoarder/comments/abc/test/",
        p: 2114,
        c: 42,
        d: "2026-12-19",
        in: "r/DataHoarder",
      },
      {
        s: "reddit",
        t: "Lower score duplicate",
        u: "https://www.reddit.com/r/Piracy/comments/def/test/",
        p: 1781,
        c: 19,
        d: "2026-12-19",
        in: "DataHoarder",
      },
    ],
    "LEXUGE/robotic": [
      {
        s: "hn",
        t: "Block Anthropic traffic from your websites",
        u: "https://news.ycombinator.com/item?id=50976255",
        p: 1660,
        c: 656,
        d: "2026-12-20",
      },
    ],
    "openai/math": [
      {
        s: "reddit",
        t: "Older higher post",
        u: "https://www.reddit.com/r/Physics/comments/old/test/",
        p: 1673,
        c: 1202,
        d: "2026-10-06",
        in: "r/Physics",
      },
      {
        s: "reddit",
        t: "Recent post",
        u: "https://www.reddit.com/r/mathematics/comments/new/test/",
        p: 1173,
        c: 300,
        d: "2026-12-12",
        in: "r/mathematics",
      },
    ],
    "Vinay-Umrethe/heretic": [
      {
        s: "reddit",
        t: "Development transferred",
        u: "https://www.reddit.com/r/LocalLLaMA/comments/heretic/test/",
        p: 1162,
        c: 87,
        d: "2026-12-01",
        in: "r/LocalLLaMA",
      },
    ],
    "old/repo": [
      {
        s: "hn",
        t: "Ancient viral post",
        u: "https://news.ycombinator.com/item?id=1",
        p: 5000,
        c: 900,
        d: "2025-01-01",
      },
    ],
    "invalid/url": [
      {
        s: "hn",
        t: "Unsafe link",
        u: "javascript:alert(1)",
        p: 9999,
        c: 1,
        d: "2026-12-24",
      },
    ],
  },
};

test("normalizeMentionsPayload filters invalid URLs and normalizes subreddits", () => {
  const normalized = normalizeMentionsPayload(SAMPLE_MENTIONS);
  assert.equal(normalized.repos["invalid/url"], undefined);
  assert.equal(
    normalized.repos["emberian/swarmholler"][1].subreddit,
    "r/DataHoarder"
  );
  assert.equal(normalized.repos["lexuge/robotic"][0].site, "hn");
});

test("selectBeingDiscussed prefers recent posts per repo and sorts by points", () => {
  const items = selectBeingDiscussed(SAMPLE_REPOS, SAMPLE_MENTIONS, {
    limit: 4,
    hideAi: false,
    maxAgeDays: 30,
  });
  assert.deepEqual(
    items.map((item) => item.repo.repo),
    [
      "emberian/swarmholler",
      "LEXUGE/robotic",
      "openai/math",
      "Vinay-Umrethe/heretic",
    ]
  );
  assert.equal(items[2].post.subreddit, "r/mathematics");
});

test("selectBeingDiscussed respects hideAi and backfills older posts", () => {
  const items = selectBeingDiscussed(SAMPLE_REPOS, SAMPLE_MENTIONS, {
    limit: 4,
    hideAi: true,
    maxAgeDays: 30,
  });
  assert.deepEqual(
    items.map((item) => item.repo.repo),
    ["emberian/swarmholler", "LEXUGE/robotic", "openai/math", "old/repo"]
  );
});

test("selectBeingDiscussed handles already-normalized payloads idempotently", () => {
  const normalized = normalizeMentionsPayload(SAMPLE_MENTIONS);
  const items = selectBeingDiscussed(SAMPLE_REPOS, normalized, {
    limit: 4,
    hideAi: false,
    maxAgeDays: 30,
  });
  assert.deepEqual(
    items.map((item) => item.repo.repo),
    [
      "emberian/swarmholler",
      "LEXUGE/robotic",
      "openai/math",
      "Vinay-Umrethe/heretic",
    ]
  );
  assert.equal(items[0].post.points, 2114);
  assert.equal(items[0].post.subreddit, "r/DataHoarder");
});

test("format helpers produce snippet-matching labels", () => {
  assert.equal(getMentionSourceLabel({ site: "hn" }), "Hacker News");
  assert.equal(
    getMentionSourceLabel({ site: "reddit", subreddit: "r/DataHoarder" }),
    "r/DataHoarder"
  );
  assert.equal(formatMentionPoints(2114), "2.1k points");
  assert.equal(formatMentionPoints(1660), "1.7k points");
  assert.equal(formatMentionPoints(1), "1 point");
});
