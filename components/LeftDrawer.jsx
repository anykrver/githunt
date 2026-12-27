"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Button, { buttonClass } from "@/components/Button";
import GithuntLogo from "@/components/GithuntLogo";
import {
  BookIcon,
  BookmarkIcon,
  CheckSquareIcon,
  ClockIcon,
  CloseIcon,
  CompassIcon,
  CpuIcon,
  CreditCardIcon,
  DatabaseIcon,
  FlaskIcon,
  GamepadIcon,
  GemIcon,
  GlobeIcon,
  ImageIcon,
  InfoIcon,
  LayersIcon,
  MailIcon,
  MessageIcon,
  MonitorIcon,
  RadioIcon,
  RepeatIcon,
  ServerIcon,
  SettingsIcon,
  ShieldIcon,
  SwapIcon,
  TerminalIcon,
  TrendUpIcon,
} from "@/components/Icons";
import { useRepos } from "@/components/RepoProvider";
import { formatSlugTitle } from "@/lib/repos";

const AREA_ICONS = {
  ai: CpuIcon,
  dev: TerminalIcon,
  media: ImageIcon,
  system: MonitorIcon,
  productivity: CheckSquareIcon,
  security: ShieldIcon,
  infra: ServerIcon,
  web: GlobeIcon,
  hardware: RadioIcon,
  data: DatabaseIcon,
  games: GamepadIcon,
  learning: BookIcon,
  science: FlaskIcon,
  finance: CreditCardIcon,
  communication: MessageIcon,
};

