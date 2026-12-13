"use client";
/** @registry name="scroller" type="ui" title="Scroller" description="A scroll area whose edges fade out where there is more to see, in every browser: vertical, horizontal or both. Optional arrow buttons that page on click and glide while held, a hidden scrollbar, and a focusable region for keyboard scrolling." */

/**
 * Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/scroller.tsx @9e4685e.
 *
 * Scroller: the frame (`className`) holds a scroll viewport and, optionally, arrow buttons. Which edges have more content is
 * measured from the scroll position (on scroll, and when the viewport or its children resize), so the fade works without
 * scroll-driven animations; each edge's fade is a registered custom property, so it eases in and out (--su-dur-fast)
 * instead of popping. While the content overflows, the viewport is a named region in the Tab order (the arrow keys,
 * Page Up/Down, Home and End scroll it); otherwise it is plain. Buttons only show on an edge with more to see: a click pages
 * by 80% of the view (smooth), a press held for 300ms glides until released. They are not Tab stops, since the region
 * scrolls from the keyboard already. Reduced motion: the fades and the paging jump instead of easing.
 */

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";

export type ScrollerOrientation = "vertical" | "horizontal" | "both";
export type ScrollerEdge = "top" | "bottom" | "left" | "right";
export type ScrollerEdges = Record<ScrollerEdge, boolean>;

export interface ScrollerProps {
  children: ReactNode;
  /** Which way it scrolls. Default "vertical". */
  orientation?: ScrollerOrientation;
  /** Length of the edge fade in px; 0 turns it off. Default 32. */
  fade?: number;
  /** Arrow buttons on the edges that have more to see. Default false. */
  buttons?: boolean;
  /** Hide the scrollbar (the fade and the buttons still say there is more). Default false. */
  hideScrollbar?: boolean;
  /** Names the scroll region, e.g. "Release notes". Required for keyboard users when the content overflows. */
  label?: string;
  /** Called when an edge gains or loses hidden content, e.g. to load more at the bottom. */
  onEdgesChange?: (edges: ScrollerEdges) => void;
  /** Classes for the frame: size it here (`h-64`, `max-h-80`), add a border or a radius. */
  className?: string;
  /** Classes for the scrolling viewport, e.g. padding or a flex row of chips. */
  viewportClassName?: string;
  style?: CSSProperties;
  /** The scrolling viewport element. */
  ref?: Ref<HTMLDivElement>;
}

/* Each edge fades over its own length; the two gradients intersect, so a corner fades on both axes. */
const MASK: CSSProperties = {
  maskImage:
    "linear-gradient(to bottom, transparent, #000 var(--su-scroller-t), #000 calc(100% - var(--su-scroller-b)), transparent), linear-gradient(to right, transparent, #000 var(--su-scroller-l), #000 calc(100% - var(--su-scroller-r)), transparent)",
  maskComposite: "intersect",
};

const NONE: ScrollerEdges = { top: false, bottom: false, left: false, right: false };
const VARS = ["--su-scroller-t", "--su-scroller-b", "--su-scroller-l", "--su-scroller-r"] as const;

/* Registered so the fade lengths can transition. Done here, not with @property in the installed CSS, which the shadcn
 * CSS merge would append again on every install. A second registration throws and is ignored. */
if (typeof CSS !== "undefined" && CSS.registerProperty) {
  for (const name of VARS) {
    try {
      CSS.registerProperty({ name, syntax: "<length>", inherits: false, initialValue: "0px" });
    } catch {
      // Already registered.
    }
  }
}

/** Which edges have content beyond them. A pixel of slack absorbs fractional scroll positions. */
export function measureEdges(
  el: { scrollTop: number; scrollLeft: number; scrollHeight: number; scrollWidth: number; clientHeight: number; clientWidth: number },
  orientation: ScrollerOrientation,
  rtl = false,
): ScrollerEdges {
  const y = orientation !== "horizontal";
  const x = orientation !== "vertical";
  // In a right-to-left box scrollLeft runs from 0 down to negative values.
  const left = rtl ? el.scrollWidth - el.clientWidth + el.scrollLeft : el.scrollLeft;
  return {
    top: y && el.scrollTop > 1,
    bottom: y && el.scrollTop + el.clientHeight < el.scrollHeight - 1,
    left: x && left > 1,
    right: x && left + el.clientWidth < el.scrollWidth - 1,
  };
}

