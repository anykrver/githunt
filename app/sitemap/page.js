import Link from "next/link";
import { buttonClass } from "@/components/Button";
import { RAW_COLLECTIONS } from "@/lib/collections";
import {
  formatAreaLabel,
  getAlternativePath,
  getRepoPath,
} from "@/lib/repos";
import { buildPageMetadata } from "@/lib/seo";
import {
  getAllReposCached,
  getAlternativesCatalogCached,
  getAreasListCached,
} from "@/lib/serverRepos";

export const metadata = buildPageMetadata({
  title: "Sitemap",
  description:
    "Browse every section, collection, area, alternative directory, and top repository indexed on Githunt.",
  path: "/sitemap",
  ogTitle: "Sitemap — Githunt",
  imageAlt: "Githunt Sitemap",
});

const CORE_PAGES = [
  { href: "/", label: "Explore directory" },
  { href: "/trending", label: "Rising fast (Trending)" },
  { href: "/alternatives", label: "Open-source alternatives" },
  { href: "/collections", label: "Collections" },
  { href: "/areas", label: "Areas overview" },
  { href: "/how", label: "How Githunt works" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/sitemap.xml", label: "XML sitemap", external: true },
  { href: "/rss.xml", label: "RSS feed", external: true },
];

export default async function SitemapPage() {
  const [{ repos }, alternativesCatalog, areas] = await Promise.all([
    getAllReposCached(),
    getAlternativesCatalogCached(),
    getAreasListCached(),
  ]);

  const topAlternatives = alternativesCatalog.slice(0, 40);
  const topRepos = repos.slice(0, 60);

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[960px] flex-1 px-4 pt-6 pb-20 focus:outline-none">
      <div className="mb-5 flex items-center">
        <Link
          href="/"
          className={buttonClass({ variant: "secondary", className: "shrink-0" })}
        >
          <span aria-hidden="true">←</span>
          <span>Explore</span>
        </Link>
      </div>

      <header className="mb-6 border-b border-[#e5e7eb] pb-5 dark:border-[#26292e]">
        <div>
          <h1 className="text-2xl font-semibold leading-8 tracking-tight text-[#111827] dark:text-[#f3f4f6]">
            Sitemap
          </h1>
          <p className="mt-1 text-sm leading-6 text-[#4b5563] tabular-nums dark:text-[#9ca3af]">
            Complete index of Githunt pages, {RAW_COLLECTIONS.length} collections,{" "}
            {areas.length} areas, {alternativesCatalog.length.toLocaleString()} products, and{" "}
            {repos.length.toLocaleString()} repositories.
          </p>
        </div>
      </header>

      <div className="space-y-4">
        {/* Core Pages */}
        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
            Pages & feeds
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
            {CORE_PAGES.map((item) => (
              <li key={item.href}>
                {item.external ? (
                  <a
                    href={item.href}
                    className="text-sm text-[#111827] transition-colors hover:text-[#15803d] hover:underline dark:text-[#e5e7eb] dark:hover:text-emerald-400"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    href={item.href}
                    className="text-sm text-[#111827] transition-colors hover:text-[#15803d] hover:underline dark:text-[#e5e7eb] dark:hover:text-emerald-400"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Collections */}
        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
              Collections ({RAW_COLLECTIONS.length})
            </h2>
            <Link
              href="/collections"
              className="text-xs font-medium text-[#15803d] hover:underline dark:text-emerald-400"
            >
              View all →
            </Link>
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
            {RAW_COLLECTIONS.map((col) => (
              <li key={col.id}>
                <Link
                  href={`/collections?col=${encodeURIComponent(col.id)}`}
                  className="text-sm text-[#111827] transition-colors hover:text-[#15803d] hover:underline dark:text-[#e5e7eb] dark:hover:text-emerald-400"
                >
                  {col.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Areas */}
        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <h2 className="font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
            Areas ({areas.length})
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {areas.map((slug) => (
              <li key={slug}>
                <Link
                  href={`/area/${encodeURIComponent(slug)}`}
                  className="text-sm text-[#111827] transition-colors hover:text-[#15803d] hover:underline dark:text-[#e5e7eb] dark:hover:text-emerald-400"
                >
                  {formatAreaLabel(slug)}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Top Alternatives */}
        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
              Popular alternatives ({topAlternatives.length} of{" "}
              {alternativesCatalog.length})
            </h2>
            <Link
              href="/alternatives"
              className="text-xs font-medium text-[#15803d] hover:underline dark:text-emerald-400"
            >
              View all →
            </Link>
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {topAlternatives.map((entry) => (
              <li key={entry.name} className="truncate">
                <Link
                  href={getAlternativePath(entry.name)}
                  className="text-sm text-[#111827] transition-colors hover:text-[#15803d] hover:underline dark:text-[#e5e7eb] dark:hover:text-emerald-400"
                >
                  {entry.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Top Repositories */}
        <section className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5 dark:border-[#26292e] dark:bg-[#17191b]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono text-[11px] font-medium uppercase leading-none tracking-[0.14em] text-[#6b7280] dark:text-[#9ca3af]">
              Top repositories ({topRepos.length} of{" "}
              {repos.length.toLocaleString()})
            </h2>
            <Link
              href="/trending"
              className="text-xs font-medium text-[#15803d] hover:underline dark:text-emerald-400"
            >
              Trending →
            </Link>
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-2 font-mono text-xs sm:grid-cols-2 md:grid-cols-3">
            {topRepos.map((item) => (
              <li key={item.repo} className="truncate">
                <Link
                  href={getRepoPath(item.repo)}
                  className="text-[#4b5563] transition-colors hover:text-[#15803d] hover:underline dark:text-[#9ca3af] dark:hover:text-emerald-400"
                >
                  {item.repo}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
