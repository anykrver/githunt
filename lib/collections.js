import collectionsData from "../data/collections.json" with { type: "json" };
import { calculateTrendingScore } from "./repos.js";

export const RAW_COLLECTIONS = Array.isArray(collectionsData)
  ? collectionsData
  : [];

/**
 * Score a candidate repository for a collection slot: favor established,
 * actively starred, high-momentum open-source alternatives.
 */
function scoreCandidate(repo) {
  const stars = Number(repo?.stars) || 0;
  const picks = Number(repo?.picks) || 0;
  const trending = calculateTrendingScore(repo);
  const starWeight = Math.log10(Math.max(stars, 10));
  return starWeight * 2 + picks * 0.4 + Math.min(trending, 30) * 0.12;
}

/**
 * Build a lookup map from lowercase commercial product name -> candidate repos
 * sorted by collection quality score.
 */
function buildAltLookup(repos) {
  const byProduct = new Map();
  for (const repo of repos || []) {
    if (!repo?.repo || !Array.isArray(repo.alternativeTo)) continue;
    for (const rawProduct of repo.alternativeTo) {
      const key = String(rawProduct || "").trim().toLowerCase();
      if (!key) continue;
      if (!byProduct.has(key)) byProduct.set(key, []);
      byProduct.get(key).push(repo);
    }
  }
  for (const candidates of byProduct.values()) {
    candidates.sort(
      (a, b) =>
        scoreCandidate(b) - scoreCandidate(a) ||
        (b.stars || 0) - (a.stars || 0)
    );
  }
  return byProduct;
}

export const FEATURED_COLLECTION_IDS = [
  "solopreneurs",
  "designers",
  "freelancers",
  "saas-founders",
  "ai-builders",
  "privacy-minded",
];

function resolveCollectionEntry(col, byProduct) {
  const usedSlugs = new Set();
  const picks = [];

  for (const entry of col.needs || []) {
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const [need, ...products] = entry;
    const cleanProducts = products
      .map((p) => String(p || "").trim())
      .filter(Boolean);

    const candidates = [];
    const seenCandidates = new Set();
    for (const product of cleanProducts) {
      const matches = byProduct.get(product.toLowerCase()) || [];
      for (const repo of matches) {
        const slugKey = String(repo.repo).toLowerCase();
        if (seenCandidates.has(slugKey)) continue;
        seenCandidates.add(slugKey);
        candidates.push(repo);
      }
    }

    candidates.sort(
      (a, b) =>
        scoreCandidate(b) - scoreCandidate(a) || (b.stars || 0) - (a.stars || 0)
    );

    const chosen =
      candidates.find((r) => !usedSlugs.has(String(r.repo).toLowerCase())) ||
      null;

    if (chosen) {
      usedSlugs.add(String(chosen.repo).toLowerCase());
      picks.push({
        need: String(need || "").trim(),
        products: cleanProducts,
        repo: chosen,
      });
    }
  }

  return {
    id: col.id,
    title: col.title,
    intro: col.intro,
    totalNeeds: Array.isArray(col.needs) ? col.needs.length : 0,
    picks,
  };
}

/**
 * Resolve every curated collection in data/collections.json against the live
 * repository catalog so each need gets the top-ranked non-duplicate repo.
 */
export function resolveCollections(repos) {
  const byProduct = buildAltLookup(repos);
  return RAW_COLLECTIONS.map((col) => resolveCollectionEntry(col, byProduct));
}

/**
 * Resolve a compact ordered subset of collections for discovery sidebars and
 * homepage showcases.
 */
export function resolveFeaturedCollections(
  repos,
  ids = FEATURED_COLLECTION_IDS
) {
  const byId = new Map(
    RAW_COLLECTIONS.map((col) => [String(col.id || "").toLowerCase(), col])
  );
  const selected = ids
    .map((id) => byId.get(String(id || "").toLowerCase()))
    .filter(Boolean);
  if (selected.length === 0) return [];
  const byProduct = buildAltLookup(repos);
  return selected.map((col) => resolveCollectionEntry(col, byProduct));
}

/**
 * Convert a resolved collection into a lean display summary for homepage and
 * sidebar cards without serializing full nested repository records.
 */
export function summarizeCollectionCard(col) {
  const picks = Array.isArray(col?.picks) ? col.picks : [];
  const seenProducts = new Set();
  const replacedProducts = [];

  for (const pick of picks) {
    for (const product of pick?.products || []) {
      const clean = String(product || "").trim();
      const key = clean.toLowerCase();
      if (!clean || seenProducts.has(key)) continue;
      seenProducts.add(key);
      replacedProducts.push(clean);
    }
  }

  return {
    id: col.id,
    title: col.title,
    intro: col.intro,
    toolsCount: picks.length,
    replacedTotal: replacedProducts.length,
    replacedPreview: replacedProducts.slice(0, 3).join(", "),
    previewRepos: picks.slice(0, 4).map((pick) => ({
      repo: pick.repo.repo,
      ownerId: pick.repo.ownerId || null,
    })),
  };
}

export function getCollectionById(repos, id) {
  const target = String(id || "").trim().toLowerCase();
  if (!target || target === "all") return null;
  const resolved = resolveCollections(repos);
  return resolved.find((col) => col.id.toLowerCase() === target) || null;
}
