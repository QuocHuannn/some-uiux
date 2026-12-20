"use client";
/** @registry name="drawer" type="ui" title="Drawer" description="A bottom sheet with a trigger: pull its handle down to dismiss, a fixed or full height, snap points it rests at, and the same slide as Sheet. Controlled or uncontrolled." */

/* Snap points adapted from starc007/ui-components (MIT, © 2026 Saurabh Chauhan) components/motion/bottom-sheet.tsx
   @3dab42e: heights the sheet rests at, a pull up or a flick to the next one, down past the lowest to dismiss. Changes:
   the kit Sheet underneath (native dialog), a handle button that steps through the heights from the keyboard, focus
   below the fold expanding the sheet, transform-only movement, lost pointer capture and cancelled touches settling. */

import { cloneElement, useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactElement, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "./button";
import { Sheet, type SheetProps } from "./sheet";

const HEIGHT = {
  auto: "",
  half: "h-[50dvh]",
  full: "h-[85dvh]",
} as const;

export interface DrawerProps extends Omit<SheetProps, "side" | "size" | "open" | "onOpenChange" | "children" | "footer"> {
  /** The element that opens it (usually a Button). It is cloned with onClick, aria-haspopup and aria-expanded. */
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** "auto" fits the content (up to 85% of the screen), "half" and "full" fix the height. Default "auto". Ignored with snapPoints. */
  height?: keyof typeof HEIGHT;
  /**
   * Heights the drawer rests at, as fractions of the screen height from low to high (e.g. [0.45, 0.92]). Pull the
   * handle up or flick to the next one, down past the lowest to dismiss; the handle button steps through them.
   */
  snapPoints?: readonly number[];
  /** Controlled snap index. Pair with onSnapChange. */
  snap?: number;
  /** Snap index it opens at when uncontrolled. Default 0 (the lowest). */
  defaultSnap?: number;
  onSnapChange?: (index: number) => void;
  /** Content, or a function that gets `close` so a row or a button can dismiss it. */
  children?: ReactNode | ((close: () => void) => ReactNode);
  footer?: ReactNode | ((close: () => void) => ReactNode);
}

/**
 * A drawer: Sheet from the bottom edge with its own trigger and state. Pull the handle or the header down to
 * dismiss (past 30% of its height, or a quick flick), or press Escape or the backdrop. Focus is trapped while it
 * is open and returns to the trigger. Reduced motion: it fades instead of sliding.
 */
export function Drawer({ trigger, open: openProp, defaultOpen = false, onOpenChange, height = "auto", snapPoints, snap, defaultSnap = 0, onSnapChange, children, footer, className, ...sheet }: DrawerProps) {
  const [own, setOwn] = useState(defaultOpen);
  const open = openProp ?? own;
  const set = (v: boolean) => {
    if (openProp === undefined) setOwn(v);
    onOpenChange?.(v);
  };
  const close = () => set(false);
  const props = trigger?.props as { onClick?: (e: unknown) => void } | undefined;
  const body = typeof children === "function" ? children(close) : children;
  const foot = typeof footer === "function" ? footer(close) : footer;

  return (
    <>
      {trigger
        ? cloneElement(trigger as ReactElement<Record<string, unknown>>, {
            "aria-haspopup": "dialog",
            "aria-expanded": open,
            onClick: (e: { defaultPrevented?: boolean }) => {
              props?.onClick?.(e);
              if (!e.defaultPrevented) set(true);
            },
          })
        : null}
      {snapPoints && snapPoints.length > 0 ? (
        <SnapSheet {...sheet} open={open} onOpenChange={set} points={snapPoints} snap={snap} defaultSnap={defaultSnap} onSnapChange={onSnapChange} className={className} footer={foot}>
          {body}
        </SnapSheet>
      ) : (
        <Sheet {...sheet} side="bottom" open={open} onOpenChange={set} className={cn(HEIGHT[height], className)} footer={foot}>
          {body}
        </Sheet>
      )}
    </>
  );
}

interface SnapSheetProps extends Omit<SheetProps, "side" | "size" | "bare" | "footer"> {
  points: readonly number[];
  snap?: number;
  defaultSnap: number;
  onSnapChange?: (index: number) => void;
  footer?: ReactNode;
}

/** The pointer fields a drag reads: window events and React's synthetic ones both carry them. */
type Ptr = Pick<PointerEvent, "pointerId" | "clientX" | "clientY" | "timeStamp" | "type" | "pointerType" | "buttons">;

/** A flick faster than this (px per ms) moves one snap point, or dismisses from the lowest. */
const FLICK = 0.5;
/** Past the highest point the panel gives a little and resists (the kit's rubber band, kept local: drawer has no motion dependency). */
const rubberBand = (over: number, limit: number) => limit * Math.tanh(over / limit);

/**
 * The drawer with snap points: the dialog is as tall as the highest point and stays put; the panel inside slides down
 * by transform to rest lower, so nothing is laid out again while it moves.
 */
function SnapSheet({ open, onOpenChange, points: raw, snap: snapProp, defaultSnap, onSnapChange, title, description, children, footer, dragToDismiss = true, bodyClassName, className, label, ...sheet }: SnapSheetProps) {
  const points = [...raw].map((p) => Math.min(1, Math.max(0.1, p))).sort((a, b) => a - b);
  const last = points.length - 1;
  const [ownSnap, setOwnSnap] = useState(Math.min(last, Math.max(0, defaultSnap)));
  const index = Math.min(last, Math.max(0, snapProp ?? ownSnap));
  const wrap = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const grip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; ly: number; t: number; v: number; moved: boolean; detach: () => void } | null>(null);
  const titleId = useId();
  const descId = useId();
  const top = points[last];

  const choose = (i: number) => {
    const next = Math.min(last, Math.max(0, i));
    if (snapProp === undefined) setOwnSnap(next);
    onSnapChange?.(next);
  };

  // Each opening starts at the default point (uncontrolled).
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open && snapProp === undefined) setOwnSnap(Math.min(last, Math.max(0, defaultSnap)));
  }

  /** How far down the panel rests at snap `i`, in px. */
  const offsetOf = (i: number) => (top - points[i]) * window.innerHeight;
  const place = (px: number, live: boolean) => {
    const el = panel.current;
    if (!el) return;
    el.toggleAttribute("data-dragging", live);
    el.style.transform = `translateY(${px}px)`;
    // The footer rides up by the same amount, so its actions stay on screen at every height.
    el.style.setProperty("--su-snap-off", `${Math.max(0, px)}px`);
  };
  // Rest at the current point (and follow changes of it, or of the window height).
  useEffect(() => {
    if (!open) return;
    const rest = () => !drag.current && place(offsetOf(index), false);
    rest();
    window.addEventListener("resize", rest);
    return () => window.removeEventListener("resize", rest);
  });
  useEffect(() => () => drag.current?.detach(), []);

  const down = (e: ReactPointerEvent<HTMLElement>) => {
    if (!dragToDismiss || e.button !== 0 || !e.isPrimary || (e.target as Element).closest("button:not([data-handle]), a, input, textarea, select")) return;
    drag.current?.detach();
    // Followed on the window: capture is only taken once the pointer moves (so a plain click still reaches the handle),
    // and a fast pointer can leave the grip before that.
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    const detach = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ly: e.clientY, t: e.timeStamp, v: 0, moved: false, detach };
  };
  const move = (e: Ptr) => {
    const s = drag.current;
    if (!s || s.id !== e.pointerId) return;
    if (e.pointerType === "mouse" && e.buttons === 0) return up(e);
    const dy = e.clientY - s.y;
    if (!s.moved) {
      // Any direction counts, so a press slid sideways off the panel does not end in a click on the backdrop.
      if (Math.hypot(e.clientX - s.x, dy) < 4) return;
      s.moved = true;
      grip.current?.setPointerCapture(e.pointerId);
    }
    const dt = e.timeStamp - s.t;
    if (dt > 0) s.v = (e.clientY - s.ly) / dt;
    s.t = e.timeStamp;
    s.ly = e.clientY;
    const at = offsetOf(index) + dy;
    // Above the highest point it gives a little and resists.
    place(at < 0 ? -rubberBand(-at, 32) : at, true);
  };
  const up = (e: Ptr) => {
    const s = drag.current;
    if (!s || s.id !== e.pointerId) return;
    drag.current = null;
    s.detach();
    if (grip.current?.hasPointerCapture(e.pointerId)) grip.current.releasePointerCapture(e.pointerId);
    if (!s.moved) return;
    // The click that ends a drag must not step the handle, nor land on the dialog (it closes on a backdrop click)
    // when the pointer ran past the top of the panel. Only that one click: removed right after this event.
    const swallow = (ev: MouseEvent) => {
      if (ev.detail === 0) return;
      ev.preventDefault();
      ev.stopPropagation();
    };
    window.addEventListener("click", swallow, { capture: true, once: true });
    window.setTimeout(() => window.removeEventListener("click", swallow, true), 0);
    const cancelled = e.type !== "pointerup";
    const shown = points[index] * window.innerHeight - (e.clientY - s.y);
    let next = index;
    if (!cancelled) {
      if (s.v > FLICK) next = index - 1;
      else if (s.v < -FLICK) next = index + 1;
      else {
        // The point nearest to where it was let go; under half of the lowest point dismisses.
        let best = Infinity;
        points.forEach((p, i) => {
          const d = Math.abs(p * window.innerHeight - shown);
          if (d < best) {
            best = d;
            next = i;
          }
        });
        if (shown < points[0] * window.innerHeight * 0.5) next = -1;
      }
    }
    if (next < 0) {
      place(offsetOf(index), false);
      return onOpenChange(false);
    }
    const target = Math.min(last, next);
    place(offsetOf(target), false);
    if (target !== index) choose(target);
  };

  const word = index < last ? "Expand" : "Collapse";

  return (
    <div ref={wrap} className="contents" style={{ "--su-drawer-h": `${top * 100}dvh` } as CSSProperties}>
      <Sheet
        {...sheet}
        open={open}
        onOpenChange={onOpenChange}
        side="bottom"
        bare
        label={label}
        onOpen={(d) => {
          if (title) d.setAttribute("aria-labelledby", titleId);
          if (description) d.setAttribute("aria-describedby", descId);
          sheet.onOpen?.(d);
        }}
        className="h-(--su-drawer-h) max-h-none overflow-visible rounded-none border-0 bg-transparent shadow-none"
      >
        <div
          ref={panel}
          // Focus that lands below the visible part (Tab, a search field) expands the drawer to its highest point.
          onFocusCapture={(e) => {
            // Measured from the panel's top, so the opening slide (when the panel is still below the screen) does not count.
            const p = panel.current;
            if (!p || index >= last || e.target === p || (e.target as Element).closest("[data-snap-footer]")) return;
            const foot = p.querySelector<HTMLElement>("[data-snap-footer]")?.offsetHeight ?? 0;
            const bottom = (e.target as HTMLElement).getBoundingClientRect().bottom - p.getBoundingClientRect().top;
            if (bottom > points[index] * window.innerHeight - foot) choose(last);
          }}
          className={cn(
            "group/snap absolute inset-0 flex flex-col overflow-hidden rounded-t-2xl border-t bg-popover pb-[env(safe-area-inset-bottom)] shadow-[0_24px_64px_-16px_rgb(0_0_0/0.35)] transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) data-dragging:transition-none motion-reduce:transition-none",
            className,
          )}
        >
          <div ref={grip} onPointerDown={down} onLostPointerCapture={(e) => e.target === e.currentTarget && up(e)} className={cn("flex-none", dragToDismiss && "cursor-grab touch-none select-none active:cursor-grabbing")}>
            <button
              type="button"
              data-handle=""
              aria-label={`${word} the drawer`}
              onClick={() => choose(index < last ? index + 1 : 0)}
              className="mx-auto mt-1 grid h-5 w-14 place-items-center rounded-full outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring focus-visible:outline-solid"
            >
              <span aria-hidden="true" className="h-1 w-9 rounded-full bg-border" />
            </button>
            <div className="flex items-start gap-3 px-5 pb-2 pt-2">
              <div className="min-w-0 flex-1">
                {title && (
                  <h2 id={titleId} className="text-base font-semibold tracking-tight">
                    {title}
                  </h2>
                )}
                {description && (
                  <p id={descId} className="mt-1 leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Close"
                onClick={() => onOpenChange(false)}
                className="-mr-2 -mt-1"
                icon={
                  <svg viewBox="0 0 16 16">
                    <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                }
              />
            </div>
          </div>
          {children && (
            <div
              // Scrolling the content while the drawer is low opens it to the top: the rest of the list is below the fold.
              onScroll={(e) => e.currentTarget.scrollTop > 0 && index < last && choose(last)}
              className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", bodyClassName ?? "px-5 py-3")}
            >
              {children}
            </div>
          )}
          {footer && (
            <div data-snap-footer="" className="flex flex-none translate-y-[calc(-1*var(--su-snap-off,0px))] justify-end gap-2 border-t bg-[color-mix(in_oklab,var(--muted)_30%,var(--popover))] px-5 py-3 transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) group-data-dragging/snap:transition-none motion-reduce:transition-none">
              <div className="contents">{footer}</div>
            </div>
          )}
        </div>
      </Sheet>
    </div>
  );
}

export default Drawer;
