"use client";

import { useState } from "react";

export default function CodeSnippetCard({
  code,
  language = "bash",
  copyLabel = "Copy snippet",
  className = "",
}) {
  const [copied, setCopied] = useState(false);

  if (!code) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors when blocked in headless environments
    }
  };

  return (
    <div
      className={`overflow-hidden rounded-xl border border-[#e5e7eb] bg-[#ffffff] dark:border-[#26292e] dark:bg-[#17191b] ${className}`}
    >
      <div className="flex items-center justify-between border-b border-[#e5e7eb] bg-[#f9fafb] px-3.5 py-2 dark:border-[#26292e] dark:bg-[#111315]">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#6b7280] dark:text-[#9ca3af]">
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copyLabel}
          className="rounded-md border border-[#e5e7eb] bg-[#ffffff] px-2.5 py-1 font-mono text-[11px] font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="flex min-w-0 items-center px-4 py-3">
        <pre className="min-w-0 flex-1 overflow-x-auto font-mono text-xs leading-relaxed text-[#111827] dark:text-[#f3f4f6]">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}
