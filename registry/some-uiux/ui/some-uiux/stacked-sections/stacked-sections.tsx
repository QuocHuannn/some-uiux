"use client";
/** @registry name="stacked-sections" type="ui" title="Stacked Sections" description="Sections that pin and stack like cards as you scroll: each one slides up over the last, which shrinks back and dims a little, leaving a strip of each earlier card visible. Pure sticky positioning plus one scroll-linked transform per card; keyboard focus never lands under a covering card; reduced motion keeps the stack without the scaling." */

// Adapted from codse/animata (MIT, © Animata) animata/scroll/stacked-sections.tsx @a0cfef5.

/**
 * StackedSections wraps each child in a sticky pane. Pane i pins at `top + i × offset`, so the panes pile up with a
 * strip of each earlier one showing, and the deck's bottom padding gives the last pane room to pin. While the next
 * pane rises over pane i, pane i scales towards its depth (deeper panes end smaller) and a background-coloured veil
 * fades in over it; once covered it holds there. The scale is written from a rAF-throttled, passive scroll listener
 * on the nearest scroller, attached only while the deck is near the view. Distances are divided by the deck's
 * on-screen scale, so it works inside a zoomed preview. Changed from upstream: the dim veil, the top inset for a
 * sticky header, focus handling, and no stylesheet import.
 */
import { Children, isValidElement, useEffect, useRef, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useInView, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface StackedSectionsProps {
  /** One pane per child. */
  children: ReactNode;
  /** Px each pinned pane sits below the previous one: the strip of it that stays visible. Default 28. */
  offset?: number;
  /** Px from the top of the scroller where the first pane pins (the height of a sticky header). Default 0. */
  top?: number;
  /** How much smaller each level of depth ends up (0.04 = 4%). Default 0.04; 0 for no scaling. */
  scaleStep?: number;
  /** Fade covered panes towards the background. Default true. */
  dim?: boolean;
  /** Px of space between panes in the flow. Default 16. */
  gap?: number;
  className?: string;
  /** On each pane's wrapper (the part that scales). */
  paneClassName?: string;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Nearest ancestor that scrolls vertically, or null for the window. */
function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let up = el.parentElement; up && up !== document.body && up !== document.documentElement; up = up.parentElement) {
    const o = getComputedStyle(up).overflowY;
    if (o === "auto" || o === "scroll") return up;
  }
  return null;
}

/**
 * A scroll-led stack of cards for a feature tour or a story in steps. Give each pane a height (a card that fills most
 * of the view works best) and its own background, since later panes cover earlier ones.
 */
export function StackedSections({ children, offset = 28, top = 0, scaleStep = 0.04, dim = true, gap = 16, className, paneClassName }: StackedSectionsProps) {
  const deck = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const panes = useRef<(HTMLDivElement | null)[]>([]);
  const veils = useRef<(HTMLDivElement | null)[]>([]);
  const near = useInView(deck, "200px");
  const reduced = useReducedMotion();
  const items = Children.toArray(children);
  const n = items.length;

  useEffect(() => {
    const el = deck.current;
    if (reduced) {
      // Reduced motion (or a switch to it) leaves the panes at rest.
      for (const pane of panes.current) if (pane) pane.style.transform = "";
      for (const veil of veils.current) if (veil) veil.style.opacity = "0";
      return;
    }
    if (!el || !near || n < 2) return;
    const scroller = scrollParent(el);
    let raf = 0;
    const update = () => {
      raf = 0;
      const ratio = el.offsetWidth > 0 ? el.getBoundingClientRect().width / el.offsetWidth : 1;
      const origin = scroller ? scroller.getBoundingClientRect().top : 0;
      const topOf = (node: HTMLElement) => (node.getBoundingClientRect().top - origin) / ratio;
      for (let i = 0; i < n; i++) {
        const card = cards.current[i];
        const pane = panes.current[i];
        const next = cards.current[i + 1];
        if (!card || !pane) continue;
        let p = 0;
        if (next) {
          // How far the next pane has come towards its pin point, over the distance it travels across this one.
          const pinned = top + (i + 1) * offset;
          const travel = Math.max(1, card.offsetHeight - offset);
          p = clamp01(1 - (topOf(next) - pinned) / travel);
        }
        const end = 1 - scaleStep * (n - 1 - i);
        pane.style.transform = p > 0.001 && scaleStep ? `scale(${(1 + (end - 1) * p).toFixed(4)})` : "";
        const veil = veils.current[i];
        if (veil) veil.style.opacity = dim ? (p * 0.45).toFixed(3) : "0";
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    const target: HTMLElement | Window = scroller ?? window;
    target.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      target.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [near, reduced, n, offset, top, scaleStep, dim]);

  /**
   * Keyboard focus inside a pane that a later pane covers: scroll to where that pane is the top of the stack and the
   * next pane, still in the flow, starts just below the focused element.
   */
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const el = deck.current;
    const target = e.target;
    if (!el || !(target instanceof HTMLElement) || !target.matches(":focus-visible")) return;
    const i = cards.current.findIndex((c) => c?.contains(target));
    const pane = panes.current[i];
    if (i < 0 || i === n - 1 || !pane) return;
    const r = target.getBoundingClientRect();
    let covered = false;
    for (let j = i + 1; j < n; j++) covered ||= (cards.current[j]?.getBoundingClientRect().top ?? Infinity) < r.bottom + 4;
    if (!covered) return;
    const scroller = scrollParent(el);
    const viewTop = scroller ? scroller.getBoundingClientRect().top : 0;
    const scrollTop = scroller ? scroller.scrollTop : window.scrollY;
    // Layout px of the focused element's bottom inside its pane, undoing the pane's current scale.
    const paneBox = pane.getBoundingClientRect();
    const scale = pane.offsetHeight ? paneBox.height / pane.offsetHeight : 1;
    const inPane = (r.bottom - paneBox.top) / (scale || 1);
    // Where the next pane sits in the flow, measured from the deck's top: the heights and gaps before it.
    let flowTop = 0;
    for (let k = 0; k <= i; k++) flowTop += (cards.current[k]?.offsetHeight ?? 0) + gap;
    const deckTop = el.getBoundingClientRect().top - viewTop + scrollTop;
    const want = top + i * offset + inPane + 16;
    const to = Math.max(0, deckTop + flowTop - want);
    if (scroller) scroller.scrollTop = to;
    else window.scrollTo({ top: to });
  };

  if (n === 0) return null;

  return (
    <div
      ref={deck}
      data-su-stacked=""
      onFocus={onFocus}
      className={cn("flex w-full flex-col", className)}
      style={{ gap, paddingBottom: (n - 1) * offset }}
    >
      {items.map((child, i) => (
        <div
          key={isValidElement(child) && child.key != null ? child.key : i}
          ref={(node) => {
            cards.current[i] = node;
          }}
          className="sticky w-full"
          style={{ top: top + i * offset, zIndex: i + 1 } as CSSProperties}
        >
          <div
            ref={(node) => {
              panes.current[i] = node;
            }}
            className={cn("relative origin-top will-change-transform", paneClassName)}
          >
            {child}
            <div
              ref={(node) => {
                veils.current[i] = node;
              }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit] bg-background opacity-0"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export default StackedSections;
