"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/Icons";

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
      className={`overflow-hidden rounded-lg border border-[#e5e7eb] bg-[#f9fafb] dark:border-[#26292e] dark:bg-[#111315] ${className}`}
    >
      <div className="flex items-center justify-between border-b border-[#e5e7eb] px-3.5 py-2 dark:border-[#26292e]">
        <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#6b7280] dark:text-[#9ca3af]">
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copyLabel}
          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] font-medium transition-colors ${
            copied
              ? "text-[#15803d] dark:text-emerald-400"
              : "text-[#6b7280] hover:bg-[#e5e7eb]/70 hover:text-[#111827] dark:text-[#9ca3af] dark:hover:bg-[#26292e] dark:hover:text-[#f3f4f6]"
          }`}
        >
          {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <div className="flex min-w-0 items-center px-4 py-3.5">
        <pre className="min-w-0 flex-1 overflow-x-auto font-mono text-[12.5px] leading-6 text-[#111827] dark:text-[#f3f4f6]">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}
