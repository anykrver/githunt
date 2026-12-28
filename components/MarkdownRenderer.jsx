"use client";

import { isValidElement, useMemo } from "react";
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

const ALERT_STYLES = {
  NOTE: {
    label: "Note",
    container:
      "border-l-[#2563eb] bg-[#eff6ff]/70 text-[#1e3a8a] dark:border-l-blue-400 dark:bg-blue-950/30 dark:text-blue-100",
    title: "text-[#1d4ed8] dark:text-blue-300",
  },
  TIP: {
    label: "Tip",
    container:
      "border-l-[#15803d] bg-[#eef7f1]/80 text-[#14532d] dark:border-l-emerald-400 dark:bg-emerald-950/30 dark:text-emerald-100",
    title: "text-[#15803d] dark:text-emerald-300",
  },
  IMPORTANT: {
    label: "Important",
    container:
      "border-l-[#7c3aed] bg-[#f5f3ff]/80 text-[#4c1d95] dark:border-l-violet-400 dark:bg-violet-950/30 dark:text-violet-100",
    title: "text-[#6d28d9] dark:text-violet-300",
  },
  WARNING: {
    label: "Warning",
    container:
      "border-l-[#d97706] bg-[#fffbeb] text-[#78350f] dark:border-l-amber-400 dark:bg-amber-950/30 dark:text-amber-100",
    title: "text-[#b45309] dark:text-amber-300",
  },
  CAUTION: {
    label: "Caution",
    container:
      "border-l-[#dc2626] bg-[#fef2f2] text-[#7f1d1d] dark:border-l-red-400 dark:bg-red-950/30 dark:text-red-100",
    title: "text-[#b91c1c] dark:text-red-300",
  },
};

function extractText(node) {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (isValidElement(node)) return extractText(node.props?.children);
  return "";
}

function slugifyHeading(children) {
  return extractText(children)
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-");
}

const ALERT_PATTERN = /^(\s*)\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(?:\r?\n)?/i;

function processAlertTree(node) {
  if (!node || !Array.isArray(node.children)) return;
  for (const child of node.children) {
    processAlertTree(child);
    if (child.type !== "element" || child.tagName !== "blockquote") continue;
    const firstEl = child.children?.find(
      (c) => !(c.type === "text" && !c.value.trim())
    );
    if (!firstEl || firstEl.type !== "element" || firstEl.tagName !== "p") {
      continue;
    }
    const pChildren = firstEl.children || [];
    const firstIdx = pChildren.findIndex(
      (c) => !(c.type === "text" && !c.value.trim())
    );
    if (firstIdx === -1) continue;
    const firstNode = pChildren[firstIdx];
    if (firstNode.type !== "text") continue;
    const match = firstNode.value.match(ALERT_PATTERN);
    if (!match) continue;

    const alertType = match[2].toUpperCase();
    const rest = firstNode.value.slice(match[0].length);
    const nextPChildren = pChildren.slice();
    if (rest) {
      nextPChildren[firstIdx] = { ...firstNode, value: rest };
    } else {
      nextPChildren.splice(firstIdx, 1);
      if (
        nextPChildren[firstIdx]?.type === "element" &&
        nextPChildren[firstIdx]?.tagName === "br"
      ) {
        nextPChildren.splice(firstIdx, 1);
      }
    }
    firstEl.children = nextPChildren;
    child.properties = {
      ...(child.properties || {}),
      "data-alert": alertType,
    };
  }
}

function rehypeGitHubAlerts() {
  return (tree) => {
    processAlertTree(tree);
  };
}

