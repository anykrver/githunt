"use client";

import { useEffect, useRef, useState } from "react";

export default function OwnerAvatar({
  owner,
  ownerId = null,
  size = 40,
  className = "",
  style = undefined,
  eager = false,
  decorative = false,
}) {
  const cleanOwner = String(owner || "").trim();
  const hasOwnerId = ownerId !== null && ownerId !== undefined && ownerId !== "";

  const idSrc = hasOwnerId
    ? `https://avatars.githubusercontent.com/u/${encodeURIComponent(String(ownerId))}?s=96&v=4`
    : null;
  const handleSrc = cleanOwner
    ? `https://github.com/${encodeURIComponent(cleanOwner)}.png?size=96`
    : null;

  const sources = [idSrc, handleSrc].filter(Boolean);
  const cacheKey = `${cleanOwner}|${ownerId ?? ""}`;
  const [state, setState] = useState({ key: cacheKey, index: 0 });
  const imgRef = useRef(null);

  const currentIndex = state.key === cacheKey ? state.index : 0;
  const currentSrc = sources[currentIndex];

  useEffect(() => {
    const img = imgRef.current;
    if (!img || !currentSrc) return;
    if (img.complete && img.naturalWidth === 0) {
      // Image failed before React attached onError (e.g. SSR pre-hydration)
      setState((prev) => {
        const activeIndex = prev.key === cacheKey ? prev.index : 0;
        if (activeIndex !== currentIndex) return prev;
        return { key: cacheKey, index: currentIndex + 1 };
      });
    }
  }, [cacheKey, currentIndex, currentSrc]);

  const sizeClass =
    size >= 72
      ? "h-[72px] w-[72px] text-lg"
      : size >= 56
        ? "h-14 w-14 text-base"
        : size >= 48
          ? "h-12 w-12 text-sm"
          : size >= 40
            ? "h-10 w-10 text-xs"
            : size >= 36
              ? "h-9 w-9 text-xs"
              : size >= 32
                ? "h-8 w-8 text-[11px]"
                : "h-5 w-5 text-[9px]";

  const initials = (cleanOwner || "GH").slice(0, 2).toUpperCase();

  if (sources.length === 0 || currentIndex >= sources.length) {
    return (
      <span
        aria-hidden="true"
        style={style}
        className={`flex shrink-0 items-center justify-center rounded-full border border-[#E0E0E0] bg-[#F3F4FA] font-sans font-medium text-[#4C4C4C] dark:border-[#2d2d2a] dark:bg-[#222220] dark:text-[#d4d4d0] ${sizeClass} ${className}`}
      >
        {initials}
      </span>
    );
  }

  return (
    <span
      style={style}
      className={`relative inline-flex shrink-0 overflow-hidden rounded-full border border-[#E0E0E0] bg-[#F3F4FA] dark:border-[#2d2d2a] dark:bg-[#222220] ${sizeClass} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={currentSrc}
        alt={decorative ? "" : `${cleanOwner || "Repository owner"} avatar`}
        width={size}
        height={size}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding={eager ? "sync" : "async"}
        referrerPolicy="no-referrer"
        onError={() =>
          setState({
            key: cacheKey,
            index: currentIndex + 1,
          })
        }
        className="h-full w-full object-cover"
      />
    </span>
  );
}
