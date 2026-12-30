import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogShareBar, BlogToc } from "@/components/BlogPostExtras";
import Breadcrumb from "@/components/Breadcrumb";
import { buttonClass } from "@/components/Button";
import { BLOG_POSTS, getBlogPost } from "@/lib/blog";
import {
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

function toAnchorId(heading, index) {
  const slug = String(heading || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug || "section"}-${index}`;
}

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};

  return buildPageMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
    ogTitle: post.title,
    imageAlt: post.title,
  });
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params;
  const post = getBlogPost(slug);

  if (!post) {
    notFound();
  }

  const sectionsWithIds = post.sections.map((section, idx) => ({
    ...section,
    id: toAnchorId(section.heading, idx),
  }));

  const postUrl = `${SITE_URL}/blog/${post.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.excerpt,
        url: postUrl,
        datePublished: `${post.date}T00:00:00.000Z`,
        dateModified: `${post.date}T00:00:00.000Z`,
        author: {
          "@type": "Organization",
          name: "Githunt",
          url: SITE_URL,
        },
      },
      buildBreadcrumbJsonLd([
        { name: "Home", url: "/" },
        { name: "Blog", url: "/blog" },
        { name: post.title, url: `/blog/${post.slug}` },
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
        items={[
          { label: "Home", href: "/" },
          { label: "Blog", href: "/blog" },
          { label: post.title },
        ]}
        className="mb-8"
      />

      {/* Article Header */}
      <header className="mb-10 flex w-full max-w-3xl flex-col items-start gap-3 text-start">
        <h1 className="text-[30px] font-[550] leading-[1.1] tracking-[-0.025em] text-[#141414] sm:text-[40px] dark:text-[#f5f5f4]">
          {post.title}
        </h1>

        <p className="max-w-2xl text-base leading-relaxed text-[#4C4C4C] sm:text-lg dark:text-[#d4d4d0]">
          {post.excerpt}
        </p>

        {/* Author & Date Row */}
        <div className="mt-2 flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[#E0E0E0] bg-[#F3F4FA] text-xs font-semibold text-[#15803D] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:text-[#34d399]"
          >
            GH
          </span>
          <div className="min-w-0 text-sm leading-snug text-[#4C4C4C] dark:text-[#d4d4d0]">
            <div className="truncate font-medium text-[#141414] dark:text-[#f5f5f4]">
              Written by Githunt Team
            </div>
            <div className="truncate text-xs text-[#7C7C7C] tabular-nums dark:text-[#a3a39e]">
              <time dateTime={`${post.date}T00:00:00.000Z`}>
                Last updated: {post.displayDate}
              </time>
              <span aria-hidden="true" className="px-1.5">
                •
              </span>
              <span>{post.readTime}</span>
            </div>
          </div>
        </div>
      </header>

      {/* 2-Column Editorial Layout */}
      <div className="grid w-full grid-cols-1 items-start gap-8 md:grid-cols-3 lg:gap-10">
        {/* Main Article Column */}
        <article className="flex flex-col md:col-span-2">
          {/* Tinted Cover Banner */}
          <div
            data-tint="color"
            style={{ "--tint": post.tint }}
            className="surface-tint tint-card mb-8 flex aspect-video w-full flex-col justify-between rounded-lg border border-[#E0E0E0] bg-[#F3F4FA] p-6 sm:p-8 dark:border-[#2d2d2a] dark:bg-[#121211]"
          >
            <span className="inline-flex w-fit items-center rounded-full border border-[#E0E0E0] bg-[#FFFFFF]/90 px-3 py-1 text-xs font-medium text-[#4C4C4C] dark:border-[#2d2d2a] dark:bg-[#1a1a19]/90 dark:text-[#d4d4d0]">
              {post.category}
            </span>
            <span className="max-w-xl text-2xl font-[550] leading-tight tracking-tight text-[#141414]/90 sm:text-3xl dark:text-[#f5f5f4]">
              {post.title}
            </span>
          </div>

          {/* Prose Content */}
          <div className="max-w-[75ch] space-y-8 leading-relaxed text-[#4C4C4C] dark:text-[#d4d4d0]">
            {sectionsWithIds.map((section) => (
              <section
                key={section.id}
                className="space-y-3"
              >
                <h2
                  id={section.id}
                  className="scroll-mt-24 text-2xl font-[550] leading-tight tracking-tight text-[#141414] dark:text-[#f5f5f4]"
                >
                  {section.heading}
                </h2>
                {section.paragraphs.map((paragraph, idx) => (
                  <p key={idx} className="text-base leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>

          {/* Share Bar */}
          <BlogShareBar title={post.title} url={postUrl} />

          {/* Bottom Nav */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E0E0E0] pt-6 dark:border-[#2d2d2a]">
            <Link
              href="/blog"
              className={buttonClass({ variant: "secondary" })}
            >
              ← Back to blog
            </Link>
            <Link
              href="/areas"
              className={buttonClass({ variant: "primary" })}
            >
              Browse by area
            </Link>
          </div>
        </article>

        {/* Sticky Sidebar */}
        <aside className="flex flex-col gap-6 md:sticky md:top-20 md:col-span-1">
          {/* Sponsor CTA Card */}
          <div className="relative flex flex-col items-start gap-3.5 rounded-lg border border-[#E0E0E0] bg-[#FFFFFF] p-5 dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
            <Link
              href="/advertise"
              className="absolute -top-2.5 left-4 rounded-full border border-[#E0E0E0] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-medium text-[#7C7C7C] transition-colors hover:text-[#141414] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4]"
            >
              Sponsor
            </Link>

            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-md bg-[#eef7f1] text-xs font-semibold text-[#15803D] dark:bg-[#18281f] dark:text-[#34d399]"
              >
                G
              </span>
              <strong className="truncate text-base font-[550] tracking-tight text-[#141414] dark:text-[#f5f5f4]">
                Promote your tool
              </strong>
            </div>

            <p className="text-sm leading-relaxed text-[#4C4C4C] dark:text-[#d4d4d0]">
              Reach developers and founders discovering open-source tools on Githunt. Plans start at $49/month.
            </p>

            <Link
              href="/advertise"
              className={buttonClass({
                variant: "primary",
                className: "w-full",
              })}
            >
              Advertise on Githunt
            </Link>
          </div>

          {/* Interactive Table of Contents */}
          <BlogToc sections={sectionsWithIds} />
        </aside>
      </div>
    </main>
  );
}
