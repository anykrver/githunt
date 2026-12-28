import assert from "node:assert/strict";
import test from "node:test";

const BASE_URL = (process.env.INTEGRATION_BASE_URL || "http://127.0.0.1:3000").replace(
  /\/+$/,
  ""
);

const HTML_ROUTES = [
  "/",
  "/trending",
  "/alternatives",
  "/alternatives/Notion",
  "/collections",
  "/areas",
  "/how",
  "/privacy",
  "/sitemap",
  "/repo/anomalyco/blood",
];

test("core SSR routes return HTTP 200 with HTML shell and main landmark", async () => {
  for (const route of HTML_ROUTES) {
    const res = await fetch(`${BASE_URL}${route}`);
    assert.equal(res.status, 200, `Expected 200 for ${route}, got ${res.status}`);
    const contentType = res.headers.get("content-type") || "";
    assert.match(
      contentType,
      /text\/html/i,
      `Expected text/html for ${route}, got ${contentType}`
    );
    const html = await res.text();
    assert.match(html, /<main[^>]*id="main-content"/i, `Missing #main-content on ${route}`);
    assert.match(html, /<footer\b/i, `Missing <footer> on ${route}`);
  }
});

test("catalog data endpoint serves valid non-empty JSON with unique slugs", async () => {
  const res = await fetch(`${BASE_URL}/data/repos.json`);
  assert.equal(res.status, 200, `Expected 200 for /data/repos.json, got ${res.status}`);
  const data = await res.json();
  assert.ok(Array.isArray(data) && data.length > 0, "repos.json must be a non-empty array");

  const slugs = data.map((r) => String(r?.repo || "").toLowerCase()).filter(Boolean);
  assert.equal(slugs.length, data.length, "Every repo entry must have a repo slug");
  assert.equal(new Set(slugs).size, slugs.length, "Repo slugs must be unique");
});

test("RSS feed returns valid XML with channel and item entries", async () => {
  const res = await fetch(`${BASE_URL}/rss.xml`);
  assert.equal(res.status, 200, `Expected 200 for /rss.xml, got ${res.status}`);
  const contentType = res.headers.get("content-type") || "";
  assert.match(contentType, /xml/i, `Expected XML content-type for /rss.xml, got ${contentType}`);
  const xml = await res.text();
  assert.match(xml, /<rss version="2\.0"/, "RSS feed must declare version 2.0");
  assert.match(xml, /<channel>/, "RSS feed must include <channel>");
  assert.match(xml, /<item>/, "RSS feed must include at least one <item>");
});

test("sitemap.xml and robots.txt are served cleanly", async () => {
  const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`);
  assert.equal(sitemapRes.status, 200, `Expected 200 for /sitemap.xml, got ${sitemapRes.status}`);
  const sitemapXml = await sitemapRes.text();
  assert.match(sitemapXml, /<urlset/, "sitemap.xml must contain <urlset>");

  const robotsRes = await fetch(`${BASE_URL}/robots.txt`);
  assert.equal(robotsRes.status, 200, `Expected 200 for /robots.txt, got ${robotsRes.status}`);
  const robotsTxt = await robotsRes.text();
  assert.match(robotsTxt, /Sitemap:/i, "robots.txt must declare a Sitemap directive");
});

test("legacy query redirects resolve permanently", async () => {
  const colRes = await fetch(`${BASE_URL}/?col=all`, { redirect: "manual" });
  assert.ok(
    colRes.status === 301 || colRes.status === 308,
    `Expected 301/308 for /?col=all, got ${colRes.status}`
  );
  const colLocation = new URL(colRes.headers.get("location") || "", BASE_URL);
  assert.equal(colLocation.pathname, "/collections");

  const altRes = await fetch(`${BASE_URL}/?alt=Notion`, { redirect: "manual" });
  assert.ok(
    altRes.status === 301 || altRes.status === 308,
    `Expected 301/308 for /?alt=Notion, got ${altRes.status}`
  );
  const altLocation = new URL(altRes.headers.get("location") || "", BASE_URL);
  assert.equal(altLocation.pathname, "/alternatives/Notion");
});

test("POST /api/newsletter fails closed for unconfigured or invalid requests", async () => {
  const res = await fetch(`${BASE_URL}/api/newsletter`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "not-an-email" }),
  });
  assert.ok(
    res.status === 400 || res.status === 503,
    `Expected 400 (invalid email) or 503 (missing BEEHIIV_API_KEY), got ${res.status}`
  );
  const body = await res.json();
  assert.equal(body.ok, false, "Expected ok: false response body");
});

test("GET /api/sync fails closed without valid CRON_SECRET", async () => {
  const res = await fetch(`${BASE_URL}/api/sync`);
  assert.ok(
    res.status === 401 || res.status === 503,
    `Expected 401 (unauthorized) or 503 (missing CRON_SECRET), got ${res.status}`
  );
  const body = await res.json();
  assert.equal(body.ok, false, "Expected ok: false response body");
});
