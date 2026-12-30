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
      className={`overflow-hidden rounded-lg border border-[#E0E0E0] bg-[#F3F4FA] dark:border-[#2d2d2a] dark:bg-[#121211] ${className}`}
    >
      <div className="flex items-center justify-between border-b border-[#E0E0E0] px-4 py-1.5 dark:border-[#2d2d2a]">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#4C4C4C] dark:text-[#a3a39e]">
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
          className="min-w-0 overflow-x-auto rounded font-mono text-[13px] leading-6 text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
        >
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}
