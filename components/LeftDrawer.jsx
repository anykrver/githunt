"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef } from "react";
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
import { useDialogFocus } from "@/lib/useDialogFocus";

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
const MUTED_ICON_CLASS = "text-[#7C7C7C] dark:text-[#a3a39e]";
const ACTIVE_ICON_CLASS = "text-[#15803D] dark:text-[#34d399]";

function FacetDotItem({ label, count, active, onClick }) {
  return (
    <li>
      <Button
        variant="ghost"
        active={active}
        align="between"
        onClick={onClick}
        className="w-full"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className={ICON_SLOT_CLASS} aria-hidden="true">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                active
                  ? "bg-[#15803D] dark:bg-[#34d399]"
                  : "bg-[#a3a39e] dark:bg-[#7C7C7C]"
              }`}
            />
          </span>
          <span className="truncate">{label}</span>
        </span>
        <span
          className={`font-mono text-[11px] tabular-nums ${
            active ? ACTIVE_ICON_CLASS : MUTED_ICON_CLASS
          }`}
        >
          {count.toLocaleString()}
        </span>
      </Button>
    </li>
  );
}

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
    selectFacetExclusive,
    settings,
    setNewsletterOpen,
    setSettingsOpen,
  } = useRepos();

  const dialogRef = useRef(null);
  const closeDrawer = useCallback(
    () => setLeftDrawerOpen(false),
    [setLeftDrawerOpen]
  );

  useDialogFocus({
    open: leftDrawerOpen,
    containerRef: dialogRef,
    onClose: closeDrawer,
  });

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
      router.push("/collections");
      return;
    }
    if (pathname !== "/") {
      router.push(modeId === "all" ? "/" : `/?f=${encodeURIComponent(modeId)}`);
      return;
    }
    setBrowseMode(modeId, { resetFilters: true });
  };

  const handleAreaSelect = (areaSlug) => {
    setLeftDrawerOpen(false);
    router.push(`/area/${encodeURIComponent(areaSlug)}`);
  };

  const handleSubareaSelect = (subSlug) => {
    setFilter("subarea", filters.subarea === subSlug ? "" : subSlug);
    setLeftDrawerOpen(false);
  };

  const handleFacetSelect = (key, value) => {
    setLeftDrawerOpen(false);
    selectFacetExclusive(key, value);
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
      onClick={closeDrawer}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[280px] flex-col overflow-y-auto border-r border-[#E0E0E0] bg-[#ffffff] text-[#141414] focus:outline-none dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:text-[#f5f5f4]"
      >
        {/* Drawer Header with Githunt Logo */}
        <div className="flex items-center justify-between border-b border-[#E0E0E0] px-4 py-3 dark:border-[#2d2d2a]">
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

        <nav aria-label="Main navigation" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {/* Browse Section */}
          <section aria-labelledby="drawer-browse-heading">
            <h2
              id="drawer-browse-heading"
              className="mb-2 px-3.5 text-xs font-medium text-[#7C7C7C] dark:text-[#a3a39e]"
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
                      aria-current={isActive ? "page" : undefined}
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
                          className="inline-block h-3 w-7 rounded bg-[#E0E0E0] dark:bg-[#2d2d2a]"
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
              className="mb-2 px-3.5 text-xs font-medium text-[#7C7C7C] dark:text-[#a3a39e]"
            >
              {sidebarSectionTitle}
            </h2>
            <ul className="space-y-1">
              {loading &&
                ((settings.sidebarShows === "areas" && globalAreas.length === 0) ||
                  (settings.sidebarShows === "forms" &&
                    facetOptions.forms.length === 0) ||
                  (settings.sidebarShows === "worksWith" &&
                    facetOptions.worksWith.length === 0)) &&
                Array.from({ length: 6 }).map((_, idx) => (
                  <li key={idx} className="px-3.5 py-2" aria-hidden="true">
                    <div className="h-4 w-full animate-pulse rounded bg-[#F3F4FA] dark:bg-[#2d2d2a]" />
                  </li>
                ))}

              {settings.sidebarShows === "forms" &&
                facetOptions.forms.map((f) => (
                  <FacetDotItem
                    key={f.value}
                    label={formatSlugTitle(f.value)}
                    count={f.count}
                    active={filters.form === f.value}
                    onClick={() => handleFacetSelect("form", f.value)}
                  />
                ))}

              {settings.sidebarShows === "worksWith" &&
                facetOptions.worksWith.slice(0, 20).map((w) => (
                  <FacetDotItem
                    key={w.value}
                    label={formatSlugTitle(w.value)}
                    count={w.count}
                    active={filters.worksWith === w.value}
                    onClick={() => handleFacetSelect("worksWith", w.value)}
                  />
                ))}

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
                        <ul className="mt-1 ml-[21px] space-y-1 border-l border-[#E0E0E0] pl-2 dark:border-[#2d2d2a]">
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
            className="border-t border-[#E0E0E0] pt-4 dark:border-[#2d2d2a]"
          >
            <h2
              id="drawer-more-heading"
              className="mb-2 px-3.5 text-xs font-medium text-[#7C7C7C] dark:text-[#a3a39e]"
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
                  href="/blog"
                  onClick={() => setLeftDrawerOpen(false)}
                  aria-current={
                    pathname === "/blog" || pathname.startsWith("/blog/")
                      ? "page"
                      : undefined
                  }
                  className={buttonClass({
                    variant: "ghost",
                    active: pathname === "/blog" || pathname.startsWith("/blog/"),
                    align: "start",
                    className: "w-full",
                  })}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={ICON_SLOT_CLASS} aria-hidden="true">
                      <BookIcon
                        size={16}
                        className={
                          pathname === "/blog" || pathname.startsWith("/blog/")
                            ? ACTIVE_ICON_CLASS
                            : MUTED_ICON_CLASS
                        }
                      />
                    </span>
                    <span>Blog</span>
                  </span>
                </Link>
              </li>

              <li>
                <Link
                  href="/advertise"
                  onClick={() => setLeftDrawerOpen(false)}
                  aria-current={pathname === "/advertise" ? "page" : undefined}
                  className={buttonClass({
                    variant: "ghost",
                    active: pathname === "/advertise",
                    align: "start",
                    className: "w-full",
                  })}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={ICON_SLOT_CLASS} aria-hidden="true">
                      <TrendUpIcon
                        size={16}
                        className={
                          pathname === "/advertise"
                            ? ACTIVE_ICON_CLASS
                            : MUTED_ICON_CLASS
                        }
                      />
                    </span>
                    <span>Advertise</span>
                  </span>
                </Link>
              </li>

              <li>
                <Link
                  href="/sitemap"
                  onClick={() => setLeftDrawerOpen(false)}
                  aria-current={pathname === "/sitemap" ? "page" : undefined}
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
                  aria-current={pathname === "/privacy" ? "page" : undefined}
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
        </nav>
      </div>
    </div>
  );
}
