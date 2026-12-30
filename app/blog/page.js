import Link from "next/link";
import Breadcrumb from "@/components/Breadcrumb";
import { BLOG_POSTS } from "@/lib/blog";
import {
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Githunt Blog",
  description:
    "Practical guides and comparisons for developers exploring trending open-source repositories and self-hosted software.",
  path: "/blog",
  ogTitle: "Githunt Blog — Open-Source Guides & Comparisons",
  imageAlt: "Githunt Blog",
});

export default function BlogPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        "@id": `${SITE_URL}/blog`,
        url: `${SITE_URL}/blog`,
        name: "Githunt Blog",
        description:
          "A collection of practical articles for developers and open-source enthusiasts.",
        blogPost: BLOG_POSTS.map((post) => ({
          "@type": "BlogPosting",
          headline: post.title,
          description: post.excerpt,
          url: `${SITE_URL}/blog/${post.slug}`,
          datePublished: `${post.date}T00:00:00.000Z`,
          dateModified: `${post.date}T00:00:00.000Z`,
        })),
      },
      buildBreadcrumbJsonLd([
        { name: "Home", url: "/" },
        { name: "Blog", url: "/blog" },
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
          { label: "Blog" },
        ]}
        className="mb-8"
      />

      {/* Editorial Header */}
      <header className="mb-10 flex w-full max-w-2xl flex-col items-start gap-2.5 text-start">
        <h1 className="text-[32px] font-[550] leading-[1.1] tracking-[-0.025em] text-[#141414] sm:text-[42px] dark:text-[#f5f5f4]">
          Githunt Blog
        </h1>
        <p className="text-base leading-relaxed text-[#4C4C4C] sm:text-lg dark:text-[#d4d4d0]">
          A collection of useful articles for developers and open-source
          enthusiasts. Learn about the latest tools and trends in the community.
        </p>
      </header>

      {/* 3-Column Post Grid */}
      <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {BLOG_POSTS.map((post) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className="surface-card group flex flex-col overflow-hidden p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:focus-visible:outline-[#34d399]"
          >
            {/* Cover Banner */}
            <div
              data-tint="color"
              style={{ "--tint": post.tint }}
              className="surface-tint tint-card -mx-5 -mt-5 mb-4 flex aspect-video flex-col justify-between border-b border-[#E0E0E0] bg-[#F3F4FA] p-5 dark:border-[#2d2d2a] dark:bg-[#121211]"
            >
              <span className="inline-flex w-fit items-center rounded-full border border-[#E0E0E0] bg-[#FFFFFF]/90 px-2.5 py-0.5 text-[11px] font-medium text-[#4C4C4C] dark:border-[#2d2d2a] dark:bg-[#1a1a19]/90 dark:text-[#d4d4d0]">
                {post.category}
              </span>
              <span className="line-clamp-2 text-lg font-[550] leading-snug tracking-tight text-[#141414]/85 dark:text-[#f5f5f4]/90">
                {post.title}
              </span>
            </div>

            <h2 className="text-lg font-[550] leading-snug tracking-tight text-[#141414] transition-colors group-hover:text-[#15803D] dark:text-[#f5f5f4] dark:group-hover:text-[#34d399]">
              {post.title}
            </h2>

            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#4C4C4C] dark:text-[#a3a39e]">
              {post.excerpt}
            </p>

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-4 text-xs text-[#7C7C7C] tabular-nums dark:text-[#a3a39e]">
              <time dateTime={`${post.date}T00:00:00.000Z`}>
                {post.displayDate}
              </time>
              <span aria-hidden="true">•</span>
              <span>{post.readTime}</span>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