function parseDimension(value) {
  if (value === undefined || value === null || value === "") return undefined;
  const raw = String(value).trim();
  if (/^\d+$/.test(raw)) return Number(raw);
  if (/^\d+(?:\.\d+)?(?:px|%|em|rem)$/.test(raw)) return raw;
  return undefined;
}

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
      div: ({ align, children, ...props }) => {
        const alignVal = typeof align === "string" ? align.toLowerCase() : undefined;
        return (
          <div
            {...props}
            align={alignVal}
            className={
              alignVal === "center"
                ? "my-3 flex flex-col items-center text-center"
                : alignVal === "right"
                  ? "my-3 text-right"
                  : undefined
            }
          >
            {children}
          </div>
        );
      },
      h1: ({ id, children }) => {
        const headingId = id || slugifyHeading(children) || undefined;
        return (
          <h2
            id={headingId}
            className="mt-7 mb-3 scroll-mt-24 border-b border-[#e5e7eb] pb-2 text-2xl font-semibold tracking-tight text-[#111827] first:mt-0 dark:border-[#26292e] dark:text-[#f3f4f6]"
          >
            {children}
          </h2>
        );
      },
      h2: ({ id, children }) => {
        const headingId = id || slugifyHeading(children) || undefined;
        return (
          <h3
            id={headingId}
            className="mt-7 mb-3 scroll-mt-24 border-b border-[#e5e7eb] pb-1.5 text-[18px] font-semibold tracking-tight text-[#111827] first:mt-0 dark:border-[#26292e] dark:text-[#f3f4f6]"
          >
            {children}
          </h3>
        );
      },
      h3: ({ id, children }) => {
        const headingId = id || slugifyHeading(children) || undefined;
        return (
          <h4
            id={headingId}
            className="mt-5 mb-2 scroll-mt-24 text-[15px] font-semibold text-[#111827] first:mt-0 dark:text-[#f3f4f6]"
          >
            {children}
          </h4>
        );
      },
      h4: ({ id, children }) => {
        const headingId = id || slugifyHeading(children) || undefined;
        return (
          <h5
            id={headingId}
            className="mt-4 mb-1.5 scroll-mt-24 text-sm font-semibold text-[#111827] dark:text-[#f3f4f6]"
          >
            {children}
          </h5>
        );
      },
      h5: ({ id, children }) => {
        const headingId = id || slugifyHeading(children) || undefined;
        return (
          <h6
            id={headingId}
            className="mt-4 mb-1.5 scroll-mt-24 text-xs font-semibold text-[#111827] dark:text-[#f3f4f6]"
          >
            {children}
          </h6>
        );
      },
      p: ({ align, children }) => {
        const alignVal = typeof align === "string" ? align.toLowerCase() : undefined;
        return (
          <p
            align={alignVal}
            className={`my-3 text-[14.5px] leading-[1.68] text-[#374151] dark:text-[#d1d5db] ${
              alignVal === "center"
                ? "text-center"
                : alignVal === "right"
                  ? "text-right"
                  : ""
            }`}
          >
            {children}
          </p>
        );
      },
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
            className="break-words text-[#15803d] underline underline-offset-2 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:text-emerald-400 dark:focus-visible:outline-emerald-400"
          >
            {children}
            {!isAnchor && resolved && (
              <span className="sr-only"> (opens in a new tab)</span>
            )}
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
      img: ({ src, alt, width, height }) => {
        const resolvedSrc = rewriteMarkdownUrl(src, owner, repoName, branch);
        if (!resolvedSrc) return null;
        const isBadge =
          /\.svg(\?|$)/i.test(resolvedSrc) ||
          /shields\.io|badgen\.net|badge|sponsor/i.test(resolvedSrc);
        const parsedWidth = parseDimension(width);
        const parsedHeight = parseDimension(height);
        const style = {};
        if (parsedWidth !== undefined) style.width = parsedWidth;
        if (parsedHeight !== undefined) style.height = parsedHeight;
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={resolvedSrc}
            alt={alt || ""}
            width={typeof parsedWidth === "number" ? parsedWidth : undefined}
            height={typeof parsedHeight === "number" ? parsedHeight : undefined}
            style={Object.keys(style).length > 0 ? style : undefined}
            loading="lazy"
            decoding="async"
            className={
              isBadge && parsedWidth === undefined
                ? "my-1 mr-1.5 inline-block h-auto max-w-full align-middle"
                : "my-3 inline-block h-auto max-w-full rounded-lg"
            }
          />
        );
      },
      ul: ({ children }) => (
        <ul className="my-2.5 list-disc space-y-1.5 pl-5 text-[14.5px] leading-[1.65] text-[#374151] dark:text-[#d1d5db]">
          {children}
        </ul>
      ),
      ol: ({ children }) => (
        <ol className="my-2.5 list-decimal space-y-1.5 pl-5 text-[14.5px] leading-[1.65] text-[#374151] dark:text-[#d1d5db]">
          {children}
        </ol>
      ),
      li: ({ children }) => <li className="leading-[1.65]">{children}</li>,
      blockquote: ({ children, ...props }) => {
        const alertType = props["data-alert"];
        if (alertType && ALERT_STYLES[alertType]) {
          const alert = ALERT_STYLES[alertType];
          return (
            <div
              role="note"
              className={`my-4 rounded-r-lg border-l-[3px] px-4 py-3 text-[13.5px] leading-relaxed ${alert.container}`}
            >
              <div className={`mb-1 text-xs font-semibold uppercase tracking-[0.06em] ${alert.title}`}>
                {alert.label}
              </div>
              <div className="space-y-1.5 [&>p]:my-1.5 [&>p]:first:mt-0 [&>p]:last:mb-0 [&>p]:text-[13.5px] [&>p]:leading-relaxed [&>p]:text-inherit">
                {children}
              </div>
            </div>
          );
        }
        return (
          <blockquote className="my-4 border-l-2 border-[#d1d5db] pl-4 text-sm leading-relaxed text-[#6b7280] dark:border-[#374151] dark:text-[#9ca3af]">
            {children}
          </blockquote>
        );
      },
      pre: ({ children }) => (
        <pre
          tabIndex={0}
          aria-label="Code block, scrollable"
          className="my-3.5 overflow-x-auto rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] p-4 font-mono text-[12.5px] leading-relaxed text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6] dark:focus-visible:outline-emerald-400"
        >
          {children}
        </pre>
      ),
      code: ({ className, children }) => {
        if (className) return <code className={className}>{children}</code>;
        return (
          <code className="rounded border border-[#e5e7eb] bg-[#f4f5f6] px-1.5 py-0.5 font-mono text-[0.85em] text-[#111827] dark:border-[#26292e] dark:bg-[#0f1112] dark:text-[#f3f4f6]">
            {children}
          </code>
        );
      },
      table: ({ children }) => (
        <div className="my-4 overflow-x-auto rounded-lg border border-[#e5e7eb] dark:border-[#26292e]">
          <table className="w-full border-collapse text-left text-[13px] text-[#374151] dark:text-[#d1d5db]">
            {children}
          </table>
        </div>
      ),
      th: ({ children }) => (
        <th className="border-b border-[#e5e7eb] bg-[#f9fafb] px-3.5 py-2.5 text-xs font-semibold text-[#111827] dark:border-[#26292e] dark:bg-[#111315] dark:text-[#f3f4f6]">
          {children}
        </th>
      ),
      td: ({ children }) => (
        <td className="border-t border-[#e5e7eb] px-3.5 py-2.5 align-top leading-relaxed dark:border-[#26292e]">
          {children}
        </td>
      ),
      details: ({ children, ...props }) => (
        <details
          {...props}
          className="my-3 rounded-lg border border-[#e5e7eb] bg-[#f9fafb]/60 px-4 py-2.5 dark:border-[#26292e] dark:bg-[#111315]"
        >
          {children}
        </details>
      ),
      summary: ({ children }) => (
        <summary className="cursor-pointer text-sm font-medium text-[#111827] dark:text-[#f3f4f6]">
          {children}
        </summary>
      ),
      hr: () => (
        <hr className="my-6 border-[#e5e7eb] dark:border-[#26292e]" />
      ),
    }),
    [owner, repoName, branch]
  );

  return (
    <div className="min-w-0 max-w-full break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeEscapeUnknownTags, rehypeGitHubAlerts]}
        urlTransform={(url) => rewriteMarkdownUrl(url, owner, repoName, branch)}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
