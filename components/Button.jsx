const BASE_CLASS =
  "inline-flex shrink-0 items-center font-sans font-medium whitespace-nowrap transition-[transform,background-color,border-color,color,box-shadow,filter] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] dark:focus-visible:outline-emerald-400 disabled:pointer-events-none disabled:opacity-50";

const SIZE_CLASSES = {
  md: "h-9 rounded-lg text-xs",
  lg: "h-11 rounded-md text-sm",
};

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
  size = "md",
  active = false,
  icon = false,
  align = "center",
  className = "",
} = {}) {
  const variantKey =
    active && variant !== "primary" ? `${variant}-active` : variant;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const layoutClass = icon
    ? size === "lg"
      ? "w-11"
      : "w-9"
    : size === "lg"
      ? "gap-2 px-4"
      : "gap-1.5 px-3.5";
  const alignClass = ALIGN_CLASSES[align] || ALIGN_CLASSES.center;
  const colorClass = VARIANT_CLASSES[variantKey] || VARIANT_CLASSES.secondary;

  return [BASE_CLASS, sizeClass, alignClass, layoutClass, colorClass, className]
    .filter(Boolean)
    .join(" ");
}

export default function Button({
  variant = "secondary",
  size = "md",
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
        size,
        active,
        icon,
        align,
        className,
      })}
      {...props}
    />
  );
}
