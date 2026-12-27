export function GithuntMark({ size = 28, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={`shrink-0 ${className}`}
    >
      {/* Circular G ring with Octocat silhouette cutout */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M31 11C18.85 11 9 20.85 9 33C9 45.15 18.85 55 31 55C41.88 55 50.92 47.09 52.69 36.71L53 34.8H32.5V40.8H44.45C42.02 45.65 36.93 48.9 31 48.9C22.22 48.9 15.1 41.78 15.1 33C15.1 24.22 22.22 17.1 31 17.1C36.66 17.1 41.63 20.06 44.44 24.53L50.85 20.71C46.79 14.84 39.37 11 31 11Z"
        className="fill-[#111827] dark:fill-[#f3f4f6]"
      />
      {/* Cat-ear silhouette inside the G */}
      <path
        d="M21.8 24.2L24.8 27.6C26.5 26.8 28.6 26.4 30.8 26.4C33 26.4 35.1 26.8 36.8 27.6L39.8 24.2C40.7 26.2 40.9 28.3 40.3 30.1C41.5 31.6 42.1 33.4 42.1 35.5C42.1 40.6 38.2 44.4 30.8 44.4C23.4 44.4 19.5 40.6 19.5 35.5C19.5 33.4 20.1 31.6 21.3 30.1C20.7 28.3 20.9 26.2 21.8 24.2Z"
        className="fill-[#111827] dark:fill-[#f3f4f6]"
      />
      {/* Green orbit swoosh */}
      <path
        d="M5.5 44.5C1.5 39.8 11.2 31.4 27.2 25.5C41.8 20.1 55.2 19.2 58.6 23.2C61.2 26.3 56.2 32.1 47 37.3C54.1 32.7 57.6 28.1 55.8 25.8C53.2 22.5 41.2 23.5 28.3 28.2C14.1 33.4 5.2 40.4 7.7 43.7C9.4 45.9 15.6 46.2 23.7 44.8C14.8 47.4 8.1 47.6 5.5 44.5Z"
        className="fill-[#16a34a] dark:fill-[#22c55e]"
      />
      {/* Top-right 4-point star */}
      <path
        d="M53.5 4L55.2 10.3L61.5 12L55.2 13.7L53.5 20L51.8 13.7L45.5 12L51.8 10.3L53.5 4Z"
        className="fill-[#16a34a] dark:fill-[#22c55e]"
      />
    </svg>
  );
}

export default function GithuntLogo({
  size = 28,
  showTagline = false,
  compactOnXs = false,
  className = "",
}) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap ${className}`}>
      <GithuntMark size={size} />
      <span
        className={`flex-col leading-none ${
          compactOnXs ? "hidden min-[380px]:flex" : "flex"
        }`}
      >
        <span className="text-[16px] font-semibold tracking-tight">
          <span className="text-[#111827] dark:text-[#f3f4f6]">Git</span>
          <span className="text-[#16a34a] dark:text-[#22c55e]">hunt</span>
        </span>
        {showTagline && (
          <span className="mt-1 text-[10px] font-normal tracking-wide text-[#6b7280] dark:text-[#9ca3af]">
            Discover · Explore · Build
          </span>
        )}
      </span>
    </span>
  );
}
