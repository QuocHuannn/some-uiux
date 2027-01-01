"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SITE_FONT } from "./font";

/**
 * A modal sheet of the frame: a native <dialog>, open while it is mounted. Escape, a press beside it and a plain click on
 * a link in it close it; focus goes back to what opened it, and starts on
 * the control with `data-first`. `plain`: on paper (default), else it has the ground in `style`.
 */
export function Sheet({ label, className, style, plain = true, onClose, children }: { label: string; className?: string; style?: CSSProperties; plain?: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current;
    d?.showModal();
    // showModal() gives the focus to the first control; the one marked for it is often another.
    d?.querySelector<HTMLElement>("[data-first]")?.focus();
    // The page behind stays where it is.
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = overflow;
      d?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      className={cn("site-sheet site site-g", plain && "site-plain", SITE_FONT, className)}
      style={style}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        const plainClick = !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0;
        if (e.target === e.currentTarget || (plainClick && e.target instanceof Element && e.target.closest("a[href]:not([target])"))) onClose();
      }}
    >
      {children}
      {/* toast() writes its message here too. */}
      <p role="status" data-said="" className="sr-only" />
    </dialog>
  );
}
