import Link from "next/link";
import { SITE_URL, buildBreadcrumbJsonLd, serializeJsonLd } from "@/lib/seo";
import { getAreasWithSubareasCached } from "@/lib/serverRepos";

export default async function AreasPage() {
  const areas = await getAreasWithSubareasCached();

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
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[920px] flex-1 px-4 py-6 focus:outline-none">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />
      <div className="mb-4 flex items-center justify-between border-b border-[#e5e7eb] pb-3 dark:border-[#26292e]">
        <h1 className="text-xl font-semibold tracking-tight text-[#111827] dark:text-[#f3f4f6]">
          Browse by Area
        </h1>
        <span className="font-mono text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
          {areas.length} areas
        </span>
      </div>

      <div className="divide-y divide-[#e5e7eb] overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:divide-[#26292e] dark:border-[#26292e] dark:bg-[#17191b]">
        {areas.map((area) => (
          <section key={area.value} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
                <Link
                  href={`/area/${encodeURIComponent(area.value)}`}
                  className="inline-flex min-h-6 items-center gap-2 hover:text-[#15803d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:hover:text-emerald-400 dark:focus-visible:outline-emerald-400"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#15803d] dark:bg-emerald-400"
                  />
                  <span>{area.label}</span>
                </Link>
              </h2>
              <span className="font-mono text-xs text-[#6b7280] tabular-nums dark:text-[#9ca3af]">
                {area.count.toLocaleString()} repos
              </span>
            </div>

            {area.subareas.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {area.subareas.map((sub) => (
                  <Link
                    key={sub.slug}
                    href={`/area/${encodeURIComponent(area.value)}?sa=${encodeURIComponent(sub.slug)}`}
                    className="inline-flex min-h-6 items-center gap-1 rounded-md border border-[#e5e7eb] bg-[#f4f5f6] px-2.5 py-1 text-[11px] text-[#4b5563] hover:text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#9ca3af] dark:hover:text-[#f3f4f6] dark:focus-visible:outline-emerald-400"
                  >
                    {sub.label}{" "}
                    <span className="font-mono tabular-nums">{sub.count}</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
