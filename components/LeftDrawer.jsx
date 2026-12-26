"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Button, { buttonClass } from "@/components/Button";
import GithuntLogo from "@/components/GithuntLogo";
import {
  CloseIcon,
  InfoIcon,
  MailIcon,
  SettingsIcon,
} from "@/components/Icons";
import { useRepos } from "@/components/RepoProvider";
import { formatSlugTitle } from "@/lib/repos";

export default function LeftDrawer() {
  const router = useRouter();
  const {
    pathname,
    leftDrawerOpen,
    setLeftDrawerOpen,
    effectiveBrowse,
    effectiveArea,
    setBrowseMode,
    browseCounts,
    loading,
    facetOptions,
    globalAreas,
    filters,
    setFilter,
    clearFilters,
    settings,
    setNewsletterOpen,
    setSettingsOpen,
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
    { id: "all", label: "Explore", count: browseCounts.all },
    { id: "trending", label: "Rising Fast", count: browseCounts.trending },
    { id: "hidden_gems", label: "Hidden gems", count: browseCounts.hidden_gems },
    { id: "new_week", label: "New Releases", count: browseCounts.new_week },
    {
      id: "multi_picked",
      label: "Picked more than once",
      count: browseCounts.multi_picked,
    },
    {
      id: "alternatives",
      label: "SaaS Alternatives",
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
    setLeftDrawerOpen(false);
    if (modeId === "trending") {
      router.push("/trending");
      return;
    }
    if (modeId === "alternatives") {
      router.push("/alternatives");
      return;
    }
    setBrowseMode(modeId);
    if (pathname !== "/") {
      router.push(modeId === "all" ? "/" : `/?f=${encodeURIComponent(modeId)}`);
    }
  };

  const handleAreaSelect = (areaSlug) => {
    clearFilters();
    setLeftDrawerOpen(false);
    router.push(`/area/${encodeURIComponent(areaSlug)}`);
  };

  const handleSubareaSelect = (subSlug) => {
    setFilter("subarea", filters.subarea === subSlug ? "" : subSlug);
    setLeftDrawerOpen(false);
  };

  const handleFacetSelect = (key, value) => {
    clearFilters();
    setBrowseMode("all");
    setFilter(key, value);
    setLeftDrawerOpen(false);
    if (pathname !== "/") {
      const paramKey = key === "worksWith" ? "worksWith" : key;
      router.push(`/?${paramKey}=${encodeURIComponent(value)}`);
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
        className="flex h-full w-full max-w-[296px] flex-col overflow-y-auto border-r border-[#e5e7eb] bg-[#ffffff] text-[#111827] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6]"
      >
        {/* Drawer Header with Githunt Logo */}
        <div className="flex items-center justify-between border-b border-[#e5e7eb] px-4 py-3 dark:border-[#26292e]">
          <GithuntLogo size={28} showTagline />

          <Button
            variant="ghost"
            icon
            onClick={() => setLeftDrawerOpen(false)}
            aria-label="Close navigation drawer"
          >
            <CloseIcon size={15} />
          </Button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {/* Browse Section */}
          <section>
            <div className="mb-2 px-2.5 text-xs font-medium text-[#6b7280] dark:text-[#9ca3af]">
              Browse
            </div>
            <ul className="space-y-1">
              {browseItems.map((item) => {
                const isActive =
                  effectiveBrowse === item.id &&
                  !effectiveArea &&
                  !filters.form &&
                  !filters.worksWith;
                return (
                  <li key={item.id}>
                    <Button
                      variant="ghost"
                      active={isActive}
                      align="between"
                      onClick={() => handleBrowseSelect(item.id)}
                      className="w-full"
                    >
                      <span>{item.label}</span>
                      {loading ? (
                        <span
                          aria-hidden="true"
                          className="inline-block h-3 w-7 animate-pulse rounded bg-[#e5e7eb] dark:bg-[#26292e]"
                        />
                      ) : (
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isActive
                              ? "text-[#15803d] dark:text-emerald-400"
                              : "text-[#6b7280] dark:text-[#9ca3af]"
                          }`}
                        >
                          {item.count.toLocaleString()}
                        </span>
                      )}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Dynamic Areas (+ inline Subareas) / Forms / Works with Section */}
          <section>
            <div className="mb-2 px-2.5 text-xs font-medium text-[#6b7280] dark:text-[#9ca3af]">
              {sidebarSectionTitle}
            </div>
            <ul className="space-y-1">
              {settings.sidebarShows === "forms" &&
                facetOptions.forms.map((f) => {
                  const active = filters.form === f.value;
                  return (
                    <li key={f.value}>
                      <Button
                        variant="ghost"
                        active={active}
                        align="between"
                        onClick={() => handleFacetSelect("form", f.value)}
                        className="w-full"
                      >
                        <span>{formatSlugTitle(f.value)}</span>
                        <span className="font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                          {f.count.toLocaleString()}
                        </span>
                      </Button>
                    </li>
                  );
                })}

              {settings.sidebarShows === "worksWith" &&
                facetOptions.worksWith.slice(0, 20).map((w) => {
                  const active = filters.worksWith === w.value;
                  return (
                    <li key={w.value}>
                      <Button
                        variant="ghost"
                        active={active}
                        align="between"
                        onClick={() => handleFacetSelect("worksWith", w.value)}
                        className="w-full"
                      >
                        <span>{formatSlugTitle(w.value)}</span>
                        <span className="font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                          {w.count.toLocaleString()}
                        </span>
                      </Button>
                    </li>
                  );
                })}

              {settings.sidebarShows === "areas" &&
                globalAreas.map((area) => {
                  const active = effectiveArea === area.value.toLowerCase();
                  return (
                    <li key={area.value}>
                      <Button
                        variant="ghost"
                        active={active}
                        align="between"
                        onClick={() => handleAreaSelect(area.value)}
                        className="w-full"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                              active
                                ? "bg-[#15803d] dark:bg-emerald-400"
                                : "bg-[#9ca3af] dark:bg-[#6b7280]"
                            }`}
                          />
                          <span className="truncate">{area.label}</span>
                        </span>
                        <span className="font-mono text-[11px] text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                          {area.count.toLocaleString()}
                        </span>
                      </Button>

                      {active && facetOptions.subareas.length > 0 && (
                        <ul className="mt-1 ml-4 space-y-1 border-l border-[#e5e7eb] pl-2 dark:border-[#26292e]">
                          {facetOptions.subareas.map((sub) => {
                            const subActive =
                              filters.subarea.toLowerCase() ===
                              sub.value.toLowerCase();
                            return (
                              <li key={sub.value}>
                                <Button
                                  variant="ghost"
                                  active={subActive}
                                  align="between"
                                  onClick={() => handleSubareaSelect(sub.value)}
                                  className="w-full"
                                >
                                  <span className="truncate">
                                    {formatSlugTitle(sub.value)}
                                  </span>
                                  <span className="font-mono text-[10px] tabular-nums">
                                    {sub.count}
                                  </span>
                                </Button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
            </ul>
          </section>

          {/* Mobile Utility Actions (moved out of header on < sm to avoid clipping) */}
          <section className="border-t border-[#e5e7eb] pt-4 sm:hidden dark:border-[#26292e]">
            <div className="mb-2 px-2.5 text-xs font-medium text-[#6b7280] dark:text-[#9ca3af]">
              More
            </div>
            <div className="space-y-1">
              <Button
                variant="ghost"
                align="start"
                onClick={() => {
                  setLeftDrawerOpen(false);
                  setNewsletterOpen(true);
                }}
                className="w-full"
              >
                <MailIcon size={15} className="text-[#6b7280]" />
                <span>Newsletter</span>
              </Button>

              <Link
                href="/how"
                onClick={() => setLeftDrawerOpen(false)}
                className={buttonClass({
                  variant: "ghost",
                  align: "start",
                  className: "w-full",
                })}
              >
                <InfoIcon size={15} className="text-[#6b7280]" />
                <span>How Githunt works</span>
              </Link>

              <Button
                variant="ghost"
                align="start"
                onClick={() => {
                  setLeftDrawerOpen(false);
                  setSettingsOpen(true);
                }}
                className="w-full"
              >
                <SettingsIcon size={15} className="text-[#6b7280]" />
                <span>Settings</span>
              </Button>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
