"use client";

import { useRef } from "react";
import { useDialogFocus } from "@/lib/useDialogFocus";

/**
 * Shared accessible dialog overlay backed by useDialogFocus (focus trapping,
 * Escape dismissal, body scroll lock, and trigger focus restoration).
 */
export default function Modal({
  open = true,
  onClose,
  labelledBy,
  align = "center",
  initialFocusRef = null,
  overlayClassName = "",
  panelClassName = "",
  children,
}) {
  const dialogRef = useRef(null);

  useDialogFocus({
    open,
    containerRef: dialogRef,
    onClose,
    initialFocusRef,
  });

  if (!open) return null;

  const alignClass =
    align === "top"
      ? "items-start px-4 pt-[12vh] max-sm:px-3 max-sm:pt-6"
      : "items-center p-4";

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-black/45 backdrop-blur-[1px] ${alignClass} ${overlayClassName}`.trim()}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`w-full rounded-xl border border-[#e5e7eb] bg-[#ffffff] text-[#111827] shadow-xl focus:outline-none dark:border-[#26292e] dark:bg-[#17191b] dark:text-[#f3f4f6] ${panelClassName}`.trim()}
      >
        {children}
      </div>
    </div>
  );
}
