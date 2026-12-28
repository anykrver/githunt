import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import {
  extractReposList,
  normalizeRepo,
  SOURCE_DATA_URL,
} from "@/lib/repos";
import { buildEditorialTldr, isValidTldr } from "@/lib/readmeTldr";
import {
  atomicWriteJson,
  dedupeMergeAndRank,
  fetchWithRetry,
  withSyncLock,
} from "@/lib/syncUtils";

const SYNC_LOCK_KEY = "api:sync:repos";
const MAX_CATASTROPHIC_DROP_RATIO = 0.5;
const MIN_CATALOG_FOR_DROP_GUARD = 20;

function isAuthorized(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const authHeader = request.headers.get("authorization") || "";
  const expected = `Bearer ${secret}`;
  const actualBuf = Buffer.from(authHeader);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function applyMetadataTldrsForNewRepos(ranked, existingBySlug) {
  let tldrsGenerated = 0;
  const enriched = ranked.map((repo) => {
    const key = String(repo?.repo || "").toLowerCase();
    if (existingBySlug.has(key)) return repo;
    if (isValidTldr(repo?.breakdown?.tldr)) return repo;
    const generated = buildEditorialTldr({ repo });
    if (!isValidTldr(generated?.text)) return repo;
    tldrsGenerated += 1;
    return {
      ...repo,
      breakdown: {
        ...(repo.breakdown && typeof repo.breakdown === "object"
          ? repo.breakdown
          : {}),
        tldr: generated.text.trim(),
        tldr_source: "metadata",
      },
    };
  });
  return { enriched, tldrsGenerated };
}

export async function GET(request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json(
      { ok: false, error: "CRON_SECRET is not configured." },
      { status: 503 }
    );
  }

  if (!isAuthorized(request)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    return await withSyncLock(SYNC_LOCK_KEY, async () => {
      const outputPath = path.join(process.cwd(), "public", "data", "repos.json");
      let existingBySlug = new Map();

      try {
        const existingRaw = await fs.readFile(outputPath, "utf-8");
        const parsedExisting = JSON.parse(existingRaw);
        const existingList = extractReposList(parsedExisting);
        existingBySlug = new Map(
          existingList
            .filter((item) => item?.repo)
            .map((item) => [String(item.repo).toLowerCase(), normalizeRepo(item)])
        );
      } catch (readErr) {
        if (readErr?.code !== "ENOENT") {
          return NextResponse.json(
            {
              ok: false,
              error: `Existing repos.json could not be parsed safely (${readErr?.message || "unknown error"}); aborting sync to preserve data.`,
            },
            { status: 500 }
          );
        }
      }

      let payload;
      try {
        payload = await fetchWithRetry(SOURCE_DATA_URL, {
          cache: "no-store",
          headers: {
            "User-Agent": "githunt-sync/1.0",
          },
          timeoutMs: 15000,
          maxRetries: 3,
          baseDelayMs: 300,
          parse: "json",
        });
      } catch (fetchErr) {
        const status =
          fetchErr?.status === 429
            ? 429
            : fetchErr?.code === "TIMEOUT"
              ? 504
              : 502;
        return NextResponse.json(
          {
            ok: false,
            error: `Upstream starwire fetch failed: ${fetchErr?.message || "unknown error"}`,
          },
          { status }
        );
      }

      const rawItems = extractReposList(payload);
      if (!Array.isArray(rawItems) || rawItems.length === 0) {
        return NextResponse.json(
          {
            ok: false,
            error: "Upstream dataset was empty or malformed; keeping existing repos.json.",
          },
          { status: 502 }
        );
      }

      const { ranked, duplicatesSkipped } = dedupeMergeAndRank(
        rawItems,
        existingBySlug
      );
      const count = ranked.length;

      if (count === 0) {
        return NextResponse.json(
          {
            ok: false,
            error: "No valid repository records found in upstream payload; keeping existing repos.json.",
          },
          { status: 502 }
        );
      }

      const existingCount = existingBySlug.size;
      if (
        existingCount >= MIN_CATALOG_FOR_DROP_GUARD &&
        count < Math.floor(existingCount * MAX_CATASTROPHIC_DROP_RATIO)
      ) {
        return NextResponse.json(
          {
            ok: false,
            error: `Upstream count dropped unexpectedly from ${existingCount} to ${count}; keeping existing repos.json.`,
          },
          { status: 502 }
        );
      }

      // Ensure newly arriving repos immediately receive a valid metadata-grounded TL;DR.
      // Existing repos (especially curated/README-backed entries) are never overwritten.
      const { enriched, tldrsGenerated } = applyMetadataTldrsForNewRepos(
        ranked,
        existingBySlug
      );

      const syncedAt = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");

      try {
        await atomicWriteJson(outputPath, enriched);
        return NextResponse.json({
          ok: true,
          count,
          duplicates_skipped: duplicatesSkipped,
          tldrs_generated: tldrsGenerated,
          synced_at: syncedAt,
        });
      } catch (writeErr) {
        if (writeErr?.code === "EROFS" || writeErr?.code === "EACCES") {
          return NextResponse.json({
            ok: true,
            count,
            duplicates_skipped: duplicatesSkipped,
            tldrs_generated: tldrsGenerated,
            synced_at: syncedAt,
            persisted: false,
            repos: enriched,
          });
        }
        throw writeErr;
      }
    });
  } catch (err) {
    if (err?.code === "SYNC_LOCKED") {
      return NextResponse.json(
        {
          ok: false,
          error: "Sync already in progress. Try again shortly.",
        },
        { status: 409 }
      );
    }
    return NextResponse.json(
      {
        ok: false,
        error: err?.message || "Failed to sync repositories.",
      },
      { status: 500 }
    );
  }
}
