import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import {
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
  buildRepoOgViewModel,
} from "./seo.js";

export { OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE };

export const OG_IMAGE_CACHE_CONTROL =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

let fontsPromise = null;

export async function loadGeistFonts() {
  if (!fontsPromise) {
    const fontsDir = path.join(process.cwd(), "assets", "fonts");
    fontsPromise = Promise.all([
      readFile(path.join(fontsDir, "Geist-Regular.ttf")),
      readFile(path.join(fontsDir, "Geist-SemiBold.ttf")),
      readFile(path.join(fontsDir, "Geist-Bold.ttf")),
    ]).then(([regular, semiBold, bold]) => [
      { name: "Geist", data: regular, style: "normal", weight: 400 },
      { name: "Geist", data: semiBold, style: "normal", weight: 600 },
      { name: "Geist", data: bold, style: "normal", weight: 700 },
    ]);
  }
  return fontsPromise;
}

async function fetchOwnerAvatarDataUrl({ owner, ownerId }) {
  const candidates = [];
  if (ownerId !== null && ownerId !== undefined && ownerId !== "") {
    candidates.push(
      `https://avatars.githubusercontent.com/u/${encodeURIComponent(String(ownerId))}?s=160&v=4`
    );
  }
  if (owner) {
    candidates.push(
      `https://github.com/${encodeURIComponent(String(owner))}.png?size=160`
    );
  }

  for (const url of candidates) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(2500),
        headers: {
          Accept: "image/png,image/jpeg,image/webp,*/*",
        },
      });
      if (!res.ok) continue;
      const contentType = (res.headers.get("content-type") || "")
        .split(";")[0]
        .trim();
      if (!/^image\/(png|jpeg|jpg|webp|gif)$/i.test(contentType)) continue;
      const arrayBuf = await res.arrayBuffer();
      if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 2 * 1024 * 1024) {
        continue;
      }
      const base64 = Buffer.from(arrayBuf).toString("base64");
      return `data:${contentType};base64,${base64}`;
    } catch {
      // Fall through to next candidate or initials badge
    }
  }
  return null;
}

function GithuntBadgeSvg({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <path
        d="M32 6A26 26 0 1 0 58 32H42V40.5H46.14A16.5 16.5 0 1 1 32 15.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M40 8H56V24H49V19.95L34.47 34.47L29.53 29.53L44.05 15H40Z"
        fill="#22C55E"
      />
      <circle cx="32" cy="32" r="5.8" fill="#22C55E" />
    </svg>
  );
}

function StarIconSvg() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="#facc15">
      <path d="M12 2.5l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.4l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.5z" />
    </svg>
  );
}

