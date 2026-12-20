"use client";
/** @registry name="hide-on-scroll" type="ui" title="Hide On Scroll" description="A toolbar that gets out of the way while you read: it slides off as you scroll down, comes back the moment you scroll up, and stays put near the top, while a hairline under it appears once content runs beneath. Keyboard focus moving into the bar always brings it back. A scroll region with a top or bottom bar, plus useHideOnScroll for the page's own header." */
/* Adapted from ddoemonn/interior (MIT, © 2026 ozzy) components/interior/hide-on-scroll.tsx @c4ff60a. */

/*
 * Direction is decided from accumulated scroll distance, not single events, so a trackpad's jitter or a momentum
 * bounce does not flicker the bar: it hides after `hideAfter` px of travel down and returns after `revealAfter` px up.
 * The bar is sticky inside the scroller, so it takes room only at the top and nothing needs measuring to lay out;
 * hiding is a translate on the glide curve.
 */

import { useCallback, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface UseHideOnScrollOptions {
  /** Scroll distance down, px, before the bar hides. Default 12. */
  hideAfter?: number;
  /** Scroll distance up, px, before it returns. Default 8. */
  revealAfter?: number;
  /** Within this many px of the top the bar always shows. Default 24. */
  topGuard?: number;
  /** Keep the bar shown (focus inside it, a menu open from it). */
  pinned?: boolean;
}

export interface UseHideOnScrollResult<T extends HTMLElement> {
  /** Attach to the scroll container. Leave it unattached to follow the window's scroll. */
  ref: RefObject<T | null>;
  hidden: boolean;
  /** At (or within topGuard of) the top. */
  atTop: boolean;
}

/** Hidden after a scroll down, shown after a scroll up or near the top. Works on a container (attach `ref`) or the window. */
export function useHideOnScroll<T extends HTMLElement = HTMLDivElement>({ hideAfter = 12, revealAfter = 8, topGuard = 24, pinned = false }: UseHideOnScrollOptions = {}): UseHideOnScrollResult<T> {
  const ref = useRef<T | null>(null);
  const [hidden, setHidden] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const held = useRef(pinned);
  const evaluateRef = useRef<() => void>(() => {});

  useEffect(() => {
    held.current = pinned;
    // Pinning shows the bar at once; unpinning waits for the next scroll to decide.
    if (pinned) evaluateRef.current();
  }, [pinned]);

  useEffect(() => {
    const el = ref.current;
    const down = Math.max(1, hideAfter);
    const up = Math.max(1, revealAfter);
    const guard = Math.max(0, topGuard);
    const readY = () => (el ? el.scrollTop : window.scrollY);
    const readMax = () => (el ? el.scrollHeight - el.clientHeight : document.documentElement.scrollHeight - window.innerHeight);
    let last = readY();
    let travel = 0;
    let frame = 0;

    const evaluate = () => {
      frame = 0;
      const max = readMax();
      const y = readY();
      // Nothing to scroll: the bar stays.
      if (max <= guard) {
        travel = 0;
        last = y;
        setAtTop(true);
        setHidden(false);
        return;
      }
      // Rubber-band overscroll past either end is not a direction.
      if (y < 0 || y > max) return;
      const dy = y - last;
      last = y;
      const top = y <= guard;
      setAtTop(top);
      if (held.current || top) {
        travel = 0;
        setHidden(false);
        return;
      }
      if (dy === 0) return;
      if (dy > 0 !== travel > 0) travel = 0;
      travel += dy;
      if (travel >= down) {
        travel = 0;
        setHidden(true);
      } else if (travel <= -up) {
        travel = 0;
        setHidden(false);
      }
    };
    evaluateRef.current = evaluate;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(evaluate);
    };
    schedule();
    const target: HTMLElement | Window = el ?? window;
    target.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Content that grows or shrinks can make the region stop (or start) scrolling.
    const ro = el && typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    if (el && ro) {
      ro.observe(el);
      for (const child of el.children) ro.observe(child);
    }
    return () => {
      target.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      ro?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      evaluateRef.current = () => {};
    };
  }, [hideAfter, revealAfter, topGuard]);

  return { ref, hidden, atTop };
}

