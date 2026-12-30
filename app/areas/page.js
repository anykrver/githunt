import Link from "next/link";
import Breadcrumb from "@/components/Breadcrumb";
import { SITE_URL, buildBreadcrumbJsonLd, serializeJsonLd } from "@/lib/seo";
import { getAreasWithSubareasCached } from "@/lib/serverRepos";

const AREA_TINT_COLORS = {
  ai: "#15803D",
  dev: "#3178C6",
  media: "#e1815b",
  system: "#6366f1",
  productivity: "#0ea5e9",
  security: "#dc2626",
  infra: "#10b981",
  web: "#f59e0b",
  hardware: "#d97706",
  data: "#06b6d4",
  games: "#8b5cf6",
  learning: "#ec4899",
  science: "#14b8a6",
  finance: "#15803D",
  communication: "#3b82f6",
};

export default async function AreasPage() {
  const areas = await getAreasWithSubareasCached();

  const totalRepos = areas.reduce((sum, area) => sum + (area.count || 0), 0);
  const totalSubareas = areas.reduce(
    (sum, area) => sum + (area.subareas?.length || 0),
    0
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "Browse Open-Source Repositories by Area",
        url: `${SITE_URL}/areas`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", url: "/" },
        { name: "Areas", url: "/areas" },
      ]),
    ],
  };

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-8 pb-20 sm:px-6 sm:pt-12 focus:outline-none"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />

      <Breadcrumb
        backHref="/"
        backLabel="Back"
        items={[
          { label: "Home", href: "/" },
          { label: "Areas" },
        ]}
        className="mb-8"
      />

      {/* Editorial Header */}
      <header className="mb-10 flex flex-col items-start gap-4 border-b border-[#E0E0E0] pb-8 dark:border-[#2d2d2a]">
        <div className="inline-flex h-8 max-w-full items-center gap-2 rounded-full border border-[#E0E0E0] bg-[#FFFFFF] px-3.5 text-[13px] leading-none whitespace-nowrap dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
          <span
            aria-hidden="true"
            className="size-1.5 flex-none rounded-full bg-[#15803D] dark:bg-[#34d399]"
          />
          <span className="font-medium text-[#141414] tabular-nums dark:text-[#f5f5f4]">
            {areas.length} areas
          </span>
          <span aria-hidden="true" className="text-[#a3a39e] dark:text-[#7C7C7C]">
            ·
          </span>
          <span className="text-[#7C7C7C] tabular-nums dark:text-[#a3a39e]">
            {totalSubareas} subareas
          </span>
          <span aria-hidden="true" className="hidden text-[#a3a39e] sm:inline dark:text-[#7C7C7C]">
            ·
          </span>
          <span className="hidden text-[#7C7C7C] tabular-nums sm:inline dark:text-[#a3a39e]">
            {totalRepos.toLocaleString()} repos
          </span>
        </div>

        <div className="max-w-[680px]">
          <h1 className="text-[34px] font-[550] leading-none tracking-[-0.025em] text-[#141414] sm:text-[42px] dark:text-[#f5f5f4]">
            Browse by area
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#4C4C4C] dark:text-[#d4d4d0]">
            Explore curated open-source repositories organized by software domain and focused subareas.
          </p>
        </div>
      </header>

      {/* Area Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {areas.map((area) => {
          const areaHref = `/area/${encodeURIComponent(area.value)}`;
          const tintColor =
            AREA_TINT_COLORS[area.value.toLowerCase()] || "#15803D";
          return (
            <section
              key={area.value}
              aria-labelledby={`area-heading-${area.value}`}
              data-tint="color"
              style={{ "--tint": tintColor }}
              className="surface-card surface-tint tint-cluster group flex flex-col p-5"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3">
                <h2
                  id={`area-heading-${area.value}`}
                  className="min-w-0 text-base font-semibold leading-snug tracking-[-0.015em] text-[#141414] dark:text-[#f5f5f4]"
                >
                  <Link
                    href={areaHref}
                    className="inline-flex min-h-6 items-center gap-2 rounded-sm transition-colors hover:text-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:hover:text-[#34d399] dark:focus-visible:outline-[#34d399]"
                  >
                    <span
                      aria-hidden="true"
                      className="size-1.5 shrink-0 rounded-full bg-[#15803D] dark:bg-[#34d399]"
                    />
                    <span className="truncate">{area.label}</span>
                  </Link>
                </h2>

                <span className="inline-flex shrink-0 items-center rounded-full bg-[#F3F4FA] px-2.5 py-0.5 text-[11px] font-medium text-[#7C7C7C] tabular-nums dark:bg-[#222220] dark:text-[#a3a39e]">
                  {area.count.toLocaleString()} repos
                </span>
              </div>

              {/* Subarea Chips */}
              {area.subareas.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {area.subareas.map((sub) => (
                    <Link
                      key={sub.slug}
                      href={`${areaHref}?sa=${encodeURIComponent(sub.slug)}`}
                      className="inline-flex min-h-6 items-center gap-1.5 rounded-full bg-[#F3F4FA] px-2.5 py-1 text-xs font-medium text-[#4C4C4C] transition-colors hover:bg-[#e7e9f3] hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:bg-[#222220] dark:text-[#d4d4d0] dark:hover:bg-[#2d2d2a] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
                    >
                      <span>{sub.label}</span>
                      <span className="text-[11px] text-[#7C7C7C] tabular-nums dark:text-[#a3a39e]">
                        {sub.count}
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              {/* Card Footer Action */}
              <div className="mt-auto pt-5">
                <div className="border-t border-[#E0E0E0] pt-3 dark:border-[#2d2d2a]">
                  <Link
                    href={areaHref}
                    className="inline-flex items-center gap-1 rounded-sm text-xs font-medium text-[#7C7C7C] transition-colors hover:text-[#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#a3a39e] dark:hover:text-[#34d399] dark:focus-visible:outline-[#34d399]"
                  >
                    <span>Explore {area.label}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
