"use client";
/** @registry part-of="task-detail" */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { cn } from "@/lib/some-uiux/utils";
import { TaskGlyphs } from "./task-drawer";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface DetailSheetApi {
  /** The sheet's scrolling body: pass it to TaskDetail's scrollContainer so its header condenses there. */
  scroller: RefObject<HTMLDivElement | null>;
  close: () => void;
}

export interface DetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Accessible name of the dialog. */
  label: string;
  /** Max width in px. Default 720; full screen under 640px. */
  width?: number;
  /** Blur the page behind as well as dimming it. Default false. */
  blur?: boolean;
  children: (api: DetailSheetApi) => ReactNode;
  className?: string;
}

/** A close button for the sheet, to pass as TaskDetail's or TaskDrawer's `trailing`. */
export function DetailSheetClose({ onClick }: { onClick: () => void }) {
  return <Button variant="ghost" aria-label="Close" icon={<TaskGlyphs.close />} onClick={onClick} />;
}

/**
 * A right-side sheet for a task, on the native <dialog>: focus is trapped, Escape and a click on the backdrop close
 * it, focus goes back to what opened it, and the page behind does not scroll. The page is dimmed, not blurred, so a
 * board stays readable (`blur` turns the blur on). Full screen under 640px.
 */
export function DetailSheet({ open, onOpenChange, label, width = 720, blur = false, children, className }: DetailSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // The scroller as state, handed to children as a ref object (TaskDetail's scrollContainer) once it exists.
  const [scrollEl, setScrollEl] = useState<HTMLDivElement | null>(null);
  const scroller = useMemo(() => ({ current: scrollEl }), [scrollEl]);
  const returnTo = useRef<HTMLElement | null>(null);

  useIsoLayoutEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      returnTo.current = document.activeElement as HTMLElement | null;
      d.showModal();
      d.querySelector<HTMLElement>("[data-su-td-scroller]")?.scrollTo({ top: 0 });
    }
    if (!open && d.open) {
      d.close();
      returnTo.current?.focus?.({ preventScroll: true });
    }
  }, [open]);

  // The page behind a modal sheet does not scroll.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [open]);

  const close = () => onOpenChange(false);

  return (
    <dialog
      ref={ref}
      data-su-td-sheet=""
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      // A click on the backdrop lands on the dialog element itself.
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      style={{ maxWidth: width }}
      className={cn(
        "fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full overflow-hidden bg-background p-0 text-foreground",
        "border-l [border-color:color-mix(in_srgb,var(--foreground)_22%,transparent)] shadow-[-24px_0_64px_-24px_rgb(0_0_0/0.4)] max-sm:max-w-none! max-sm:border-l-0",
        // Slides in from the right; the backdrop fades. @starting-style transitions, no keyframes.
        "translate-x-full transition-[translate,overlay,display] transition-discrete duration-(--su-dur-slow) ease-(--su-ease-out) open:translate-x-0 starting:open:translate-x-full motion-reduce:transition-none",
        "backdrop:bg-black/0 backdrop:transition-[background-color,backdrop-filter,overlay,display] backdrop:transition-discrete backdrop:duration-(--su-dur-slow) open:backdrop:bg-black/35 starting:open:backdrop:bg-black/0",
        blur && "open:backdrop:backdrop-blur-[3px]",
        className,
      )}
    >
      <div ref={setScrollEl} data-su-td-scroller="" className="h-full overflow-y-auto overscroll-contain px-5 pb-8 sm:px-8">
        {open && children({ scroller, close })}
      </div>
    </dialog>
  );
}

export default DetailSheet;
