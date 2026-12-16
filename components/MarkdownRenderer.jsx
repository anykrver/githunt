"use client";

import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import { rewriteMarkdownUrl } from "@/lib/repos";

export default function MarkdownRenderer({
  content,
  owner,
  repoName,
  branch = "HEAD",
}) {
  const components = useMemo(
    () => ({
      h1: ({ children }) => (
        <h1 className="mt-5 mb-3 border-b border-[#e5e7eb] pb-2 text-lg font-bold text-[#111827] first:mt-0 dark:border-[#26292e] dark:text-[#f3f4f6]">
          {children}
        </h1>
      ),
      h2: ({ children }) => (
        <h2 className="mt-5 mb-2.5 border-b border-[#e5e7eb] pb-1.5 text-base font-bold text-[#111827] dark:border-[#26292e] dark:text-[#f3f4f6]">
          {children}
        </h2>
      ),
      h3: ({ children }) => (
        <h3 className="mt-4 mb-2 text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
          {children}
        </h3>
      ),
      p: ({ children }) => (
        <p className="my-2.5 text-sm leading-6 text-[#374151] dark:text-[#d1d5db]">
          {children}
        </p>
      ),
      a: ({ href, children }) => {
        const isAnchor = href?.startsWith("#");
        const resolved =
          !href || isAnchor || href.startsWith("http")
            ? href
            : `https://github.com/${owner}/${repoName}/blob/${branch}/${href.replace(/^\.\//, "").replace(/^\/+/, "")}`;
        return (
          <a
            href={resolved}
            target={isAnchor ? undefined : "_blank"}
            rel={isAnchor ? undefined : "noopener noreferrer"}
            className="text-[#15803d] underline underline-offset-2 hover:opacity-80 dark:text-emerald-400"
          >
            {children}
          </a>
        );
      },
      img: ({ src, alt }) => {
        const resolvedSrc = rewriteMarkdownUrl(src, owner, repoName, branch);
        if (!resolvedSrc) return null;
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvedSrc}
            alt={alt || ""}
            loading="lazy"
            className="my-2 inline-block max-w-full rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112]"
          />
        );
      },
      ul: ({ children }) => (
        <ul className="my-2.5 list-disc space-y-1 pl-5 text-sm text-[#374151] dark:text-[#d1d5db]">
          {children}
        </ul>
      ),
      ol: ({ children }) => (
        <ol className="my-2.5 list-decimal space-y-1 pl-5 text-sm text-[#374151] dark:text-[#d1d5db]">
          {children}
        </ol>
      ),
      li: ({ children }) => <li className="leading-relaxed">{children}</li>,
      blockquote: ({ children }) => (
        <blockquote className="my-3 border-l-2 border-[#e5e7eb] pl-3 text-sm italic text-[#6b7280] dark:border-[#26292e] dark:text-[#9ca3af]">
          {children}
        </blockquote>
      ),
      pre: ({ children }) => (
        <pre className="my-3 overflow-x-auto rounded-xl border border-[#e5e7eb] bg-[#f4f5f6] p-3.5 font-mono text-xs leading-relaxed text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6]">
          {children}
        </pre>
      ),
      code: ({ className, children }) => {
        if (className) return <code className={className}>{children}</code>;
        return (
          <code className="rounded border border-[#e5e7eb] bg-[#f4f5f6] px-1.5 py-0.5 font-mono text-xs text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6]">
            {children}
          </code>
        );
      },
      table: ({ children }) => (
        <div className="my-3 overflow-x-auto">
          <table className="w-full border-collapse border border-[#e5e7eb] text-left text-xs text-[#374151] dark:border-[#26292e] dark:text-[#d1d5db]">
            {children}
          </table>
        </div>
      ),
      th: ({ children }) => (
        <th className="border border-[#e5e7eb] bg-[#f4f5f6] px-3 py-1.5 font-semibold text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6]">
          {children}
        </th>
      ),
      td: ({ children }) => (
        <td className="border border-[#e5e7eb] px-3 py-1.5 dark:border-[#26292e]">
          {children}
        </td>
      ),
      hr: () => (
        <hr className="my-5 border-[#e5e7eb] dark:border-[#26292e]" />
      ),
    }),
    [owner, repoName, branch]
  );

  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeRaw]}
      urlTransform={(url) => rewriteMarkdownUrl(url, owner, repoName, branch)}
      components={components}
    >
      {content}
    </ReactMarkdown>
  );
}
