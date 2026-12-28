import { EMPTY_FILTERS } from "./catalogEngine.js";
import { safeDecodeURIComponent } from "./repos.js";

const VALID_BROWSE_MODES = new Set([
  "all",
  "trending",
  "hidden_gems",
  "new_week",
  "multi_picked",
  "alternatives",
  "collections",
  "saved",
]);

const VALID_SORTS = new Set([
  "worth",
  "stars_today",
  "most_picked",
  "trending",
  "most_stars",
  "newest_picks",
  "recently_updated",
  "recently_saved",
  "best_match",
]);

export function parseCatalogUrlState(searchString = "", pathname = "/") {
  const params = new URLSearchParams(searchString || "");

  const fParam = params.get("f") || "";
  const colParam = params.get("col") ? params.get("col").trim() : null;
  let browseMode = VALID_BROWSE_MODES.has(fParam) ? fParam : "all";
  if (pathname === "/trending") browseMode = "trending";
  if (pathname === "/alternatives") browseMode = "alternatives";
  if (pathname === "/collections" || colParam) browseMode = "collections";

  const sortParam = params.get("sort") || "";
  const sortOverride = VALID_SORTS.has(sortParam) ? sortParam : null;

  const q = params.get("q") || "";
  const page = params.get("page") ? params.get("page").trim() : null;

  let area = params.get("a") || "";
  if (pathname?.startsWith("/area/")) {
    area = safeDecodeURIComponent(pathname.slice("/area/".length));
  }

  const filters = {
    ...EMPTY_FILTERS,
    area,
    subarea: params.get("sa") || "",
    form: params.get("form") || "",
    platform: params.get("platform") || "",
    worksWith: params.get("worksWith") || "",
    theme: params.get("theme") || "",
    license: params.get("license") || "",
    setup: params.get("setup") || "",
    language: params.get("lang") || "",
    alternativeTo: params.get("alt") || "",
  };

  return {
    browseMode,
    sortOverride,
    searchQuery: q,
    filters,
    activePageSlug: page,
    activeCol: colParam,
  };
}

export function buildCatalogSearchParams({
  pathname = "/",
  browseMode = "all",
  sortOverride = null,
  searchQuery = "",
  filters = EMPTY_FILTERS,
}) {
  const params = new URLSearchParams();

  const isRouteScopedBrowse =
    pathname === "/trending" || pathname.startsWith("/alternatives");
  if (!isRouteScopedBrowse && browseMode && browseMode !== "all") {
    params.set("f", browseMode);
  }

  const isAreaRoute = pathname?.startsWith("/area/");
  if (!isAreaRoute && filters.area) {
    params.set("a", filters.area);
  }
  if (filters.subarea) params.set("sa", filters.subarea);
  if (filters.form) params.set("form", filters.form);
  if (filters.platform) params.set("platform", filters.platform);
  if (filters.worksWith) params.set("worksWith", filters.worksWith);
  if (filters.theme) params.set("theme", filters.theme);
  if (filters.license) params.set("license", filters.license);
  if (filters.setup) params.set("setup", filters.setup);
  if (filters.language) params.set("lang", filters.language);
  if (!pathname.startsWith("/alternatives/") && filters.alternativeTo) {
    params.set("alt", filters.alternativeTo);
  }

  if (searchQuery.trim()) {
    params.set("q", searchQuery);
  }

  if (sortOverride) {
    params.set("sort", sortOverride);
  }

  return params.toString();
}
