"use client";
/** @registry name="scroll-text-reveal" type="ui" title="Scroll Text Reveal" description="A paragraph whose words brighten one after another as it scrolls through the view, from a muted colour to full. Scroll-driven CSS (animation-timeline: view()) where supported, a passive scroll listener elsewhere; every in-between colour keeps AA contrast with the default colours; full text with reduced motion." */

// Adapted from magicuidesign/magicui (MIT, © Magic UI) apps/www/registry/magicui/text-reveal.tsx @56da040, with
// educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/scroll-reveal-paragraph/index.tsx
// @e56c572 as reference.

/**
 * ScrollTextReveal renders the text as plain inline words (it wraps, copies and reads like any paragraph). One number,
 * --su-str-p (0 to 1), says how far the reveal has got; each word owns a slice of it and mixes its colour from `from`
 * to `to` across that slice with color-mix(), so there is no per-word animation. Where scroll-driven animations exist
 * the progress is a registered custom property animated on the paragraph's own view() timeline, with no JavaScript
 * at all. Elsewhere a passive scroll listener (rAF-throttled, only while the paragraph is near the view) writes it.
 * Without either, and with reduced motion, it stays 1: the whole text in full colour.
 */
import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useInView, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface ScrollTextRevealProps {
  /** The text. Whitespace splits it into words; line breaks are not kept. */
  children: string;
  /** Element to render. Default "p". */
  as?: "p" | "h2" | "h3" | "blockquote" | "div";
  /**
   * The part of the paragraph's pass through the view over which the words brighten, as [start, end] percentages
   * of view() "cover": 0 is its top entering at the bottom, 100 its bottom leaving at the top. Default [12, 52], so
   * the last word lights up as the paragraph reaches the upper third.
   */
  range?: [number, number];
  /** Colour of words not reached yet. Default the muted-foreground token (AA on the background). */
  from?: string;
  /** Colour of revealed words. Default currentColor. */
  to?: string;
  className?: string;
}

const STYLE = `
@property --su-str-p { syntax: "<number>"; inherits: true; initial-value: 1; }
@keyframes su-str-progress { from { --su-str-p: 0; } to { --su-str-p: 1; } }
[data-su-str] { --su-str-p: 1; }
[data-su-str] > [data-w] {
  color: color-mix(in oklab, var(--su-str-to) calc(clamp(0, (var(--su-str-p) - var(--a)) / var(--d), 1) * 100%), var(--su-str-from));
}
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    [data-su-str] { animation: su-str-progress linear both; animation-timeline: view(); }
  }
}
`;

/** Nearest ancestor that scrolls vertically, or null for the window. */
function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let up = el.parentElement; up && up !== document.body && up !== document.documentElement; up = up.parentElement) {
    const o = getComputedStyle(up).overflowY;
    if (o === "auto" || o === "scroll") return up;
  }
  return null;
}

/**
 * A paragraph that lights up word by word as it scrolls through. Use it for a statement or a short manifesto between
 * sections, at a large size. The text is ordinary text: selectable, wrapping, and read in full by screen readers.
 */
export function ScrollTextReveal({ children, as: Tag = "p", range = [12, 52], from = "var(--muted-foreground)", to = "currentColor", className }: ScrollTextRevealProps) {
  const root = useRef<HTMLElement | null>(null);
  const near = useInView(root, "200px");
  const reduced = useReducedMotion();
  const [start, end] = range;

  // Fallback where scroll-driven animations are missing: write the progress from scroll position.
  useEffect(() => {
    const el = root.current;
    // Browsers with scroll-driven animations need nothing here: CSS does all the work.
    if (!el || reduced || !near || CSS.supports("animation-timeline: view()")) return;
    const box = scrollParent(el);
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const top = box ? box.getBoundingClientRect().top : 0;
      const h = box ? box.clientHeight : window.innerHeight;
      const cover = (top + h - r.top) / (h + r.height);
      const p = Math.min(1, Math.max(0, (cover * 100 - start) / Math.max(1, end - start)));
      el.style.setProperty("--su-str-p", p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    const target: HTMLElement | Window = box ?? window;
    target.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      target.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [near, reduced, start, end]);

  const words = children.split(/\s+/).filter(Boolean);
  const n = words.length;
  // Each word brightens over its own slice, a little longer than 1/n, so neighbours overlap and the wave reads smoothly.
  const d = Math.min(1, 2.5 / Math.max(1, n));

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        root.current = node;
      }}
      data-su-str=""
      className={cn("text-pretty", className)}
      style={{ "--su-str-from": from, "--su-str-to": to, animationRange: `cover ${start}% cover ${end}%` } as CSSProperties}
    >
      <style href="su-scroll-text-reveal" precedence="default">
        {STYLE}
      </style>
      {words.map((w, i) => (
        <Fragment key={i}>
          {i ? " " : null}
          <span data-w="" style={{ "--a": ((i / n) * (1 - d)).toFixed(4), "--d": d.toFixed(4) } as CSSProperties}>
            {w}
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}

export default ScrollTextReveal;
