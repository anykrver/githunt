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
      {/* Geometric G frame */}
      <path
        d="M32 6A26 26 0 1 0 58 32H42V40.5H46.14A16.5 16.5 0 1 1 32 15.5Z"
        className="fill-[#141414] dark:fill-[#FFFFFF]"
      />
      {/* 45-degree NE discovery arrow and branch stem */}
      <path
        d="M40 8H56V24H49V19.95L34.47 34.47L29.53 29.53L44.05 15H40Z"
        className="fill-[#15803D] dark:fill-[#34d399]"
      />
      {/* Central commit node */}
      <circle
        cx="32"
        cy="32"
        r="5.8"
        className="fill-[#15803D] dark:fill-[#34d399]"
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
          <span className="text-[#141414] dark:text-[#FFFFFF]">Git</span>
          <span className="text-[#15803D] dark:text-[#34d399]">hunt</span>
        </span>
        {showTagline && (
          <span className="mt-1 inline-flex items-center gap-1.5 text-[10px] font-normal tracking-wide text-[#4C4C4C] dark:text-[#a3a39e]">
            <span>Discover</span>
            <span aria-hidden="true" className="h-[3px] w-[3px] rounded-full bg-[#15803D] dark:bg-[#34d399]" />
            <span>Explore</span>
            <span aria-hidden="true" className="h-[3px] w-[3px] rounded-full bg-[#15803D] dark:bg-[#34d399]" />
            <span>Build</span>
          </span>
        )}
      </span>
    </span>
  );
}
