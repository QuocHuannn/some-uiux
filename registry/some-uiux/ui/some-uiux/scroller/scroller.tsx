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
  /**
   * Thin scrollbars drawn over the content instead of the platform's: they show while scrolling or hovering and fade
   * `hideDelay` ms after, or stay while the content overflows with "always". Drag a thumb, or press the track to page.
   * Scrolling itself stays native. Default false.
   */
  overlayScrollbars?: boolean | "always";
  /** How long overlay scrollbars linger after scrolling stops, in ms. Default 900. */
  hideDelay?: number;
  /** A vertical mouse wheel scrolls a horizontal scroller sideways while there is room, then the page. Default false. */
  wheelToHorizontal?: boolean;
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
  // Each edge can also hold a fully clear strip (--su-scroller-g*) before its fade: the gutter behind an arrow button.
  maskImage:
    "linear-gradient(to bottom, transparent var(--su-scroller-gt, 0px), #000 calc(var(--su-scroller-gt, 0px) + var(--su-scroller-t)), #000 calc(100% - var(--su-scroller-gb, 0px) - var(--su-scroller-b)), transparent calc(100% - var(--su-scroller-gb, 0px))), linear-gradient(to right, transparent var(--su-scroller-gl, 0px), #000 calc(var(--su-scroller-gl, 0px) + var(--su-scroller-l)), #000 calc(100% - var(--su-scroller-gr, 0px) - var(--su-scroller-r)), transparent calc(100% - var(--su-scroller-gr, 0px)))",
  maskComposite: "intersect",
};

const NONE: ScrollerEdges = { top: false, bottom: false, left: false, right: false };
const VARS = ["--su-scroller-t", "--su-scroller-b", "--su-scroller-l", "--su-scroller-r", "--su-scroller-gt", "--su-scroller-gb", "--su-scroller-gl", "--su-scroller-gr"] as const;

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

/** The arrow button reaches 34px in from its edge (6px inset + 28px): the clear gutter under it. */
const BUTTON_GUTTER = 34;
/** Shortest overlay thumb, in px, so a very long scroll still has something to grab. */
const MIN_THUMB = 28;
type Axis = "x" | "y";

