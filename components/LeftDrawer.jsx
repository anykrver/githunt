"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useRepos } from "@/components/RepoProvider";
import { formatSlugTitle } from "@/lib/repos";

export default function LeftDrawer() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    leftDrawerOpen,
    setLeftDrawerOpen,
    browseMode,
    setBrowseMode,
    browseCounts,
    facetOptions,
    filters,
    setFilter,
    clearFilters,
    settings,
    closeFullPage,
    selectedRepo,
  } = useRepos();

  useEffect(() => {
    if (!leftDrawerOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setLeftDrawerOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [leftDrawerOpen, setLeftDrawerOpen]);

  if (!leftDrawerOpen) return null;

  const browseItems = [
    { id: "all", label: "All repos", count: browseCounts.all },
    { id: "trending", label: "Trending", count: browseCounts.trending },
    { id: "hidden_gems", label: "Hidden gems", count: browseCounts.hidden_gems },
    { id: "new_week", label: "New this week", count: browseCounts.new_week },
    {
      id: "multi_picked",
      label: "Picked more than once",
      count: browseCounts.multi_picked,
    },
    {
      id: "alternatives",
      label: "Alternatives",
      count: browseCounts.alternatives,
    },
    {
      id: "collections",
      label: "Collections",
      count: browseCounts.collections,
    },
    { id: "saved", label: "Saved", count: browseCounts.saved },
  ];

  const handleBrowseSelect = (modeId) => {
    clearFilters();
    setBrowseMode(modeId);
    if (selectedRepo) closeFullPage();
    setLeftDrawerOpen(false);
    if (pathname !== "/") {
      router.push("/");
    }
  };

  const handleAreaSelect = (areaSlug) => {
    clearFilters();
    setBrowseMode("all");
    setFilter("area", areaSlug);
    if (selectedRepo) closeFullPage();
    setLeftDrawerOpen(false);
    if (pathname !== "/") {
      router.push("/");
    }
  };

  const handleFacetSelect = (key, value) => {
    clearFilters();
    setBrowseMode("all");
    setFilter(key, value);
    if (selectedRepo) closeFullPage();
    setLeftDrawerOpen(false);
    if (pathname !== "/") {
      router.push("/");
    }
  };

  const sidebarSectionTitle =
    settings.sidebarShows === "forms"
      ? "Forms"
      : settings.sidebarShows === "worksWith"
        ? "Works with"
        : "Areas";

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Navigation drawer"
      onClick={() => setLeftDrawerOpen(false)}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[295px] flex-col overflow-y-auto border-r border-[#e5e7eb] bg-[#ffffff] text-[#111827] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6]"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#e5e7eb] px-4 py-3.5 dark:border-[#26292e]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ca8a04] text-sm font-bold text-white">
              ★
            </span>
            <div>
              <div className="text-sm font-bold tracking-tight">Githunt</div>
              <div className="text-[11px] text-[#6b7280] dark:text-[#9ca3af]">
                Repos worth a look
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLeftDrawerOpen(false)}
            aria-label="Close navigation drawer"
            className="flex h-7 w-7 items-center justify-center rounded-md text-xs text-[#6b7280] hover:bg-[#f4f5f6] hover:text-[#111827] dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6]"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {/* Browse Section */}
          <section>
            <div className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#6b7280] dark:text-[#9ca3af]">
              Browse
            </div>
            <ul className="space-y-0.5">
              {browseItems.map((item) => {
                const isActive =
                  pathname === "/" &&
                  browseMode === item.id &&
                  !filters.area &&
                  !filters.form &&
                  !filters.worksWith;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleBrowseSelect(item.id)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                        isActive
                          ? "bg-[#dcfce7] text-[#15803d] dark:bg-emerald-950/60 dark:text-emerald-400"
                          : "text-[#111827] hover:bg-[#f4f5f6] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                      }`}
                    >
                      <span>{item.label}</span>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          isActive
                            ? "text-[#15803d] dark:text-emerald-400"
                            : "text-[#6b7280] dark:text-[#9ca3af]"
                        }`}
                      >
                        {item.count.toLocaleString()}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Dynamic Areas / Forms / Works with Section */}
          <section>
            <div className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#6b7280] dark:text-[#9ca3af]">
              {sidebarSectionTitle}
            </div>
            <ul className="space-y-0.5">
              {settings.sidebarShows === "forms" &&
                facetOptions.forms.map((f) => {
                  const active = filters.form === f.value;
                  return (
                    <li key={f.value}>
                      <button
                        type="button"
                        onClick={() => handleFacetSelect("form", f.value)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                          active
                            ? "bg-[#dcfce7] font-medium text-[#15803d] dark:bg-emerald-950/60 dark:text-emerald-400"
                            : "text-[#111827] hover:bg-[#f4f5f6] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                        }`}
                      >
                        <span>{formatSlugTitle(f.value)}</span>
                        <span className="font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                          {f.count.toLocaleString()}
                        </span>
                      </button>
                    </li>
                  );
                })}

              {settings.sidebarShows === "worksWith" &&
                facetOptions.worksWith.slice(0, 20).map((w) => {
                  const active = filters.worksWith === w.value;
                  return (
                    <li key={w.value}>
                      <button
                        type="button"
                        onClick={() => handleFacetSelect("worksWith", w.value)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                          active
                            ? "bg-[#dcfce7] font-medium text-[#15803d] dark:bg-emerald-950/60 dark:text-emerald-400"
                            : "text-[#111827] hover:bg-[#f4f5f6] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                        }`}
                      >
                        <span>{formatSlugTitle(w.value)}</span>
                        <span className="font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                          {w.count.toLocaleString()}
                        </span>
                      </button>
                    </li>
                  );
                })}

              {settings.sidebarShows === "areas" &&
                facetOptions.areas.map((area) => {
                  const active = filters.area === area.value;
                  return (
                    <li key={area.value}>
                      <button
                        type="button"
                        onClick={() => handleAreaSelect(area.value)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                          active
                            ? "bg-[#dcfce7] font-medium text-[#15803d] dark:bg-emerald-950/60 dark:text-emerald-400"
                            : "text-[#111827] hover:bg-[#f4f5f6] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span aria-hidden="true">{area.emoji}</span>
                          <span className="truncate">{area.label}</span>
                        </span>
                        <span className="font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                          {area.count.toLocaleString()}
                        </span>
                      </button>
                    </li>
                  );
                })}
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}
