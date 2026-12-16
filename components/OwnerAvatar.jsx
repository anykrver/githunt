"use client";

import { useState } from "react";

export default function OwnerAvatar({ owner, size = 36, className = "" }) {
  const cleanOwner = String(owner || "").trim();
  const primarySrc = cleanOwner
    ? `https://github.com/${encodeURIComponent(cleanOwner)}.png?size=80`
    : "";
  const fallbackSrc = cleanOwner
    ? `https://avatars.githubusercontent.com/${encodeURIComponent(cleanOwner)}?s=80`
    : "";

  const [tierState, setTierState] = useState({ owner: cleanOwner, tier: 0 });
  const tier = tierState.owner === cleanOwner ? tierState.tier : 0;

  const sizeClass = size >= 48 ? "h-12 w-12 text-sm" : "h-9 w-9 text-xs";
  const initials = (cleanOwner || "GH").slice(0, 2).toUpperCase();

  if (!cleanOwner || tier >= 2) {
    return (
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center rounded-md border border-[#1f1f23] bg-[#111114] font-mono font-semibold text-[#a1a1aa] ${sizeClass} ${className}`}
      >
        {initials}
      </span>
    );
  }

  const src = tier === 0 ? primarySrc : fallbackSrc;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={`${cleanOwner} avatar`}
      width={size}
      height={size}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() =>
        setTierState((prev) => {
          const current = prev.owner === cleanOwner ? prev.tier : 0;
          return { owner: cleanOwner, tier: current + 1 };
        })
      }
      className={`shrink-0 rounded-md border border-[#1f1f23] bg-[#111114] object-cover ${sizeClass} ${className}`}
    />
  );
}