export interface HideOnScrollProps extends UseHideOnScrollOptions {
  /** The toolbar's content. */
  bar: ReactNode;
  /** The scrolling content. */
  children: ReactNode;
  /** Bar at the top (slides up) or the bottom (slides down, as a phone's action bar). Default "top". */
  side?: "top" | "bottom";
  /** Height of the scroll region, px. Default 320. */
  maxHeight?: number;
  /** Accessible name of the scroll region. Default "Scrollable content". */
  label?: string;
  /** Accessible name of the bar (a role="toolbar" when given). */
  barLabel?: string;
  onHiddenChange?: (hidden: boolean) => void;
  className?: string;
  barClassName?: string;
}

/** A framed scroll region whose bar hides while you scroll toward more content and returns when you head back. */
export function HideOnScroll({ bar, children, side = "top", maxHeight = 320, label = "Scrollable content", barLabel, pinned = false, hideAfter, revealAfter, topGuard, onHiddenChange, className, barClassName }: HideOnScrollProps) {
  const [focusWithin, setFocusWithin] = useState(false);
  const { ref, hidden, atTop } = useHideOnScroll<HTMLDivElement>({ hideAfter, revealAfter, topGuard, pinned: pinned || focusWithin });
  const barRef = useRef<HTMLDivElement>(null);
  const bottom = side === "bottom";

  const reported = useRef(hidden);
  useEffect(() => {
    if (reported.current === hidden) return;
    reported.current = hidden;
    onHiddenChange?.(hidden);
  }, [hidden, onHiddenChange]);

  // Focus scrolled into view must clear the bar: keep scroll padding equal to its height.
  useEffect(() => {
    const el = ref.current;
    const b = barRef.current;
    if (!el || !b || typeof ResizeObserver === "undefined") return;
    const property = bottom ? "scroll-padding-bottom" : "scroll-padding-top";
    const ro = new ResizeObserver(() => {
      el.style.setProperty(property, `${b.offsetHeight + 8}px`);
    });
    ro.observe(b);
    return () => {
      ro.disconnect();
      el.style.removeProperty(property);
    };
  }, [ref, bottom]);

  // Only keyboard focus pins the bar: a mouse click on one of its buttons leaves focus there, and the bar must still
  // step aside on the next scroll down. A key pressed inside the bar counts as keyboard use.
  const onFocus = useCallback((e: FocusEvent<HTMLDivElement>) => setFocusWithin(e.target.matches(":focus-visible")), []);
  const onKeyDown = useCallback((e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Shift" && e.key !== "Control" && e.key !== "Alt" && e.key !== "Meta") setFocusWithin(true);
  }, []);
  const onBlur = useCallback((e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusWithin(false);
  }, []);

  const barEl = (
    <div
      ref={barRef}
      role={barLabel ? "toolbar" : undefined}
      aria-label={barLabel}
      data-hidden={hidden || undefined}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      className={cn(
        "sticky z-10 flex min-h-11 items-center gap-2 bg-card px-3 py-1.5 transition-[translate] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none",
        bottom ? "bottom-0 data-[hidden]:translate-y-full" : "top-0 data-[hidden]:-translate-y-full",
        barClassName,
      )}
    >
      {bar}
      {/* A hairline once content runs beneath the bar. */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 h-px bg-border transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none",
          bottom ? "top-0" : "bottom-0",
          bottom || !atTop ? "opacity-100" : "opacity-0",
        )}
      />
    </div>
  );

  return (
    // The focus ring of the scroll region is drawn on the frame, so the sticky bar never covers part of it.
    <div className={cn("relative w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card has-[>[role=region]:focus-visible]:outline-2 has-[>[role=region]:focus-visible]:outline-offset-2 has-[>[role=region]:focus-visible]:outline-ring has-[>[role=region]:focus-visible]:outline-solid", className)}>
      <div
        ref={ref}
        // A scroll region must be reachable by keyboard to scroll it with the arrow keys.
        tabIndex={0}
        role="region"
        aria-label={label}
        style={{ maxHeight }}
        className="overflow-y-auto overscroll-y-contain rounded-[inherit] outline-none"
      >
        {!bottom && barEl}
        <div>{children}</div>
        {bottom && barEl}
      </div>
    </div>
  );
}
