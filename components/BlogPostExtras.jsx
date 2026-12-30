"use client";

import { useEffect, useState } from "react";
import { CheckIcon, ChevronDownIcon } from "@/components/Icons";

export function BlogToc({ sections = [] }) {
  const [open, setOpen] = useState(true);
  const [activeId, setActiveId] = useState(sections[0]?.id || "");

  useEffect(() => {
    if (sections.length === 0) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-80px 0px -65% 0px", threshold: 0 }
    );

    for (const section of sections) {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [sections]);

  if (sections.length === 0) return null;

  return (
    <div className="hidden flex-col gap-3 md:flex">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 text-start text-sm font-medium text-[#7C7C7C] transition-colors hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
      >
        <span>On this page</span>
        <ChevronDownIcon
          size={15}
          className={`shrink-0 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <nav aria-label="On this page" className="flex flex-col">
          {sections.map((section) => {
            const isActive = activeId === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={isActive ? "location" : undefined}
                className={`relative block border-l-2 py-1.5 pl-4 text-sm leading-snug transition-colors ${
                  isActive
                    ? "border-[#15803D] font-medium text-[#141414] dark:border-[#34d399] dark:text-[#f5f5f4]"
                    : "border-[#E0E0E0] text-[#7C7C7C] hover:text-[#141414] dark:border-[#2d2d2a] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4]"
                }`}
              >
                {section.heading}
              </a>
            );
          })}
        </nav>
      )}
    </div>
  );
}

export function BlogShareBar({ title, url }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(`${title} — Githunt`);

  const links = [
    {
      label: "X",
      href: `https://x.com/intent/post?text=${encodedTitle}&url=${encodedUrl}`,
    },
    {
      label: "LinkedIn",
      href: `https://linkedin.com/sharing/share-offsite?url=${encodedUrl}`,
    },
    {
      label: "HN",
      href: `https://news.ycombinator.com/submitlink?u=${encodedUrl}&t=${encodedTitle}`,
    },
    {
      label: "Reddit",
      href: `https://reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`,
    },
    {
      label: "WhatsApp",
      href: `https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`,
    },
  ];

  return (
    <div className="mt-12 inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E0E0E0] bg-[#FFFFFF] p-1 dark:border-[#2d2d2a] dark:bg-[#1a1a19]">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] px-2.5 py-1.5 text-xs font-medium text-[#4C4C4C] transition-colors hover:bg-[#F3F4FA] hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#d4d4d0] dark:hover:bg-[#222220] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
      >
        {copied ? (
          <>
            <CheckIcon size={12} className="text-[#15803D] dark:text-[#34d399]" />
            <span className="text-[#15803D] dark:text-[#34d399]">Copied</span>
          </>
        ) : (
          <span>Copy link</span>
        )}
      </button>

      <span
        aria-hidden="true"
        className="mx-1 h-4 w-px bg-[#E0E0E0] dark:bg-[#2d2d2a]"
      />

      <span className="mx-1 hidden text-xs font-medium text-[#7C7C7C] sm:inline dark:text-[#a3a39e]">
        Share:
      </span>

      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noopener nofollow noreferrer"
          className="rounded-[4px] px-2 py-1.5 text-xs font-medium text-[#4C4C4C] transition-colors hover:bg-[#F3F4FA] hover:text-[#141414] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:text-[#d4d4d0] dark:hover:bg-[#222220] dark:hover:text-[#f5f5f4] dark:focus-visible:outline-[#34d399]"
        >
          {link.label}
        </a>
      ))}
    </div>
  );
}
