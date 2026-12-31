"use client";
/** @registry name="sticky-ease" type="ui" title="Sticky Ease" description="position: sticky that slows into its stop and eases out of it." */

/**
 * StickyEase is ordinary position: sticky plus a small offset. Sticky goes from scroll speed to a dead stop in one
 * pixel; the offset is the difference between that and a stop with its corners rounded off. It is zero except in a
 * short stretch of scroll around the point where the element stops, and around the one where it is let go, and it
 * depends on the scroll position alone: wheel, keys, anchors and find-in-page all land where they should.
 *
 * Where scroll-driven animations exist the browser plays the offset from the scroll itself; no script follows the
 * scroll. Elsewhere a passive scroll listener writes the same curve from numbers measured beforehand.
 */
import { useEffect, useRef, type CSSProperties, type ElementType, type HTMLAttributes, type RefObject } from "react";
/* Adapted from jesperlandberg/alpacka (MIT, Copyright (c) 2026 Jesper Landberg) packages/sticky/src/index.ts at 26801e9. */

import { cn } from "@/lib/some-uiux/utils";
import { easeFrames, easeSticky, type StickyCurve } from "./sticky-curve";

export interface StickyEaseOptions {
  /** Scroll that a stop takes to settle, as a share of the height of the scrolling view. Default 0.4. */
  distance?: number;
  /** Also on touch screens. There the scroll is ahead of everything else and the offset can tremble. Default false. */
  touch?: boolean;
  /** Plain sticky. */
  disabled?: boolean;
}

interface TimelineWindow {
  ViewTimeline?: new (options: { subject: Element; axis: "block"; inset: string }) => AnimationTimeline;
  ScrollTimeline?: new (options: { source: Element; axis: "block" }) => AnimationTimeline;
}

/** The box that scrolls the element, or null for the page. Anything but visible and clip makes one, as for sticky itself. */
function scrollerOf(from: Element): HTMLElement | null {
  const page = document.documentElement;
  for (let el: Element | null = from; el && el !== page; el = el.parentElement) {
    // The body's overflow belongs to the page, unless the page has one of its own.
    if (el === document.body && getComputedStyle(page).overflowY === "visible") continue;
    const { overflowY } = getComputedStyle(el);
    if (overflowY !== "visible" && overflowY !== "clip") return el as HTMLElement;
  }
  return null;
}

