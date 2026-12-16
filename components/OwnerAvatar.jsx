"use client";

import { useState } from "react";

export default function OwnerAvatar({
  owner,
  ownerId = null,
  size = 32,
  className = "",
}) {
  const cleanOwner = String(owner || "").trim();
  const hasOwnerId = ownerId !== null && ownerId !== undefined && ownerId !== "";

  const idSrc = hasOwnerId
    ? `https://avatars.githubusercontent.com/u/${encodeURIComponent(String(ownerId))}?s=80&v=4`
    : null;
  const handleSrc = cleanOwner
    ? `https://github.com/${encodeURIComponent(cleanOwner)}.png?size=80`
    : null;

  const sources = [idSrc, handleSrc].filter(Boolean);
  const cacheKey = `${cleanOwner}|${ownerId ?? ""}`;
  const [errorState, setErrorState] = useState({ key: cacheKey, index: 0 });
  const currentIndex = errorState.key === cacheKey ? errorState.index : 0;

  const sizeClass =
    size >= 48
      ? "h-12 w-12 text-sm"
      : size >= 40
        ? "h-10 w-10 text-xs"
        : "h-8 w-8 text-[11px]";

  const initials = (cleanOwner || "GH").slice(0, 2).toUpperCase();

  if (sources.length === 0 || currentIndex >= sources.length) {
    return (
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center rounded-md border border-[#1f1f23] bg-[#111114] font-mono font-semibold text-[#a1a1aa] ${sizeClass} ${className}`}
      >
        {initials}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={sources[currentIndex]}
      alt={`${cleanOwner || "Repository owner"} avatar`}
      width={size}
      height={size}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() =>
        setErrorState((prev) => {
          const idx = prev.key === cacheKey ? prev.index : 0;
          return { key: cacheKey, index: idx + 1 };
        })
      }
      className={`shrink-0 rounded-md border border-[#1f1f23] bg-[#111114] object-cover ${sizeClass} ${className}`}
    />
  );
}