const same = (a: ScrollerEdges, b: ScrollerEdges) => a.top === b.top && a.bottom === b.bottom && a.left === b.left && a.right === b.right;

const Chevron = ({ edge }: { edge: ScrollerEdge }) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={cn("size-3.5", edge === "top" && "rotate-180", edge === "left" && "rotate-90", edge === "right" && "-rotate-90")}
  >
    <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
  </svg>
);

const BUTTON_AT: Record<ScrollerEdge, string> = {
  top: "top-1.5 left-1/2 -translate-x-1/2",
  bottom: "bottom-1.5 left-1/2 -translate-x-1/2",
  left: "left-1.5 top-1/2 -translate-y-1/2",
  right: "right-1.5 top-1/2 -translate-y-1/2",
};
const LABEL: Record<ScrollerEdge, string> = { top: "Scroll up", bottom: "Scroll down", left: "Scroll left", right: "Scroll right" };

/** A scroll area that fades its edges where there is more to see. */
export function Scroller({
  children,
  orientation = "vertical",
  fade = 32,
  buttons = false,
  hideScrollbar = false,
  label,
  onEdgesChange,
  className,
  viewportClassName,
  style,
  ref,
}: ScrollerProps) {
  const view = useRef<HTMLDivElement | null>(null);
  const [edges, setEdges] = useState<ScrollerEdges>(NONE);
  const edgesRef = useRef<ScrollerEdges>(NONE);
  const frame = useRef(0);
  const onEdges = useRef(onEdgesChange);
  useEffect(() => {
    onEdges.current = onEdgesChange;
  });

  /* ── Buttons: a click pages, a held press glides ── */
  // The held button can unmount mid-glide (its edge runs out), so the hold is ended by the edge, by a document-level
  // pointerup, or when the view stops moving, never only by the button's own events.
  const hold = useRef<{ edge: ScrollerEdge; timer: ReturnType<typeof setTimeout>; raf: number; gliding: boolean; off: () => void } | null>(null);
  const glided = useRef(false);
  const stopHold = useCallback(() => {
    const h = hold.current;
    if (!h) return false;
    clearTimeout(h.timer);
    cancelAnimationFrame(h.raf);
    h.off();
    hold.current = null;
    return h.gliding;
  }, []);

  const update = useCallback(() => {
    frame.current = 0;
    const el = view.current;
    if (!el) return;
    const next = measureEdges(el, orientation, getComputedStyle(el).direction === "rtl");
    el.style.setProperty("--su-scroller-t", next.top ? `${fade}px` : "0px");
    el.style.setProperty("--su-scroller-b", next.bottom ? `${fade}px` : "0px");
    el.style.setProperty("--su-scroller-l", next.left ? `${fade}px` : "0px");
    el.style.setProperty("--su-scroller-r", next.right ? `${fade}px` : "0px");
    // Nothing left to see on the edge a held button is gliding toward: stop there.
    if (hold.current && !next[hold.current.edge]) stopHold();
    if (same(next, edgesRef.current)) return;
    edgesRef.current = next;
    setEdges(next);
    onEdges.current?.(next);
  }, [orientation, fade, stopHold]);

  const schedule = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(update);
  }, [update]);

  useEffect(() => {
    const el = view.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", schedule, { passive: true });
    // Content that grows (a list that loads more, an image that decodes) changes the edges without a scroll.
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    const watch = () => {
      ro?.disconnect();
      ro?.observe(el);
      for (const child of Array.from(el.children)) ro?.observe(child);
    };
    watch();
    const mo = typeof MutationObserver === "undefined" ? null : new MutationObserver(() => {
      watch();
      schedule();
    });
    mo?.observe(el, { childList: true });
    return () => {
      el.removeEventListener("scroll", schedule);
      ro?.disconnect();
      mo?.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [update, schedule]);

  useEffect(() => () => void stopHold(), [stopHold]);

  const still = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const page = (edge: ScrollerEdge) => {
    const el = view.current;
    if (!el) return;
    const vertical = edge === "top" || edge === "bottom";
    const amount = (vertical ? el.clientHeight : el.clientWidth) * 0.8 * (edge === "top" || edge === "left" ? -1 : 1);
    el.scrollBy({ top: vertical ? amount : 0, left: vertical ? 0 : amount, behavior: still() ? "auto" : "smooth" });
  };

  const press = (edge: ScrollerEdge) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    stopHold();
    const el = view.current;
    if (!el) return;
    // Keep the pointer's events on the button, and hear the release anywhere in case the button goes away.
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const sign = edge === "top" || edge === "left" ? -1 : 1;
    const vertical = edge === "top" || edge === "bottom";
    const end = () => void stopHold();
    document.addEventListener("pointerup", end);
    document.addEventListener("pointercancel", end);
    const h = {
      edge,
      timer: 0 as unknown as ReturnType<typeof setTimeout>,
      raf: 0,
      gliding: false,
      off: () => {
        document.removeEventListener("pointerup", end);
        document.removeEventListener("pointercancel", end);
      },
    };
    hold.current = h;
    glided.current = false;
    h.timer = setTimeout(() => {
      h.gliding = true;
      glided.current = true;
      let last = performance.now();
      const step = (t: number) => {
        // 600px a second, whatever the frame rate.
        // rAF time can trail the timer's performance.now(): never step backwards.
        const d = (Math.max(0, t - last) / 1000) * 600 * sign;
        last = t;
        const before = vertical ? el.scrollTop : el.scrollLeft;
        if (vertical) el.scrollTop += d;
        else el.scrollLeft += d;
        // A whole pixel asked for and none moved: the view is at its end.
        if (Math.abs(d) >= 1 && (vertical ? el.scrollTop : el.scrollLeft) === before) {
          stopHold();
          return;
        }
        h.raf = requestAnimationFrame(step);
      };
      h.raf = requestAnimationFrame(step);
    }, 300);
  };
  const release = (edge: ScrollerEdge, click: boolean) => () => {
    stopHold();
    // A press that glided (even one the edge already stopped) is not also a click.
    if (click && !glided.current) page(edge);
  };

  const shown: ScrollerEdge[] = !buttons ? [] : (["top", "bottom", "left", "right"] as const).filter((e) => edges[e]);
  const overflowing = edges.top || edges.bottom || edges.left || edges.right;

  return (
    <div
      style={style}
      className={cn(
        // A radius by default, so the focus ring drawn around the frame is not a hard box; yours wins.
        "relative flex min-h-0 min-w-0 flex-col rounded-lg",
        "has-[>[data-su-scroller]:focus-visible]:outline-solid has-[>[data-su-scroller]:focus-visible]:outline-2 has-[>[data-su-scroller]:focus-visible]:outline-offset-2 has-[>[data-su-scroller]:focus-visible]:outline-ring",
        className,
      )}
    >
      <div
        ref={(el) => {
          view.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        data-su-scroller=""
        style={MASK}
        data-orientation={orientation}
        role={overflowing ? "region" : undefined}
        aria-label={overflowing ? label : undefined}
        tabIndex={overflowing ? 0 : undefined}
        className={cn(
          "min-h-0 min-w-0 flex-1 rounded-[inherit] outline-none",
          orientation === "vertical" ? "overflow-x-hidden overflow-y-auto" : orientation === "horizontal" ? "overflow-x-auto overflow-y-hidden" : "overflow-auto",
          "overscroll-contain",
          "transition-[--su-scroller-t,--su-scroller-b,--su-scroller-l,--su-scroller-r] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
          hideScrollbar ? "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : "su-scroll-auto",
          viewportClassName,
        )}
      >
        {children}
      </div>
      {shown.map((edge) => (
        <button
          key={edge}
          type="button"
          tabIndex={-1}
          aria-label={LABEL[edge]}
          onPointerDown={press(edge)}
          onPointerUp={release(edge, true)}
          onPointerLeave={release(edge, false)}
          onPointerCancel={release(edge, false)}
          onClick={(e) => {
            // Pointer presses are handled on pointerup; a click from assistive tech (detail 0) pages.
            if (e.detail === 0) page(edge);
          }}
          onContextMenu={(e) => e.preventDefault()}
          className={cn(
            "absolute z-[1] grid size-7 cursor-pointer touch-none place-items-center rounded-full bg-popover text-muted-foreground select-none",
            "shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_4px_12px_-4px_rgb(0_0_0/0.25)]",
            "transition-[color,background-color,opacity] duration-(--su-dur-fast) ease-(--su-ease-out) starting:opacity-0 hover:bg-[color-mix(in_srgb,var(--muted)_70%,var(--popover))] hover:text-foreground motion-reduce:transition-none",
            BUTTON_AT[edge],
          )}
        >
          <Chevron edge={edge} />
        </button>
      ))}
    </div>
  );
}

export default Scroller;
