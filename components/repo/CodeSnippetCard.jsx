"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/Button";
import { CheckIcon, CopyIcon } from "@/components/Icons";

export default function CodeSnippetCard({
  code,
  language = "bash",
  copyLabel = "Copy code snippet",
  label = "Code snippet",
  className = "",
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!code) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore clipboard errors when blocked in headless environments
    }
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className={`overflow-hidden rounded-lg border border-[#e5e7eb] bg-[#f9fafb] dark:border-[#26292e] dark:bg-[#111315] ${className}`}
    >
      <div className="flex items-center justify-between border-b border-[#e5e7eb] px-3.5 py-2 dark:border-[#26292e]">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#4b5563] dark:text-[#9ca3af]">
          {language}
        </span>
        <div className="flex items-center gap-2">
          <span
            role="status"
            aria-live="polite"
            className="sr-only"
          >
            {copied ? "Copied to clipboard" : ""}
          </span>
          <Button
            variant="ghost"
            active={copied}
            onClick={handleCopy}
            aria-label={copied ? `${copyLabel}, copied` : copyLabel}
          >
            {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </Button>
        </div>
      </div>
      <div className="min-w-0 px-4 py-3.5">
        <pre
          tabIndex={0}
          aria-label={`${label} (${language}), scrollable`}
          className="min-w-0 overflow-x-auto rounded font-mono text-[12.5px] leading-6 text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/40 dark:text-[#f3f4f6]"
        >
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}
