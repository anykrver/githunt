import fs from "node:fs/promises";
import path from "node:path";
import { extractReposList } from "@/lib/repos";

function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(request) {
  const origin = new URL(request.url).origin;
  let repos = [];

  try {
    const filePath = path.join(process.cwd(), "public", "data", "repos.json");
    const raw = await fs.readFile(filePath, "utf-8");
    repos = extractReposList(JSON.parse(raw)).slice(0, 50);
  } catch {
    repos = [];
  }

  const itemsXml = repos
    .map((repo) => {
      const link = `${origin}/?page=${encodeURIComponent(repo.repo)}`;
      const title = escapeXml(repo.repo);
      const weekStars = repo.starsThisWeek ?? repo.stars_week ?? 0;
      const description = escapeXml(
        `${repo.line || repo.description || ""} (${repo.stars || 0} stars, +${weekStars}/wk)`
      );
      const pubDate =
        repo.pushedAt || repo.pushed_at || repo.firstSeen || repo.picked_at;
      const dateTag = pubDate
        ? `<pubDate>${new Date(pubDate).toUTCString()}</pubDate>`
        : "";

      return `    <item>
      <title>${title}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="false">${title}</guid>
      <description>${description}</description>
      ${dateTag}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Githunt</title>
    <link>${escapeXml(origin)}</link>
    <description>Open-source repos worth a look, gathered from across the web and refreshed every two days.</description>
${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
}
