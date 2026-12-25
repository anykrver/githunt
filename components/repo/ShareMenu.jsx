"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  CheckIcon,
  CopyIcon,
  HackerNewsIcon,
  MailIcon,
  RedditIcon,
  ShareIcon,
} from "@/components/Icons";

const SITE_ORIGIN = "https://www.githunt.tech";
const subscribeNoop = () => () => {};

function getNativeShareServerSnapshot() {
  return false;
}

function getNativeShareClientSnapshot() {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

async function copyToClipboard(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through to legacy textarea copy
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function ShareMenu({ name, slug, tagline, repoPath }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef(null);
  const copyTimerRef = useRef(null);
  const canNativeShare = useSyncExternalStore(
    subscribeNoop,
    getNativeShareClientSnapshot,
    getNativeShareServerSnapshot
  );

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const canonicalUrl = `${SITE_ORIGIN}${repoPath}`;
  const shareTitle = `${name} (${slug}) — Githunt`;
  const shareText = tagline ? `${name}: ${tagline}` : `Check out ${slug} on Githunt`;

  const encodedUrl = encodeURIComponent(canonicalUrl);
  const encodedText = encodeURIComponent(shareText);
  const encodedTitle = encodeURIComponent(shareTitle);

  const handleCopy = async () => {
    const targetUrl =
      typeof window !== "undefined" ? window.location.href : canonicalUrl;
    const ok = await copyToClipboard(targetUrl);
    if (!ok) return;
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
        url: canonicalUrl,
      });
      setOpen(false);
    } catch (err) {
      if (err?.name !== "AbortError") {
        await handleCopy();
      }
    }
  };

  const socialItems = [
    {
      id: "x",
      label: "Share on X",
      href: `https://x.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      icon: (
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="shrink-0"
        >
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
    },
    {
      id: "reddit",
      label: "Share on Reddit",
      href: `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`,
      icon: <RedditIcon size={14} />,
    },
    {
      id: "hn",
      label: "Share on Hacker News",
      href: `https://news.ycombinator.com/submitlink?u=${encodedUrl}&t=${encodedTitle}`,
      icon: <HackerNewsIcon size={14} />,
    },
    {
      id: "linkedin",
      label: "Share on LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: (
        <svg
          aria-hidden="true"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="#0A66C2"
          className="shrink-0"
        >
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      ),
    },
    {
      id: "email",
      label: "Email link",
      href: `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(`${shareText}\n\n${canonicalUrl}`)}`,
      external: false,
      icon: <MailIcon size={14} />,
    },
  ];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#e5e7eb] bg-[#ffffff] px-3.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]"
      >
        <ShareIcon size={13} />
        <span>Share</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label={`Share ${name}`}
          className="absolute left-0 z-30 mt-2 w-56 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-1.5 shadow-lg dark:border-[#26292e] dark:bg-[#17191b]"
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleCopy}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
          >
            {copied ? (
              <CheckIcon size={14} className="text-[#15803d] dark:text-emerald-400" />
            ) : (
              <CopyIcon size={14} className="text-[#6b7280] dark:text-[#9ca3af]" />
            )}
            <span className={copied ? "text-[#15803d] dark:text-emerald-400" : ""}>
              {copied ? "Copied link" : "Copy link"}
            </span>
          </button>

          <div
            role="separator"
            className="my-1 border-t border-[#e5e7eb] dark:border-[#26292e]"
          />

          {socialItems.map((item) => (
            <a
              key={item.id}
              role="menuitem"
              href={item.href}
              target={item.external === false ? undefined : "_blank"}
              rel={item.external === false ? undefined : "noopener noreferrer"}
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
            >
              <span className="flex size-4 items-center justify-center text-[#6b7280] dark:text-[#9ca3af]">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </a>
          ))}

          {canNativeShare && (
            <>
              <div
                role="separator"
                className="my-1 border-t border-[#e5e7eb] dark:border-[#26292e]"
              />
              <button
                type="button"
                role="menuitem"
                onClick={handleNativeShare}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#111827] transition-colors hover:bg-[#f4f5f6] dark:text-[#f3f4f6] dark:hover:bg-[#26292e]"
              >
                <ShareIcon size={14} className="text-[#6b7280] dark:text-[#9ca3af]" />
                <span>More share options…</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