const ICON_SLOT_CLASS = "flex h-4 w-4 shrink-0 items-center justify-center";
const MUTED_ICON_CLASS = "text-[#6b7280] dark:text-[#9ca3af]";
const ACTIVE_ICON_CLASS = "text-[#15803d] dark:text-emerald-400";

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
    { id: "all", label: "Explore", count: browseCounts.all, Icon: CompassIcon },
    {
      id: "trending",
      label: "Rising fast",
      count: browseCounts.trending,
      Icon: TrendUpIcon,
    },
    {
      id: "hidden_gems",
      label: "Hidden gems",
      count: browseCounts.hidden_gems,
      Icon: GemIcon,
    },
    {
      id: "new_week",
      label: "New releases",
      count: browseCounts.new_week,
      Icon: ClockIcon,
    },
    {
      id: "multi_picked",
      label: "Picked more than once",
      count: browseCounts.multi_picked,
      Icon: RepeatIcon,
    },
    {
      id: "alternatives",
      label: "SaaS alternatives",
      count: browseCounts.alternatives,
      Icon: SwapIcon,
    },
    {
      id: "collections",
      label: "Collections",
      count: browseCounts.collections,
      Icon: LayersIcon,
    },
    { id: "saved", label: "Saved", count: browseCounts.saved, Icon: BookmarkIcon },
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
    if (modeId === "collections") {
      router.push("/?col=all");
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
        className="flex h-full w-full max-w-[280px] flex-col overflow-y-auto border-r border-[#e5e7eb] bg-[#ffffff] text-[#111827] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6]"
      >
        {/* Drawer Header with Githunt Logo */}
        <div className="flex items-center justify-between border-b border-[#e5e7eb] px-4 py-3 dark:border-[#26292e]">
          <GithuntLogo size={26} showTagline />

          <Button
            variant="ghost"
            icon
            onClick={() => setLeftDrawerOpen(false)}
            aria-label="Close navigation drawer"
          >
            <CloseIcon size={16} />
          </Button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {/* Browse Section */}
          <section aria-labelledby="drawer-browse-heading">
            <h2
              id="drawer-browse-heading"
              className="mb-2 px-3.5 text-xs font-medium text-[#6b7280] dark:text-[#9ca3af]"
            >
              Browse
            </h2>
            <ul className="space-y-1">
              {browseItems.map((item) => {
                const { Icon } = item;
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
                      <span className="flex min-w-0 items-center gap-2">
                        <span className={ICON_SLOT_CLASS} aria-hidden="true">
                          <Icon
                            size={16}
                            className={
                              isActive ? ACTIVE_ICON_CLASS : MUTED_ICON_CLASS
                            }
                          />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {loading ? (
                        <span
                          aria-hidden="true"
                          className="inline-block h-3 w-7 rounded bg-[#e5e7eb] dark:bg-[#26292e]"
                        />
                      ) : (
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isActive
                              ? ACTIVE_ICON_CLASS
                              : MUTED_ICON_CLASS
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
          <section aria-labelledby="drawer-facets-heading">
            <h2
              id="drawer-facets-heading"
              className="mb-2 px-3.5 text-xs font-medium text-[#6b7280] dark:text-[#9ca3af]"
            >
              {sidebarSectionTitle}
            </h2>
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
                        <span className="flex min-w-0 items-center gap-2">
                          <span className={ICON_SLOT_CLASS} aria-hidden="true">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                active
                                  ? "bg-[#15803d] dark:bg-emerald-400"
                                  : "bg-[#9ca3af] dark:bg-[#6b7280]"
                              }`}
                            />
                          </span>
                          <span className="truncate">
                            {formatSlugTitle(f.value)}
                          </span>
                        </span>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            active ? ACTIVE_ICON_CLASS : MUTED_ICON_CLASS
                          }`}
                        >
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
                        <span className="flex min-w-0 items-center gap-2">
                          <span className={ICON_SLOT_CLASS} aria-hidden="true">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                active
                                  ? "bg-[#15803d] dark:bg-emerald-400"
                                  : "bg-[#9ca3af] dark:bg-[#6b7280]"
                              }`}
                            />
                          </span>
                          <span className="truncate">
                            {formatSlugTitle(w.value)}
                          </span>
                        </span>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            active ? ACTIVE_ICON_CLASS : MUTED_ICON_CLASS
                          }`}
                        >
                          {w.count.toLocaleString()}
                        </span>
                      </Button>
                    </li>
                  );
                })}

              {settings.sidebarShows === "areas" &&
                globalAreas.map((area) => {
                  const areaKey = area.value.toLowerCase();
                  const active = effectiveArea === areaKey;
                  const AreaIcon = AREA_ICONS[areaKey] || LayersIcon;
                  return (
                    <li key={area.value}>
                      <Button
                        variant="ghost"
                        active={active}
                        align="between"
                        onClick={() => handleAreaSelect(area.value)}
                        className="w-full"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className={ICON_SLOT_CLASS} aria-hidden="true">
                            <AreaIcon
                              size={16}
                              className={
                                active ? ACTIVE_ICON_CLASS : MUTED_ICON_CLASS
                              }
                            />
                          </span>
                          <span className="truncate">{area.label}</span>
                        </span>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            active ? ACTIVE_ICON_CLASS : MUTED_ICON_CLASS
                          }`}
                        >
                          {area.count.toLocaleString()}
                        </span>
                      </Button>

                      {active && facetOptions.subareas.length > 0 && (
                        <ul className="mt-1 ml-[21px] space-y-1 border-l border-[#e5e7eb] pl-2 dark:border-[#26292e]">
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
                                  <span
                                    className={`font-mono text-[11px] tabular-nums ${
                                      subActive
                                        ? ACTIVE_ICON_CLASS
                                        : MUTED_ICON_CLASS
                                    }`}
                                  >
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

          {/* More / Utility & Legal Links (Sitemap & Privacy always visible below Settings) */}
          <section
            aria-labelledby="drawer-more-heading"
            className="border-t border-[#e5e7eb] pt-4 dark:border-[#26292e]"
          >
            <h2
              id="drawer-more-heading"
              className="mb-2 px-3.5 text-xs font-medium text-[#6b7280] dark:text-[#9ca3af]"
            >
              More
            </h2>
            <ul className="space-y-1">
              <li className="sm:hidden">
                <Button
                  variant="ghost"
                  align="start"
                  onClick={() => {
                    setLeftDrawerOpen(false);
                    setNewsletterOpen(true);
                  }}
                  className="w-full"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={ICON_SLOT_CLASS} aria-hidden="true">
                      <MailIcon size={16} className={MUTED_ICON_CLASS} />
                    </span>
                    <span>Newsletter</span>
                  </span>
                </Button>
              </li>

              <li className="sm:hidden">
                <Link
                  href="/how"
                  onClick={() => setLeftDrawerOpen(false)}
                  className={buttonClass({
                    variant: "ghost",
                    align: "start",
                    className: "w-full",
                  })}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={ICON_SLOT_CLASS} aria-hidden="true">
                      <InfoIcon size={16} className={MUTED_ICON_CLASS} />
                    </span>
                    <span>How Githunt works</span>
                  </span>
                </Link>
              </li>

              <li className="sm:hidden">
                <Button
                  variant="ghost"
                  align="start"
                  onClick={() => {
                    setLeftDrawerOpen(false);
                    setSettingsOpen(true);
                  }}
                  className="w-full"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={ICON_SLOT_CLASS} aria-hidden="true">
                      <SettingsIcon size={16} className={MUTED_ICON_CLASS} />
                    </span>
                    <span>Settings</span>
                  </span>
                </Button>
              </li>

              <li>
                <Link
                  href="/sitemap"
                  onClick={() => setLeftDrawerOpen(false)}
                  className={buttonClass({
                    variant: "ghost",
                    active: pathname === "/sitemap",
                    align: "start",
                    className: "w-full",
                  })}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={ICON_SLOT_CLASS} aria-hidden="true">
                      <CompassIcon
                        size={16}
                        className={
                          pathname === "/sitemap"
                            ? ACTIVE_ICON_CLASS
                            : MUTED_ICON_CLASS
                        }
                      />
                    </span>
                    <span>Sitemap</span>
                  </span>
                </Link>
              </li>

              <li>
                <Link
                  href="/privacy"
                  onClick={() => setLeftDrawerOpen(false)}
                  className={buttonClass({
                    variant: "ghost",
                    active: pathname === "/privacy",
                    align: "start",
                    className: "w-full",
                  })}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={ICON_SLOT_CLASS} aria-hidden="true">
                      <ShieldIcon
                        size={16}
                        className={
                          pathname === "/privacy"
                            ? ACTIVE_ICON_CLASS
                            : MUTED_ICON_CLASS
                        }
                      />
                    </span>
                    <span>Privacy policy</span>
                  </span>
                </Link>
              </li>
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}
