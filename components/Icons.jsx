function IconSvg({ children, size = 16, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

export function MenuIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </IconSvg>
  );
}

export function SearchIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </IconSvg>
  );
}

export function MailIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </IconSvg>
  );
}

export function InfoIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </IconSvg>
  );
}

export function SettingsIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </IconSvg>
  );
}

export function SunIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M3 12h2M19 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </IconSvg>
  );
}

export function MoonIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M20.35 15.35A9 9 0 0 1 8.65 3.65a9 9 0 1 0 11.7 11.7Z" />
    </IconSvg>
  );
}

export function RefreshIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M21 12a9 9 0 0 0-15.5-6.36L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 15.5 6.36L21 16" />
      <path d="M21 21v-5h-5" />
    </IconSvg>
  );
}

export function SlidersIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M4 6h16M7 12h10M10 18h4" />
    </IconSvg>
  );
}

export function StarIcon({ size = 14, filled = false, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
    </svg>
  );
}

export function BookmarkIcon({ size = 14, filled = false, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d="M6 4h12a1 1 0 0 1 1 1v16l-7-4-7 4V5a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

export function ArrowUpIcon({ size = 12, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M12 19V5" />
      <path d="m6 11 6-6 6 6" />
    </IconSvg>
  );
}

export function ArrowDownIcon({ size = 12, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M12 5v14" />
      <path d="m18 13-6 6-6-6" />
    </IconSvg>
  );
}

export function ArrowRightIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </IconSvg>
  );
}

export function UsersIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </IconSvg>
  );
}

export function BulbIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
      <path d="M9 18h6" />
      <path d="M10 22h4" />
    </IconSvg>
  );
}

export function WrenchIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" />
    </IconSvg>
  );
}

export function SparkleIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3Z" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
    </IconSvg>
  );
}

export function TrendUpIcon({ size = 13, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M4 16 10 10l4 4 6-7" />
      <path d="M15 7h5v5" />
    </IconSvg>
  );
}

export function SwapIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M7 7h11l-3-3" />
      <path d="M17 17H6l3 3" />
    </IconSvg>
  );
}

export function MessageIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z" />
    </IconSvg>
  );
}

export function MessageCircleIcon({ size = 14, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
    </svg>
  );
}

export function EyeIcon({ size = 14, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function ScaleIcon({ size = 14, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      <path d="M7 21h10" />
      <path d="M12 3v18" />
      <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
    </svg>
  );
}

export function DownloadIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
      <path d="M12 15V3" />
    </IconSvg>
  );
}

export function TagIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z" />
      <circle cx="7.5" cy="7.5" r=".75" fill="currentColor" stroke="none" />
    </IconSvg>
  );
}

export function CircleDotIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </IconSvg>
  );
}

export function CopyIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <rect width="13" height="13" x="9" y="9" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </IconSvg>
  );
}

export function CheckIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M20 6 9 17l-5-5" />
    </IconSvg>
  );
}

export function ArrowUpRightIcon({ size = 13, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </IconSvg>
  );
}

export function ExternalLinkIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </IconSvg>
  );
}

export function HackerNewsIcon({ size = 16, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
    >
      <rect width="24" height="24" rx="5" fill="#FF6600" />
      <path
        d="M7.2 5.6h2.1L12 11.4l2.7-5.8h2.1L13 13.4v5h-2v-5L7.2 5.6Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function RedditIcon({ size = 16, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
    >
      <circle cx="12" cy="12" r="12" fill="#FF4500" />
      <path
        fill="#FFFFFF"
        d="M18.67 12.1a1.55 1.55 0 0 0-2.64-1.08 7.5 7.5 0 0 0-3.68-1.17l.63-2.95 2.04.44a1.1 1.1 0 1 0 .14-.67l-2.3-.49a.34.34 0 0 0-.4.26l-.7 3.31a7.5 7.5 0 0 0-3.79 1.18A1.55 1.55 0 1 0 6.26 13.5a3.08 3.08 0 0 0-.04.47c0 2.4 2.79 4.35 6.23 4.35s6.23-1.95 6.23-4.35c0-.16-.01-.31-.04-.47.34-.29.55-.72.55-1.18Zm-9.4 1.24a1.12 1.12 0 1 1 2.24 0 1.12 1.12 0 0 1-2.24 0Zm5.45 2.94a4.2 4.2 0 0 1-2.27.64 4.2 4.2 0 0 1-2.27-.64.33.33 0 0 1 .38-.54c.54.38 1.2.54 1.89.54s1.35-.16 1.89-.54a.33.33 0 0 1 .38.54Zm-.2-1.82a1.12 1.12 0 1 1 1.12-1.12 1.12 1.12 0 0 1-1.12 1.12Z"
      />
    </svg>
  );
}

