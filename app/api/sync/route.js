import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { normalizeAndSortRepos, SOURCE_DATA_URL } from "@/lib/repos";

export async function GET() {
  try {
    const response = await fetch(SOURCE_DATA_URL, {
      cache: "no-store",
      headers: {
        "User-Agent": "githunt-sync/1.0",
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: `Upstream starwire fetch failed with status ${response.status}`,
        },
        { status: 502 }
      );
    }

    const payload = await response.json();
    const repos = normalizeAndSortRepos(payload);
    const syncedAt = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
    const count = repos.length;

    const outputPath = path.join(process.cwd(), "public", "data", "repos.json");
    try {
      await fs.mkdir(path.dirname(outputPath), { recursive: true });
      await fs.writeFile(
        outputPath,
        `${JSON.stringify({ synced_at: syncedAt, total: count, repos }, null, 2)}\n`,
        "utf-8"
      );
      return NextResponse.json({
        ok: true,
        count,
        synced_at: syncedAt,
      });
    } catch (writeErr) {
      if (writeErr?.code === "EROFS" || writeErr?.code === "EACCES") {
        return NextResponse.json({
          ok: true,
          count,
          synced_at: syncedAt,
          persisted: false,
          repos,
        });
      }
      throw writeErr;
    }
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err?.message || "Failed to sync repositories.",
      },
      { status: 500 }
    );
  }
}
