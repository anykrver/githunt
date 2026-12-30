import Link from "next/link";
import { notFound } from "next/navigation";
import Breadcrumb from "@/components/Breadcrumb";
import { buttonClass } from "@/components/Button";
import { BLOG_POSTS, getBlogPost } from "@/lib/blog";
import {
  SITE_URL,
  buildBreadcrumbJsonLd,
  buildPageMetadata,
  serializeJsonLd,
} from "@/lib/seo";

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

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.excerpt,
        url: `${SITE_URL}/blog/${post.slug}`,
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
      className="mx-auto w-full max-w-[780px] flex-1 px-4 pt-8 pb-20 sm:px-6 sm:pt-12 focus:outline-none"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />

      <Breadcrumb
        backHref="/blog"
        backLabel="All posts"
        items={[
          { label: "Home", href: "/" },
          { label: "Blog", href: "/blog" },
          { label: post.title },
        ]}
        className="mb-8"
      />

      <article>
        <header className="mb-8 border-b border-[#E0E0E0] pb-8 dark:border-[#2d2d2a]">
          <div className="mb-4 flex flex-wrap items-center gap-2.5 text-xs text-[#7C7C7C] tabular-nums dark:text-[#a3a39e]">
            <span className="inline-flex items-center rounded-full bg-[#F3F4FA] px-2.5 py-0.5 font-medium text-[#4C4C4C] dark:bg-[#222220] dark:text-[#d4d4d0]">
              {post.category}
            </span>
            <time dateTime={`${post.date}T00:00:00.000Z`}>
              {post.displayDate}
            </time>
            <span aria-hidden="true">•</span>
            <span>{post.readTime}</span>
          </div>

          <h1 className="text-[30px] font-[550] leading-[1.12] tracking-[-0.025em] text-[#141414] sm:text-[40px] dark:text-[#f5f5f4]">
            {post.title}
          </h1>

          <p className="mt-4 text-base leading-relaxed text-[#4C4C4C] sm:text-lg dark:text-[#d4d4d0]">
            {post.excerpt}
          </p>
        </header>

        <div className="space-y-8">
          {post.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-xl font-[550] tracking-tight text-[#141414] sm:text-2xl dark:text-[#f5f5f4]">
                {section.heading}
              </h2>
              {section.paragraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-base leading-relaxed text-[#4C4C4C] dark:text-[#d4d4d0]"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#E0E0E0] pt-6 dark:border-[#2d2d2a]">
          <Link href="/blog" className={buttonClass({ variant: "secondary" })}>
            ← Back to blog
          </Link>
          <Link href="/areas" className={buttonClass({ variant: "primary" })}>
            Browse by area
          </Link>
        </footer>
      </article>
    </main>
  );
}
