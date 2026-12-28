"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Button, { buttonClass } from "@/components/Button";
import {
  CheckIcon,
  CopyIcon,
  HackerNewsIcon,
  MailIcon,
  RedditIcon,
  ShareIcon,
} from "@/components/Icons";
import { useClipboard } from "@/hooks/useClipboard";
import { useClickOutside } from "@/hooks/useOverlay";
import { SITE_URL } from "@/lib/seo";

const subscribeNoop = () => () => {};

function getNativeShareServerSnapshot() {
  return false;
}

function getNativeShareClientSnapshot() {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}

export default function ShareMenu({
  name,
  slug,
  tagline,
  repoPath,
  buttonSize = "md",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const { copiedKey, copy } = useClipboard(2000);
  const copied = copiedKey === "link";
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const canNativeShare = useSyncExternalStore(
    subscribeNoop,
    getNativeShareClientSnapshot,
    getNativeShareServerSnapshot
  );

  const closeMenu = useCallback(() => setOpen(false), []);
  useClickOutside(open, containerRef, closeMenu, "pointerdown");

  useEffect(() => {
    if (!open) return undefined;

    const getMenuItems = () =>
      menuRef.current
        ? Array.from(menuRef.current.querySelectorAll('[role="menuitem"]'))
        : [];

    const raf = window.requestAnimationFrame(() => {
      const items = getMenuItems();
      items[0]?.focus();
    });

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (!menuRef.current?.contains(document.activeElement)) return;
      const items = getMenuItems();
      if (items.length === 0) return;
      const idx = items.indexOf(document.activeElement);
      if (event.key === "ArrowDown") {
        event.preventDefault();
        items[(idx + 1) % items.length]?.focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        items[(idx - 1 + items.length) % items.length]?.focus();
      } else if (event.key === "Home") {
        event.preventDefault();
        items[0]?.focus();
      } else if (event.key === "End") {
        event.preventDefault();
        items[items.length - 1]?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const canonicalUrl = `${SITE_URL}${repoPath}`;
  const shareTitle = `${name} (${slug}) — Githunt`;
  const shareText = tagline ? `${name}: ${tagline}` : `Check out ${slug} on Githunt`;

  const encodedUrl = encodeURIComponent(canonicalUrl);
  const encodedText = encodeURIComponent(shareText);
  const encodedTitle = encodeURIComponent(shareTitle);

  const handleCopy = async () => {
    const targetUrl =
      typeof window !== "undefined" ? window.location.href : canonicalUrl;
    await copy(targetUrl, "link");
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
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? "Link copied to clipboard" : ""}
      </span>
      <Button
        ref={triggerRef}
        variant="secondary"
        size={buttonSize}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Share"
        className={`max-sm:w-11 max-sm:px-0 ${className}`.trim()}
      >
        <ShareIcon size={buttonSize === "lg" ? 15 : 13} />
        <span className="max-sm:sr-only">Share</span>
      </Button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Share ${name}`}
          className="absolute left-0 z-30 mt-2 w-56 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-1.5 shadow-lg max-sm:right-0 max-sm:left-auto dark:border-[#26292e] dark:bg-[#17191b]"
        >
          <Button
            variant="ghost"
            active={copied}
            align="start"
            role="menuitem"
            onClick={handleCopy}
            className="w-full"
          >
            {copied ? (
              <CheckIcon size={14} className="text-[#15803d] dark:text-emerald-400" />
            ) : (
              <CopyIcon size={14} className="text-[#6b7280] dark:text-[#9ca3af]" />
            )}
            <span>{copied ? "Copied link" : "Copy link"}</span>
          </Button>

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
              className={buttonClass({
                variant: "ghost",
                align: "start",
                className: "w-full",
              })}
            >
              <span className="flex size-4 items-center justify-center text-[#6b7280] dark:text-[#9ca3af]">
                {item.icon}
              </span>
              <span>
                {item.label}
                {item.external !== false && (
                  <span className="sr-only"> (opens in a new tab)</span>
                )}
              </span>
            </a>
          ))}

          {canNativeShare && (
            <>
              <div
                role="separator"
                className="my-1 border-t border-[#e5e7eb] dark:border-[#26292e]"
              />
              <Button
                variant="ghost"
                align="start"
                role="menuitem"
                onClick={handleNativeShare}
                className="w-full"
              >
                <ShareIcon size={14} className="text-[#6b7280] dark:text-[#9ca3af]" />
                <span>More share options…</span>
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
