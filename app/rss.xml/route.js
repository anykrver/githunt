import { getRepoPath } from "@/lib/repos";
import { SITE_URL } from "@/lib/seo";
import { getAllReposCached } from "@/lib/serverRepos";

function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const { repos: allRepos } = await getAllReposCached();
  const repos = allRepos.slice(0, 50);

  const itemsXml = repos
    .map((repo) => {
      const link = `${SITE_URL}${getRepoPath(repo.repo)}`;
      const title = escapeXml(repo.repo);
      const weekStars = repo.starsThisWeek ?? 0;
      const description = escapeXml(
        `${repo.line || repo.description || ""} (${repo.stars || 0} stars, +${weekStars}/wk)`
      );
      const pubDate = repo.pushedAt || repo.firstSeen;
      const dateMs = pubDate ? Date.parse(pubDate) : NaN;
      const dateTag = !Number.isNaN(dateMs)
        ? `<pubDate>${new Date(dateMs).toUTCString()}</pubDate>`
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
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Githunt</title>
    <link>${escapeXml(SITE_URL)}</link>
    <atom:link href="${escapeXml(`${SITE_URL}/rss.xml`)}" rel="self" type="application/rss+xml" />
    <description>Open-source repos worth a look, gathered from across the web and refreshed daily.</description>
${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