/** A scroll area that fades its edges where there is more to see. */
export function Scroller({
  children,
  orientation = "vertical",
  fade = 32,
  buttons = false,
  hideScrollbar = false,
  overlayScrollbars = false,
  hideDelay = 900,
  wheelToHorizontal = false,
  label,
  onEdgesChange,
  className,
  viewportClassName,
  style,
  ref,
}: ScrollerProps) {
  const view = useRef<HTMLDivElement | null>(null);
  const frameEl = useRef<HTMLDivElement | null>(null);
  const tracks = useRef<Record<Axis, HTMLDivElement | null>>({ x: null, y: null });
  const thumbs = useRef<Record<Axis, HTMLDivElement | null>>({ x: null, y: null });
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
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
    const rtl = getComputedStyle(el).direction === "rtl";
    const next = measureEdges(el, orientation, rtl);
    el.style.setProperty("--su-scroller-t", next.top ? `${fade}px` : "0px");
    el.style.setProperty("--su-scroller-b", next.bottom ? `${fade}px` : "0px");
    el.style.setProperty("--su-scroller-l", next.left ? `${fade}px` : "0px");
    el.style.setProperty("--su-scroller-r", next.right ? `${fade}px` : "0px");
    // An edge with an arrow button keeps a clear gutter under it before the fade starts, so the button never sits on
    // a readable value.
    el.style.setProperty("--su-scroller-gt", buttons && next.top ? `${BUTTON_GUTTER}px` : "0px");
    el.style.setProperty("--su-scroller-gb", buttons && next.bottom ? `${BUTTON_GUTTER}px` : "0px");
    el.style.setProperty("--su-scroller-gl", buttons && next.left ? `${BUTTON_GUTTER}px` : "0px");
    el.style.setProperty("--su-scroller-gr", buttons && next.right ? `${BUTTON_GUTTER}px` : "0px");
    // Overlay thumbs: size from the share of the content in view, place from the scroll position. Written to the DOM,
    // so scrolling never re-renders. In a right-to-left box the horizontal position is measured from the left edge.
    for (const axis of ["y", "x"] as const) {
      const track = tracks.current[axis];
      const thumb = thumbs.current[axis];
      if (!track || !thumb) continue;
      const max = axis === "y" ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
      const over = max > 1;
      track.toggleAttribute("data-hidden", !over);
      if (!over) continue;
      const length = axis === "y" ? track.clientHeight : track.clientWidth;
      const size = Math.max(MIN_THUMB, (length * (axis === "y" ? el.clientHeight : el.clientWidth)) / (axis === "y" ? el.scrollHeight : el.scrollWidth));
      const at = axis === "y" ? el.scrollTop : rtl ? max + el.scrollLeft : el.scrollLeft;
      const offset = (length - size) * Math.min(1, Math.max(0, at / max));
      thumb.style[axis === "y" ? "height" : "width"] = `${size}px`;
      thumb.style.transform = axis === "y" ? `translateY(${offset}px)` : `translateX(${offset}px)`;
    }
    // Nothing left to see on the edge a held button is gliding toward: stop there.
    if (hold.current && !next[hold.current.edge]) stopHold();
    if (same(next, edgesRef.current)) return;
    edgesRef.current = next;
    setEdges(next);
    onEdges.current?.(next);
  }, [orientation, fade, buttons, stopHold]);

  const schedule = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(update);
  }, [update]);

  // Overlay scrollbars show while scrolling and linger `hideDelay` ms after the last scroll.
  const wake = useCallback(() => {
    const frame = frameEl.current;
    if (!frame || !overlayScrollbars) return;
    frame.setAttribute("data-su-scrolling", "");
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => frame.removeAttribute("data-su-scrolling"), hideDelay);
  }, [overlayScrollbars, hideDelay]);
  useEffect(() => () => clearTimeout(hideTimer.current), []);

  useEffect(() => {
    const el = view.current;
    if (!el) return;
    update();
    const onScroll = () => {
      schedule();
      wake();
    };
    el.addEventListener("scroll", onScroll, { passive: true });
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
      el.removeEventListener("scroll", onScroll);
      ro?.disconnect();
      mo?.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [update, schedule, wake]);

  // A vertical wheel over a horizontal strip moves it sideways, but only while there is room, so the page still
  // scrolls at either end.
  useEffect(() => {
    const el = view.current;
    if (!el || orientation !== "horizontal" || !wheelToHorizontal) return;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const max = el.scrollWidth - el.clientWidth;
      const rtl = getComputedStyle(el).direction === "rtl";
      // Distance travelled from the start edge, in both directions of writing.
      const at = Math.abs(el.scrollLeft);
      const forward = e.deltaY > 0;
      if (max <= 0 || (!forward && at <= 0.5) || (forward && at >= max - 0.5)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY * (rtl ? -1 : 1);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [orientation, wheelToHorizontal]);

  useEffect(() => () => void stopHold(), [stopHold]);

  /* ── Overlay thumbs: drag maps pointer travel to scroll distance; pressing the track pages toward the pointer ── */
  const thumbDrag = useRef<{ axis: Axis; start: number; scroll: number; ratio: number } | null>(null);
  const onThumbDown = (axis: Axis) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = view.current;
    const track = tracks.current[axis];
    if (!el || !track || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const length = axis === "y" ? track.clientHeight : track.clientWidth;
    const size = axis === "y" ? e.currentTarget.offsetHeight : e.currentTarget.offsetWidth;
    const max = axis === "y" ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
    thumbDrag.current = { axis, start: axis === "y" ? e.clientY : e.clientX, scroll: axis === "y" ? el.scrollTop : el.scrollLeft, ratio: max / Math.max(1, length - size) };
    frameEl.current?.setAttribute("data-su-dragging", axis);
    // Snap points would fight the hand while dragging.
    el.style.scrollSnapType = "none";
  };
  const onThumbMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = thumbDrag.current;
    const el = view.current;
    if (!d || !el) return;
    const delta = ((d.axis === "y" ? e.clientY : e.clientX) - d.start) * d.ratio;
    if (d.axis === "y") el.scrollTop = d.scroll + delta;
    else el.scrollLeft = d.scroll + delta;
  };
  const onThumbUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!thumbDrag.current) return;
    thumbDrag.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    frameEl.current?.removeAttribute("data-su-dragging");
    if (view.current) view.current.style.scrollSnapType = "";
    wake();
  };
  const onTrackDown = (axis: Axis) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = view.current;
    const thumb = thumbs.current[axis];
    if (!el || !thumb || e.button !== 0 || e.target !== e.currentTarget) return;
    const rect = thumb.getBoundingClientRect();
    const before = axis === "y" ? e.clientY < rect.top : e.clientX < rect.left;
    const amount = (axis === "y" ? el.clientHeight : el.clientWidth) * 0.9 * (before ? -1 : 1);
    el.scrollBy({ [axis === "y" ? "top" : "left"]: amount, behavior: still() ? "auto" : "smooth" });
  };
  const bar = (axis: Axis) => (
    <div
      key={axis}
      ref={(node) => {
        tracks.current[axis] = node;
      }}
      aria-hidden="true"
      data-hidden=""
      data-axis={axis}
      onPointerDown={onTrackDown(axis)}
      className={cn(
        // Hidden tracks let touches and clicks through to the content under the edge; a visible one is grabbable with a
        // fine pointer only (a finger scrolls the content natively).
        "group/track pointer-events-none absolute z-[1] flex touch-none opacity-0 transition-opacity duration-(--su-dur) ease-(--su-ease-out) data-hidden:hidden motion-reduce:transition-none",
        "group-hover/scroller:opacity-100 group-data-su-scrolling/scroller:opacity-100 group-data-su-dragging/scroller:opacity-100",
        "[@media(pointer:fine)]:group-hover/scroller:pointer-events-auto [@media(pointer:fine)]:group-data-su-scrolling/scroller:pointer-events-auto [@media(pointer:fine)]:group-data-su-dragging/scroller:pointer-events-auto",
        overlayScrollbars === "always" && "opacity-100 [@media(pointer:fine)]:pointer-events-auto",
        axis === "y" ? "inset-y-1 end-0.5 w-2.5 justify-center" : "inset-x-1 bottom-0.5 h-2.5 flex-col justify-center",
        axis === "y" && orientation === "both" && "bottom-3.5",
        axis === "x" && orientation === "both" && "end-3.5",
      )}
    >
      <div
        ref={(node) => {
          thumbs.current[axis] = node;
        }}
        onPointerDown={onThumbDown(axis)}
        onPointerMove={onThumbMove}
        onPointerUp={onThumbUp}
        onPointerCancel={onThumbUp}
        className={cn(
          "absolute rounded-full bg-foreground/30 transition-[scale,background-color] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-foreground/45 motion-reduce:transition-none",
          axis === "y" ? "inset-x-0 top-0 scale-x-[0.6] [@media(hover:hover)_and_(pointer:fine)]:group-hover/track:scale-x-100" : "inset-y-0 left-0 scale-y-[0.6] [@media(hover:hover)_and_(pointer:fine)]:group-hover/track:scale-y-100",
          axis === "y" ? "group-data-[su-dragging=y]/scroller:scale-x-100" : "group-data-[su-dragging=x]/scroller:scale-y-100",
        )}
      />
    </div>
  );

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
      ref={frameEl}
      style={style}
      className={cn(
        // A radius by default, so the focus ring drawn around the frame is not a hard box; yours wins.
        "group/scroller relative flex min-h-0 min-w-0 flex-col rounded-lg",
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
          "transition-[--su-scroller-t,--su-scroller-b,--su-scroller-l,--su-scroller-r,--su-scroller-gt,--su-scroller-gb,--su-scroller-gl,--su-scroller-gr] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none",
          hideScrollbar || overlayScrollbars ? "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden" : "su-scroll-auto",
          viewportClassName,
        )}
      >
        {children}
      </div>
      {overlayScrollbars && orientation !== "horizontal" && bar("y")}
      {overlayScrollbars && orientation !== "vertical" && bar("x")}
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