export function renderRepoOgElement(vm, avatarSrc = null) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        backgroundColor: "#070b09",
        backgroundImage:
          "radial-gradient(circle at 22% 10%, rgba(34, 197, 94, 0.16), transparent 46%), radial-gradient(circle at 86% 88%, rgba(22, 163, 74, 0.22), transparent 48%), linear-gradient(to right, rgba(34, 197, 94, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(34, 197, 94, 0.06) 1px, transparent 1px)",
        backgroundSize: "100% 100%, 100% 100%, 48px 48px, 48px 48px",
        padding: 28,
        fontFamily: "Geist",
        color: "#f9fafb",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          borderRadius: 28,
          border: "1px solid rgba(255, 255, 255, 0.12)",
          backgroundColor: "rgba(9, 13, 11, 0.56)",
          padding: "46px 56px",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: 14,
                backgroundColor: "#0B0F0E",
                border: "1px solid rgba(255, 255, 255, 0.14)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <GithuntBadgeSvg size={38} />
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                fontSize: 32,
                fontWeight: 700,
                letterSpacing: "-0.03em",
              }}
            >
              <span style={{ color: "#FFFFFF" }}>Git</span>
              <span style={{ color: "#22C55E" }}>hunt</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 22px",
              borderRadius: 999,
              border: "1px solid rgba(34, 197, 94, 0.4)",
              backgroundColor: "rgba(16, 40, 26, 0.72)",
              color: "#4ade80",
              fontSize: 21,
              fontWeight: 600,
              letterSpacing: "-0.01em",
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                backgroundColor: "#22c55e",
              }}
            />
            <span>www.githunt.tech</span>
          </div>
        </div>

        {/* Main Repo Identity */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {avatarSrc ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={avatarSrc}
                alt=""
                width={64}
                height={64}
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  border: "1px solid rgba(255, 255, 255, 0.16)",
                  backgroundColor: "#111613",
                  objectFit: "cover",
                }}
              />
            ) : (
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  border: "1px solid rgba(255, 255, 255, 0.16)",
                  backgroundColor: "#16201a",
                  color: "#4ade80",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 24,
                  fontWeight: 700,
                }}
              >
                {vm.ownerInitials}
              </div>
            )}

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
              }}
            >
              <span
                style={{
                  fontSize: 30,
                  fontWeight: 600,
                  color: "#9ca3af",
                  letterSpacing: "-0.02em",
                }}
              >
                {vm.owner} /
              </span>

              {vm.rank ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    padding: "5px 14px",
                    borderRadius: 999,
                    backgroundColor: "rgba(34, 197, 94, 0.14)",
                    border: "1px solid rgba(34, 197, 94, 0.42)",
                    color: "#4ade80",
                    fontSize: 19,
                    fontWeight: 600,
                  }}
                >
                  {`#${vm.rank} Trending`}
                </div>
              ) : null}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: vm.nameFontSize,
              fontWeight: 700,
              color: "#ffffff",
              letterSpacing: "-0.04em",
              lineHeight: 1.04,
              maxWidth: 1020,
              wordBreak: "break-word",
            }}
          >
            {vm.name}
          </div>

          <div
            style={{
              display: "flex",
              fontSize: 28,
              fontWeight: 400,
              color: "#aeb7c0",
              lineHeight: 1.38,
              maxWidth: 960,
              letterSpacing: "-0.01em",
            }}
          >
            {vm.description}
          </div>
        </div>

        {/* Footer Stat Pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {vm.starsLabel ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "12px 22px",
                  borderRadius: 12,
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                  fontSize: 22,
                  fontWeight: 600,
                  color: "#f3f4f6",
                }}
              >
                <StarIconSvg />
                <span>{vm.starsLabel}</span>
              </div>
            ) : null}

            {vm.momentumLabel ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "12px 22px",
                  borderRadius: 12,
                  backgroundColor: "rgba(16, 40, 26, 0.78)",
                  border: "1px solid rgba(34, 197, 94, 0.42)",
                  fontSize: 22,
                  fontWeight: 600,
                  color: "#4ade80",
                }}
              >
                {vm.momentumLabel}
              </div>
            ) : null}

            {vm.language ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "12px 22px",
                  borderRadius: 12,
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                  fontSize: 22,
                  fontWeight: 600,
                  color: "#e5e7eb",
                }}
              >
                <div
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 999,
                    backgroundColor: vm.languageColor || "#9ca3af",
                  }}
                />
                <span>{vm.language}</span>
              </div>
            ) : null}

            {vm.alternativeLabel ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "12px 22px",
                  borderRadius: 12,
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                  fontSize: 22,
                  fontWeight: 600,
                  color: "#e5e7eb",
                }}
              >
                {vm.alternativeLabel}
              </div>
            ) : vm.license ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "12px 22px",
                  borderRadius: 12,
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                  fontSize: 22,
                  fontWeight: 600,
                  color: "#e5e7eb",
                }}
              >
                {vm.license}
              </div>
            ) : null}

            {!vm.isIndexed ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "12px 22px",
                  borderRadius: 12,
                  backgroundColor: "rgba(16, 40, 26, 0.78)",
                  border: "1px solid rgba(34, 197, 94, 0.42)",
                  fontSize: 22,
                  fontWeight: 600,
                  color: "#4ade80",
                }}
              >
                Open-source on GitHub
              </div>
            ) : null}
          </div>

          {vm.areaLabel ? (
            <div
              style={{
                display: "flex",
                fontSize: 20,
                fontWeight: 400,
                color: "#71717a",
                whiteSpace: "nowrap",
              }}
            >
              {vm.areaLabel}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export async function createRepoOgImageResponse({ owner, name, repo }) {
  const vm = buildRepoOgViewModel({ owner, name, repo });
  const [fonts, avatarSrc] = await Promise.all([
    loadGeistFonts(),
    fetchOwnerAvatarDataUrl({ owner: vm.owner, ownerId: vm.ownerId }),
  ]);

  return new ImageResponse(renderRepoOgElement(vm, avatarSrc), {
    ...OG_IMAGE_SIZE,
    fonts,
    headers: {
      "Cache-Control": OG_IMAGE_CACHE_CONTROL,
    },
  });
}
