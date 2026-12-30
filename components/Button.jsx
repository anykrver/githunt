const BASE_CLASS =
  "inline-flex shrink-0 items-center font-sans font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] dark:focus-visible:outline-[#34d399] disabled:pointer-events-none disabled:opacity-50";

const SIZE_CLASSES = {
  sm: "h-8 rounded-md text-xs",
  md: "h-[42px] rounded-md text-sm",
  lg: "h-11 rounded-md text-sm",
};

const ALIGN_CLASSES = {
  center: "justify-center",
  between: "justify-between",
  start: "justify-start text-left",
};

const VARIANT_CLASSES = {
  primary:
    "rounded-md bg-[#15803D] text-[#FFFFFF] hover:bg-[#166534] dark:bg-[#34d399] dark:text-[#09120c] dark:hover:bg-[#6ee7b7]",
  secondary:
    "rounded-lg border border-[#E0E0E0] bg-[#FFFFFF] text-[#7C7C7C] hover:border-[#CCCCCC] hover:bg-[#F3F4FA] hover:text-[#141414] dark:border-[#2d2d2a] dark:bg-[#1a1a19] dark:text-[#d4d4d0] dark:hover:border-[#3f3f3b] dark:hover:bg-[#222220] dark:hover:text-[#f5f5f4]",
  "secondary-active":
    "rounded-lg border border-[#ccebd6] bg-[#eef7f1] text-[#15803D] hover:bg-[#e2f2e7] dark:border-[#233329] dark:bg-[#18281f] dark:text-[#34d399] dark:hover:bg-[#1f3327]",
  tertiary:
    "rounded bg-transparent text-[#4C4C4C] hover:bg-[#F3F4FA] hover:text-[#141414] dark:text-[#a3a39e] dark:hover:bg-[#222220] dark:hover:text-[#f5f5f4]",
  "tertiary-active":
    "rounded bg-[#eef7f1] text-[#15803D] hover:bg-[#e2f2e7] dark:bg-[#18281f] dark:text-[#34d399] dark:hover:bg-[#1f3327]",
  ghost:
    "rounded bg-transparent text-[#4C4C4C] hover:bg-[#F3F4FA] hover:text-[#141414] dark:text-[#a3a39e] dark:hover:bg-[#222220] dark:hover:text-[#f5f5f4]",
  "ghost-active":
    "rounded bg-[#eef7f1] text-[#15803D] hover:bg-[#e2f2e7] dark:bg-[#18281f] dark:text-[#34d399] dark:hover:bg-[#1f3327]",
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
      : size === "sm"
        ? "w-8"
        : "w-[42px]"
    : size === "lg"
      ? "gap-2 px-4"
      : size === "sm"
        ? "gap-1.5 px-2.5"
        : "gap-2 px-4";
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
