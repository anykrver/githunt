import fs from "node:fs/promises";
import path from "node:path";
import DirectoryView from "@/components/DirectoryView";
import { computeBrowseCounts } from "@/lib/catalogEngine";
import { extractReposList, normalizeRepo } from "@/lib/repos";

async function loadInitialCatalogStats() {
  "use cache";
  try {
    const filePath = path.join(process.cwd(), "public", "data", "repos.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const list = extractReposList(JSON.parse(raw))
      .filter((item) => item && typeof item === "object")
      .map(normalizeRepo)
      .filter((item) => Boolean(item.repo));

    let maxDate = "";
    for (const r of list) {
      const d = (r.pushedAt || r.firstSeen || "").slice(0, 10);
      if (d > maxDate) maxDate = d;
    }

    const parsedMaxMs = maxDate ? Date.parse(`${maxDate}T00:00:00Z`) : NaN;
    const referenceNowMs = Number.isNaN(parsedMaxMs)
      ? Date.parse("2026-12-22T00:00:00Z")
      : parsedMaxMs;

    const counts = computeBrowseCounts(list, {
      hideAi: false,
      savedMap: {},
      referenceNowMs,
    });

    return {
      initialBrowseCounts: counts,
      initialTotalCount: list.length,
      initialLatestDate: maxDate || null,
    };
  } catch {
    return {
      initialBrowseCounts: null,
      initialTotalCount: null,
      initialLatestDate: null,
    };
  }
}

export default async function HomePage() {
  const { initialBrowseCounts, initialTotalCount, initialLatestDate } =
    await loadInitialCatalogStats();

  return (
    <DirectoryView
      mode="all"
      initialBrowseCounts={initialBrowseCounts}
      initialTotalCount={initialTotalCount}
      initialLatestDate={initialLatestDate}
    />
  );
}
