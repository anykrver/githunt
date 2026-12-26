const BASE_CLASS =
  "inline-flex h-9 shrink-0 items-center rounded-lg font-sans text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803d]/30 disabled:pointer-events-none disabled:opacity-50";

const ALIGN_CLASSES = {
  center: "justify-center",
  between: "justify-between",
  start: "justify-start text-left",
};

const VARIANT_CLASSES = {
  primary:
    "bg-[#15803d] text-white hover:bg-[#166534] dark:bg-emerald-500 dark:text-[#09120c] dark:hover:bg-emerald-400",
  secondary:
    "border border-[#e5e7eb] bg-[#ffffff] text-[#111827] hover:bg-[#f4f5f6] dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] dark:hover:bg-[#1f2226]",
  "secondary-active":
    "border border-[#15803d]/40 bg-[#eef7f1] text-[#15803d] hover:bg-[#e2f2e7] dark:border-emerald-700 dark:bg-[#18281f] dark:text-emerald-400 dark:hover:bg-[#1f3327]",
  ghost:
    "bg-transparent text-[#374151] hover:bg-[#f4f5f6] hover:text-[#111827] dark:text-[#d1d5db] dark:hover:bg-[#1f2226] dark:hover:text-[#f3f4f6]",
  "ghost-active":
    "bg-[#eef7f1] text-[#15803d] hover:bg-[#e2f2e7] dark:bg-[#18281f] dark:text-emerald-400 dark:hover:bg-[#1f3327]",
};

export function buttonClass({
  variant = "secondary",
  active = false,
  icon = false,
  align = "center",
  className = "",
} = {}) {
  const variantKey =
    active && variant !== "primary" ? `${variant}-active` : variant;
  const layoutClass = icon ? "w-9" : "gap-1.5 px-3.5";
  const alignClass = ALIGN_CLASSES[align] || ALIGN_CLASSES.center;
  const colorClass = VARIANT_CLASSES[variantKey] || VARIANT_CLASSES.secondary;

  return [BASE_CLASS, alignClass, layoutClass, colorClass, className]
    .filter(Boolean)
    .join(" ");
}

export default function Button({
  variant = "secondary",
  active = false,
  icon = false,
  align = "center",
  type = "button",
  className = "",
  ...props
}) {
  return (
    <button
      type={type}
      className={buttonClass({
        variant,
        active,
        icon,
        align,
        className,
      })}
      {...props}
    />
  );
}
