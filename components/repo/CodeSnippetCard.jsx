"use client";

import Button from "@/components/Button";
import { CheckIcon, CopyIcon } from "@/components/Icons";
import { useClipboard } from "@/hooks/useClipboard";

export default function CodeSnippetCard({
  code,
  language = "bash",
  copyLabel = "Copy code snippet",
  label = "Code snippet",
  className = "",
}) {
  const { copiedKey, copy } = useClipboard(1800);
  const copied = copiedKey === "snippet";

  if (!code) return null;

  const handleCopy = () => {
    void copy(code, "snippet");
  };

  return (
    <div
      className={`overflow-hidden rounded-lg border border-[#e5e7eb] bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#0f1112] ${className}`}
    >
      <div className="flex items-center justify-between border-b border-[#e5e7eb] px-4 py-1.5 dark:border-[#26292e]">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#4b5563] dark:text-[#9ca3af]">
          {language}
        </span>
        <div className="flex items-center gap-2">
          <span role="status" aria-live="polite" className="sr-only">
            {copied ? "Copied to clipboard" : ""}
          </span>
          <Button
            variant="ghost"
            active={copied}
            onClick={handleCopy}
            aria-label={copied ? `${copyLabel}, copied` : copyLabel}
          >
            {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </Button>
        </div>
      </div>
      <div className="min-w-0 px-4 py-3">
        <pre
          tabIndex={0}
          aria-label={`${label} (${language}), scrollable`}
          className="min-w-0 overflow-x-auto rounded font-mono text-[13px] leading-6 text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:text-[#f3f4f6] dark:focus-visible:outline-emerald-400"
        >
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}