function attach(el: HTMLElement, parent: HTMLElement, distance: number, touch: boolean): () => void {
  const pointer = matchMedia("(hover: hover) and (pointer: fine)");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const { ViewTimeline, ScrollTimeline } = window as TimelineWindow;
  const scroller = scrollerOf(parent);
  /** The parent is the scrolling box itself: there the element stays until the end of the content. */
  const own = scroller === parent;
  const played = ViewTimeline && ScrollTimeline && CSS.supports("animation-timeline: view()");
  const timeline = !played ? null : own ? new ScrollTimeline({ source: parent, axis: "block" }) : new ViewTimeline({ subject: parent, axis: "block", inset: "0px" });
  const target: HTMLElement | Window = scroller ?? window;
  const scrolled = () => (scroller ? scroller.scrollTop : window.scrollY);

  let motion: Animation | null = null;
  let curve: StickyCurve | null = null;
  let built = "";
  /** Scroll position at which the element meets its line. */
  let meets = 0;

  const stop = () => {
    motion?.cancel();
    motion = null;
    curve = null;
    built = "";
    el.style.translate = "";
  };

  /** Where sticky starts and ends, read with the element put back in the flow for a moment. Never while scrolling. */
  const read = () => {
    const css = getComputedStyle(el);
    if (css.position !== "sticky") return null;
    const top = parseFloat(css.top);
    const bottom = parseFloat(css.bottom);
    if (!Number.isFinite(top) && !Number.isFinite(bottom)) return null;
    const shift = parseFloat(css.translate.split(" ")[1] ?? "") || 0;
    const { position } = el.style;
    el.style.position = "static";
    const box = el.getBoundingClientRect();
    const home = parent.getBoundingClientRect();
    el.style.position = position;
    // Layout pixels: undo a zoomed or scaled ancestor.
    const k = parent.offsetWidth ? home.width / parent.offsetWidth || 1 : 1;
    const pad = getComputedStyle(parent);
    const view = scroller ? scroller.clientHeight : document.documentElement.clientHeight;
    const port = scroller ? scroller.getBoundingClientRect().top + scroller.clientTop * k : 0;
    // Sticky keeps clear of the scroller's own padding too.
    const inner = scroller ? getComputedStyle(scroller) : null;
    const padTop = inner ? parseFloat(inner.paddingTop) || 0 : 0;
    const padBottom = inner ? parseFloat(inner.paddingBottom) || 0 : 0;
    const end = (scroller ? scroller.scrollHeight : document.documentElement.scrollHeight) - view;

    // Where the element's room starts on screen: its parent's top, or that of the content the parent scrolls.
    const roof = own ? port - scrolled() * k : home.top;
    const from = (box.top - roof) / k - shift;
    const to = (box.bottom - roof) / k - shift;
    const floor = home.height / k - (parseFloat(pad.borderBottomWidth) || 0) - (parseFloat(pad.paddingBottom) || 0);
    const ceiling = (parseFloat(pad.borderTopWidth) || 0) + (parseFloat(pad.paddingTop) || 0);
    // How far that top has gone past the top of the view when the element stops.
    const byTop = Number.isFinite(top);
    const low = view - padBottom - bottom;
    const travel = own ? (byTop ? end - (from - top - padTop) : Math.min(end, to - low)) : byTop ? floor - to - (parseFloat(css.marginBottom) || 0) : from - (parseFloat(css.marginTop) || 0) - ceiling;
    const engage = byTop ? from - top - padTop : to - travel - low;
    const start = scrolled() + (roof - port) / k + engage;
    return { travel, engage, start, span: distance * view, lead: start, tail: end - start - travel };
  };

  const write = () => {
    if (!curve) return;
    const y = curve.at(scrolled() - meets);
    el.style.translate = y ? `0 ${y.toFixed(2)}px` : "";
  };

  const refresh = () => {
    const on = !calm.matches && (touch || pointer.matches);
    const now = on ? read() : null;
    if (!now || now.travel <= 0) return stop();
    meets = now.start;
    const key = [now.travel, now.engage, now.span, Math.min(now.lead, now.span), Math.min(now.tail, now.span)].map((n) => n.toFixed(1)).join();
    // Nothing moved: leave what is running alone.
    if (key === built) return;
    stop();
    built = key;
    curve = easeSticky(now);
    if (curve.to - curve.from <= 0 || !curve.rounds) return;
    if (!timeline) return write();
    motion = el.animate(easeFrames(curve), {
      timeline,
      rangeStart: `${own ? "" : "exit-crossing "}${now.engage + curve.from}px`,
      rangeEnd: `${own ? "" : "exit-crossing "}${now.engage + curve.to}px`,
      fill: "none",
    } as KeyframeAnimationOptions);
  };

  // Without scroll-driven animations: write on scroll. What is above may have grown since the last measure, so the
  // first scroll after a pause measures again, before anything has been written. A parent that scrolls needs that
  // measure in any case: its own box says nothing when its content grows.
  let raf = 0;
  let last = 0;
  const onScroll = () => {
    const now = performance.now();
    const fresh = now - last > 250;
    last = now;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (fresh) refresh();
      if (!timeline) write();
    });
  };
  if (!timeline || own) target.addEventListener("scroll", onScroll, { passive: true });

  const sizes = new ResizeObserver(refresh);
  sizes.observe(el);
  sizes.observe(parent);
  if (scroller) sizes.observe(scroller);
  window.addEventListener("resize", refresh);
  pointer.addEventListener("change", refresh);
  calm.addEventListener("change", refresh);
  refresh();

  return () => {
    cancelAnimationFrame(raf);
    target.removeEventListener("scroll", onScroll);
    sizes.disconnect();
    window.removeEventListener("resize", refresh);
    pointer.removeEventListener("change", refresh);
    calm.removeEventListener("change", refresh);
    stop();
  };
}

/** Eases an element that is already `position: sticky` with a `top` or a `bottom`. It uses the element's `translate`. */
export function useStickyEase(ref: RefObject<HTMLElement | null>, { distance = 0.4, touch = false, disabled = false }: StickyEaseOptions = {}) {
  useEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent || disabled || distance <= 0 || typeof ResizeObserver === "undefined") return;
    return attach(el, parent, distance, touch);
  }, [ref, distance, touch, disabled]);
}

export interface StickyEaseProps extends HTMLAttributes<HTMLElement>, StickyEaseOptions {
  /** The element to render. Default "div". */
  as?: "div" | "aside" | "nav" | "header" | "section" | "h2" | "h3" | "h4" | "p";
  /** Where it stops, in px from the top of the view. Default 0, unless `bottom` is given. */
  top?: number;
  /** Stops at the bottom of the view instead, this far from it, in px. */
  bottom?: number;
}

/** A sticky element that comes to rest softly. It sticks inside its parent, so the parent must be taller than it is. */
export function StickyEase({ as = "div", top, bottom, distance, touch, disabled, className, style, children, ...rest }: StickyEaseProps) {
  const ref = useRef<HTMLElement>(null);
  useStickyEase(ref, { distance, touch, disabled });
  const at: CSSProperties = bottom === undefined ? { top: top ?? 0 } : { bottom };
  const Tag = as as ElementType;
  return (
    <Tag ref={ref} data-su-sticky-ease="" className={cn("sticky self-start", bottom !== undefined && "self-end", className)} style={{ ...at, ...style }} {...rest}>
      {children}
    </Tag>
  );
}

export default StickyEase;