export function LayersIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
      <path d="m3 12 9 4.5 9-4.5" />
      <path d="m3 16.5 9 4.5 9-4.5" />
    </IconSvg>
  );
}

export function ChevronDownIcon({ size = 12, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="m6 9 6 6 6-6" />
    </IconSvg>
  );
}

export function ChevronRightIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="m9 18 6-6-6-6" />
    </IconSvg>
  );
}

export function PlusIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </IconSvg>
  );
}

export function LayoutGridIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </IconSvg>
  );
}

export function CloseIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </IconSvg>
  );
}

export function ShareIcon({ size = 14, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.59 13.51 6.83 3.98" />
      <path d="m15.41 6.51-6.82 3.98" />
    </IconSvg>
  );
}

export function CompassIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="m16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12Z" />
    </IconSvg>
  );
}

export function GemIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M6 4h12l4 6-10 10L2 10l4-6Z" />
      <path d="M2 10h20" />
      <path d="m12 20-4-10 4-6 4 6-4 10Z" />
    </IconSvg>
  );
}

export function ClockIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </IconSvg>
  );
}

export function RepeatIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </IconSvg>
  );
}

export function CpuIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <rect x="9.5" y="9.5" width="5" height="5" rx="0.5" />
      <path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" />
    </IconSvg>
  );
}

export function TerminalIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="m7 9 3 3-3 3" />
      <path d="M13 15h4" />
    </IconSvg>
  );
}

export function ImageIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="9.5" r="1.5" />
      <path d="m21 16-5-5-8 8" />
    </IconSvg>
  );
}

export function MonitorIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </IconSvg>
  );
}

export function CheckSquareIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
    </IconSvg>
  );
}

export function ShieldIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M12 3 5 6v5.5c0 4.2 3 8 7 9.5 4-1.5 7-5.3 7-9.5V6l-7-3Z" />
    </IconSvg>
  );
}

export function ServerIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <rect x="3" y="4" width="18" height="7" rx="1.5" />
      <rect x="3" y="13" width="18" height="7" rx="1.5" />
      <path d="M7 7.5h.01M7 16.5h.01" />
    </IconSvg>
  );
}

export function GlobeIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18" />
      <path d="M12 3a13.5 13.5 0 0 0 0 18 13.5 13.5 0 0 0 0-18Z" />
    </IconSvg>
  );
}

export function RadioIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <circle cx="12" cy="12" r="2" />
      <path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8" />
    </IconSvg>
  );
}

export function DatabaseIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <ellipse cx="12" cy="6" rx="8" ry="3" />
      <path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6" />
      <path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
    </IconSvg>
  );
}

export function GamepadIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <rect x="2" y="7" width="20" height="10" rx="5" />
      <path d="M6.5 12h4M8.5 10v4" />
      <path d="M15.5 11h.01M17.5 13h.01" />
    </IconSvg>
  );
}

export function BookIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M12 6a4 4 0 0 0-4-2H4v14h4a4 4 0 0 1 4 2" />
      <path d="M12 6a4 4 0 0 1 4-2h4v14h-4a4 4 0 0 0-4 2" />
      <path d="M12 6v14" />
    </IconSvg>
  );
}

export function FlaskIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <path d="M9 3h6M10 3v5.5L5.2 17a2 2 0 0 0 1.8 3h10a2 2 0 0 0 1.8-3L14 8.5V3" />
      <path d="M7.5 14h9" />
    </IconSvg>
  );
}

export function CreditCardIcon({ size = 16, className = "" }) {
  return (
    <IconSvg size={size} className={className}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" />
    </IconSvg>
  );
}

export function GitHubIcon({ size = 14, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      className={`shrink-0 ${className}`}
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}
