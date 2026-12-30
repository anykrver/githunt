import Link from "next/link";

const DEFAULT_SPONSORS = [
  {
    name: "Your Brand",
    initials: "YB",
    description: "Reach developers discovering trending open-source software every day.",
    badge: "Featured slot",
    href: "/how",
  },
  {
    name: "Open Collective",
    initials: "OC",
    description: "Support independent maintainers and self-hosted alternatives.",
    badge: "Partner",
    href: "/collections",
  },
  {
    name: "Sponsor Githunt",
    initials: "SG",
    description: "Put your developer tool in front of high-intent open-source builders.",
    badge: "Open slot",
    href: "/how",
  },
];

export default function SponsorGrid({ sponsors = DEFAULT_SPONSORS }) {
  return (
    <section
      aria-labelledby="sponsors-heading"
      className="mx-auto w-full max-w-[1160px] px-4 pt-12 pb-6 sm:px-6"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="sponsors-heading"
          className="text-sm font-medium text-[#4C4C4C] dark:text-[#a3a39e]"
        >
          Supported by
        </h2>
        <Link
          href="/how"
          className="button-tertiary -mr-2 text-xs text-[#7C7C7C] hover:text-[#141414] dark:text-[#a3a39e] dark:hover:text-[#f5f5f4]"
        >
          Become a sponsor
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sponsors.map((sponsor) => (
          <Link
            key={sponsor.name}
            href={sponsor.href}
            className="card group flex flex-col gap-3 transition-colors duration-150 hover:border-[#CCCCCC] hover:bg-[#F3F4FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:hover:border-[#3f3f3b] dark:hover:bg-[#222220] dark:focus-visible:outline-[#34d399]"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E0E0E0] bg-[#F3F4FA] text-xs font-medium text-[#4C4C4C] dark:border-[#2d2d2a] dark:bg-[#222220] dark:text-[#d4d4d0]"
                >
                  {sponsor.initials}
                </span>
                <span className="truncate text-[15px] font-semibold text-[#141414] group-hover:text-[#15803D] dark:text-[#f5f5f4] dark:group-hover:text-[#34d399]">
                  {sponsor.name}
                </span>
              </div>
              {sponsor.badge && (
                <span className="chip shrink-0 text-[11px] font-medium">
                  {sponsor.badge}
                </span>
              )}
            </div>
            <p className="text-sm leading-relaxed text-[#4C4C4C] dark:text-[#a3a39e]">
              {sponsor.description}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
