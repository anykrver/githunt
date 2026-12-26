import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import {
  calculateTrendingScore,
  extractReposList,
  normalizeRepo,
  SOURCE_DATA_URL,
} from "@/lib/repos";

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

function serializeRepoRecord(item) {
  return {
    ...item,
    stars_today: item.starsToday ?? 0,
    stars_week: item.starsThisWeek ?? 0,
    created_at: item.createdAt ?? null,
    trending_score: Number(calculateTrendingScore(item).toFixed(4)),
    rank: item.rank ?? null,
    prev_rank: item.prevRank ?? null,
    rank_delta: item.rankDelta ?? 0,
  };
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

    const outputPath = path.join(process.cwd(), "public", "data", "repos.json");
    let existingBySlug = new Map();
    try {
      const existingRaw = await fs.readFile(outputPath, "utf-8");
      const existingList = extractReposList(JSON.parse(existingRaw));
      existingBySlug = new Map(
        existingList
          .filter((item) => item?.repo)
          .map((item) => [String(item.repo).toLowerCase(), normalizeRepo(item)])
      );
    } catch {
      existingBySlug = new Map();
    }

    const payload = await response.json();
    const rawItems = extractReposList(payload);
    const merged = rawItems
      .filter((item) => item && typeof item === "object")
      .map((raw) => {
        const normalized = normalizeRepo(raw);
        const existing = existingBySlug.get(normalized.repo.toLowerCase());
        const starsToday =
          normalized.starsToday ??
          existing?.starsToday ??
          0;
        const starsThisWeek =
          normalized.starsThisWeek || existing?.starsThisWeek || 0;
        const prevRank = existing?.rank ?? normalized.prevRank ?? null;
        const trendingScore = Number(
          calculateTrendingScore({
            stars: normalized.stars,
            starsToday,
            starsThisWeek,
          }).toFixed(4)
        );
        return {
          ...normalized,
          starsToday,
          starsThisWeek,
          trendingScore,
          prevRank,
          lastVerified: normalized.lastVerified || existing?.lastVerified || null,
          breakdown: normalized.breakdown || existing?.breakdown || null,
          alternativeTo:
            normalized.alternativeTo?.length > 0
              ? normalized.alternativeTo
              : existing?.alternativeTo || [],
        };
      })
      .filter((item) => Boolean(item.repo));

    merged.sort(
      (a, b) =>
        calculateTrendingScore(b) - calculateTrendingScore(a) ||
        b.starsThisWeek - a.starsThisWeek ||
        b.stars - a.stars
    );

    const ranked = merged.map((item, idx) => {
      const rank = idx + 1;
      const prevRank = item.prevRank ?? null;
      return serializeRepoRecord({
        ...item,
        rank,
        prevRank,
        rankDelta: prevRank !== null ? prevRank - rank : 0,
      });
    });

    const syncedAt = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
    const count = ranked.length;
    if (count === 0) {
      return NextResponse.json(
        {
          ok: false,
          error: "Upstream dataset was empty; keeping existing repos.json.",
        },
        { status: 502 }
      );
    }

    try {
      await fs.mkdir(path.dirname(outputPath), { recursive: true });
      await fs.writeFile(
        outputPath,
        `${JSON.stringify(ranked, null, 2)}\n`,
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
          repos: ranked,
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
