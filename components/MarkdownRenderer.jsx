"use client";

import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import { rewriteMarkdownUrl } from "@/lib/repos";

const ALLOWED_HTML_TAGS = new Set([
  "a", "abbr", "b", "blockquote", "br", "code", "dd", "del", "details",
  "div", "dl", "dt", "em", "figcaption", "figure", "h1", "h2", "h3", "h4",
  "h5", "h6", "hr", "i", "img", "ins", "kbd", "li", "mark", "ol", "p",
  "picture", "pre", "q", "s", "samp", "section", "small", "source", "span",
  "strong", "sub", "summary", "sup", "table", "tbody", "td", "tfoot", "th",
  "thead", "tr", "u", "ul", "var", "video",
]);

function flattenUnknownTags(node) {
  if (!node || !Array.isArray(node.children)) return;
  const nextChildren = [];
  for (const child of node.children) {
    flattenUnknownTags(child);
    if (
      child.type === "element" &&
      !ALLOWED_HTML_TAGS.has(String(child.tagName || "").toLowerCase())
    ) {
      nextChildren.push({ type: "text", value: `<${child.tagName}>` });
      if (Array.isArray(child.children) && child.children.length > 0) {
        nextChildren.push(...child.children);
      }
    } else {
      nextChildren.push(child);
    }
  }
  node.children = nextChildren;
}

function rehypeEscapeUnknownTags() {
  return (tree) => {
    flattenUnknownTags(tree);
  };
}

function rewriteSrcSet(srcSet, owner, repoName, branch) {
  if (!srcSet || typeof srcSet !== "string") return srcSet;
  return srcSet
    .split(",")
    .map((entry) => {
      const parts = entry.trim().split(/\s+/);
      if (!parts[0]) return entry;
      const rewritten = rewriteMarkdownUrl(parts[0], owner, repoName, branch);
      return parts.length > 1 ? `${rewritten} ${parts.slice(1).join(" ")}` : rewritten;
    })
    .join(", ");
}

export default function MarkdownRenderer({
  content,
  owner,
  repoName,
  branch = "HEAD",
}) {
  const components = useMemo(
    () => ({
      h1: ({ children }) => (
        <h1 className="mt-8 mb-3 text-xl font-semibold tracking-tight text-[#111827] first:mt-0 dark:text-[#f3f4f6]">
          {children}
        </h1>
      ),
      h2: ({ children }) => (
        <h2 className="mt-7 mb-2.5 text-base font-semibold tracking-tight text-[#111827] first:mt-0 dark:text-[#f3f4f6]">
          {children}
        </h2>
      ),
      h3: ({ children }) => (
        <h3 className="mt-5 mb-2 text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]">
          {children}
        </h3>
      ),
      p: ({ children }) => (
        <p className="my-3 text-[14.5px] leading-[1.7] text-[#374151] dark:text-[#d1d5db]">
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
            className="break-words text-[#15803d] underline underline-offset-2 hover:opacity-80 dark:text-emerald-400"
          >
            {children}
          </a>
        );
      },
      picture: ({ children, ...props }) => (
        <picture {...props} className="inline-block max-w-full">
          {children}
        </picture>
      ),
      source: ({ srcSet, srcset, ...props }) => {
        const rawSet = srcSet || srcset;
        const resolvedSet = rewriteSrcSet(rawSet, owner, repoName, branch);
        return <source {...props} srcSet={resolvedSet} />;
      },
      img: ({ src, alt }) => {
        const resolvedSrc = rewriteMarkdownUrl(src, owner, repoName, branch);
        if (!resolvedSrc) return null;
        const isBadge =
          /\.svg(\?|$)/i.test(resolvedSrc) ||
          /shields\.io|badgen\.net|badge|sponsor/i.test(resolvedSrc);
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvedSrc}
            alt={alt || ""}
            loading="lazy"
            className={
              isBadge
                ? "my-1 mr-1.5 inline-block h-auto max-w-full align-middle"
                : "my-3 inline-block h-auto max-w-full rounded-lg"
            }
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
        <blockquote className="my-3 border-l-2 border-[#e5e7eb] pl-3 text-sm text-[#6b7280] dark:border-[#26292e] dark:text-[#9ca3af]">
          {children}
        </blockquote>
      ),
      pre: ({ children }) => (
        <pre className="my-3 overflow-x-auto rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] p-3.5 font-mono text-xs leading-relaxed text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6]">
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
        <div className="my-4 overflow-x-auto rounded-lg border border-[#e5e7eb] dark:border-[#26292e]">
          <table className="w-full border-collapse text-left text-xs text-[#374151] dark:text-[#d1d5db]">
            {children}
          </table>
        </div>
      ),
      th: ({ children }) => (
        <th className="border-b border-[#e5e7eb] bg-[#f9fafb] px-3.5 py-2 font-semibold text-[#111827] dark:border-[#26292e] dark:bg-[#111315] dark:text-[#f3f4f6]">
          {children}
        </th>
      ),
      td: ({ children }) => (
        <td className="border-t border-[#e5e7eb] px-3.5 py-2 dark:border-[#26292e]">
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
    <div className="min-w-0 max-w-full overflow-x-hidden break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeEscapeUnknownTags]}
        urlTransform={(url) => rewriteMarkdownUrl(url, owner, repoName, branch)}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
