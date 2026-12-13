"use client";
/** @registry name="scroll-progress" type="ui" title="Scroll Progress" description="A thin bar that fills as you scroll the page or a scroll container, for reading progress on articles, docs and long forms. Optional track and light spring, top or bottom, reports progress through onChange. A scaleX transform written on scroll, no frame loop at rest; follows exactly with reduced motion." */

// Adapted from ibelick/motion-primitives (MIT, © 2024 ibelick) components/core/scroll-progress.tsx @120f64f
// and magicuidesign/magicui (MIT, © Magic UI) apps/www/registry/magicui/scroll-progress.tsx @2ef6969.

/**
 * ScrollProgress: a thin bar that fills from the start edge as the page (or `container`) scrolls.
 *
 * It reads the scroll position on scroll and on resize (a ResizeObserver also catches content that grows) and
 * writes one `scaleX` transform, so there is no layout work and nothing runs while the page is still. `smooth`
 * eases the bar toward the position with a short spring; reduced motion always follows exactly.
 *
 * The page bar is `fixed` at the top of the viewport; inside a container it is `sticky` at the container's top
 * and takes no height (a negative margin), so it never shifts the content. The bar is decorative (aria-hidden):
 * pass `label` to expose it as a progressbar, which screen readers announce only when asked.
 */
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useReducedMotion } from "../illustrations/use-in-view";

/* ── Pure helpers (exported for tests) ── */

/** Progress 0..1 from a scroll offset; 0 when there is nothing to scroll. */
export function scrollFraction(offset: number, scrollSize: number, clientSize: number): number {
  const max = scrollSize - clientSize;
  if (max <= 0.5) return 0;
  return Math.min(1, Math.max(0, offset / max));
}

/* ── Component ── */

export interface ScrollProgressProps {
  /** The scroll container to follow. Leave it out to follow the page. */
  container?: RefObject<HTMLElement | null>;
  /** Which edge the bar sits on. Default "top". */
  position?: "top" | "bottom";
  /** Ease toward the scroll position with a short spring instead of following exactly. Default false. */
  smooth?: boolean;
  /** Show a faint track under the bar. Default false. */
  track?: boolean;
  /** Called with the progress 0..1 when it changes (rounded to 0.1%). */
  onChange?: (progress: number) => void;
  /** Expose the bar as a progressbar with this name, e.g. "Reading progress". Default: decorative. */
  label?: string;
  /** Classes for the root: height, z-index, placement. Default height 2px. */
  className?: string;
  /** Classes for the bar: its colour. Default the accent. */
  barClassName?: string;
  style?: CSSProperties;
}

export function ScrollProgress({ container, position = "top", smooth = false, track = false, onChange, label, className, barClassName, style }: ScrollProgressProps) {
  const bar = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const ease = smooth && !reduced;
  const report = useRef(onChange);
  const [now, setNow] = useState(0);
  useEffect(() => {
    report.current = onChange;
  });

  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const box = container?.current ?? null;
    const target: EventTarget = box ?? window;
    let p = 0;
    let shown = -1;
    let sent = -1;
    // The spring's own position and speed; `shown` is only what was last written, to skip tiny DOM writes.
    let x = -1;
    let v = 0;
    let raf = 0;
    let last = 0;

    const read = () => {
      if (box) return scrollFraction(box.scrollTop, box.scrollHeight, box.clientHeight);
      const doc = document.documentElement;
      return scrollFraction(window.scrollY, doc.scrollHeight, window.innerHeight);
    };
    const paint = (to: number, exact = false) => {
      if (!exact && Math.abs(to - shown) < 0.0005) return;
      shown = to;
      el.style.transform = `scaleX(${to.toFixed(4)})`;
    };
    const tick = (t: number) => {
      raf = 0;
      if (!ease || x < 0) {
        x = p;
        v = 0;
        paint(p, true);
        return;
      }
      // A critically damped spring toward p: quick, no overshoot past the ends.
      const dt = last ? Math.min(0.032, (t - last) / 1000) : 1 / 60;
      last = t;
      v += ((p - x) * 400 - v * 40) * dt;
      x = Math.min(1, Math.max(0, x + v * dt));
      if (Math.abs(p - x) < 0.0005 && Math.abs(v) < 0.01) {
        x = p;
        v = 0;
        last = 0;
        paint(p, true);
        return;
      }
      paint(x);
      raf = requestAnimationFrame(tick);
    };
    const update = () => {
      p = read();
      const rounded = Math.round(p * 1000) / 1000;
      if (rounded !== sent) {
        sent = rounded;
        report.current?.(rounded);
        if (label) setNow(Math.round(p * 100));
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };

    update();
    target.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(update);
      const observed = box ?? document.documentElement;
      ro.observe(observed);
      for (const child of Array.from(observed.children)) ro.observe(child);
    }
    return () => {
      cancelAnimationFrame(raf);
      target.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      ro?.disconnect();
    };
  }, [container, ease, label]);

  const inContainer = !!container;
  const a11y = label ? { role: "progressbar", "aria-label": label, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": now } : { "aria-hidden": true as const };

  return (
    <div
      {...a11y}
      data-slot="scroll-progress"
      className={cn(
        "pointer-events-none z-30 h-0.5 overflow-hidden",
        inContainer ? "sticky inset-x-0" : "fixed inset-x-0",
        position === "top" ? "top-0" : "bottom-0",
        inContainer && (position === "top" ? "-mb-0.5" : "-mt-0.5"),
        track && "bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]",
        className,
      )}
      style={style}
    >
      <div ref={bar} className={cn("h-full w-full origin-left bg-[var(--su-accent,var(--primary))] rtl:origin-right", barClassName)} style={{ transform: "scaleX(0)" }} />
    </div>
  );
}

export default ScrollProgress;
