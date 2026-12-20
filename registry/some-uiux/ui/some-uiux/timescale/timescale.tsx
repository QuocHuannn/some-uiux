"use client";
/* Adapted from ncdai/chanhdai.com (MIT, © 2026 Chánh Đại) src/registry/components/timescale/timescale.tsx @a9d52ba. */

/**
 * Timescale: milestones on a ruler. Every period (a year, a quarter, a release) is a tick on a dashed rail with its
 * label and an optional second label (an age, a version); the periods that hold a story widen into a column of
 * content under the rail. Horizontal, it scrolls sideways under a fixed heading column and fades at the edges;
 * vertical, it stacks down a rail on the left.
 *
 * Horizontal scrolling works every way the platform offers (trackpad, wheel with Shift, touch, the scroll bar), plus a
 * mouse drag that pans the rail (a click on a link inside still works; the click that ends a drag does not) and the
 * keyboard: the rail is one Tab stop, ArrowLeft / ArrowRight step one period, PageUp / PageDown a screenful, Home /
 * End go to the ends. On first sight it can sweep from the start to the latest period; any input stops the sweep, and
 * with reduced motion it simply starts at the end.
 *
 * Changes from the source: one data-driven component instead of eleven parts, keyboard paging and mouse drag (the
 * source's hidden scroll bar left a mouse without a horizontal wheel stuck), a current period, edge fades that follow
 * the scroll position, the intro sweep waits until the rail is on screen, and periods without content are hidden from
 * screen readers so the list reads as the milestones only.
 */

import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface TimescaleMark {
  /** Stable id. */
  id: string;
  /** The period's main label, e.g. "2019". */
  label: ReactNode;
  /** A second, quieter label under it, e.g. an age or a version. */
  sub?: ReactNode;
  /** The story of the period. Marks with content widen into a column. */
  content?: ReactNode;
}

export interface TimescaleProps {
  marks: TimescaleMark[];
  orientation?: "horizontal" | "vertical";
  /** Names of the two label rows, shown in the heading column, e.g. { label: "Year", sub: "Age" }. */
  heading?: { label: ReactNode; sub?: ReactNode };
  /** Id of the period that is now: its tick and labels stand out. */
  current?: string;
  /** Horizontal only: where the rail rests at first. "end" (default) shows the latest period, "start" the first, or a mark id. */
  start?: "start" | "end" | (string & {});
  /** Horizontal only: sweep from the first period to `start` when the rail first comes into view. Default true. */
  intro?: boolean;
  /** Accessible name of the scale, e.g. "Studio history". */
  label: string;
  className?: string;
  style?: CSSProperties;
}

const STEP = 80;
const INTRO_HOLD = 240;
const DRAG_SLOP = 4;

export function Timescale({ marks, orientation = "horizontal", heading, current, start = "end", intro = true, label, className, style }: TimescaleProps) {
  const horizontal = orientation === "horizontal";
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; left: number; moved: boolean } | null>(null);
  const swallow = useRef(false);
  const stopIntro = useRef<() => void>(() => {});
  const hasSub = Boolean(heading?.sub) || marks.some((m) => m.sub !== undefined);

  // Edge fades follow the scroll position: none at the start, none at the end.
  useEffect(() => {
    const el = viewport.current;
    if (!el || !horizontal) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const max = el.scrollWidth - el.clientWidth;
      const at = Math.abs(el.scrollLeft);
      if (at > 2) el.dataset.suFadeStart = "";
      else delete el.dataset.suFadeStart;
      if (at < max - 2) el.dataset.suFadeEnd = "";
      else delete el.dataset.suFadeEnd;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    const ro = new ResizeObserver(onScroll);
    ro.observe(el);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [horizontal, marks.length]);

  // Rest position, and the one-time sweep to it once the rail is on screen.
  useEffect(() => {
    const el = viewport.current;
    if (!el || !horizontal) return;
    // Right-to-left scroll positions run from 0 at the start to -max at the end.
    const sign = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    const targetLeft = () => {
      if (start === "start") return 0;
      const max = el.scrollWidth - el.clientWidth;
      if (start === "end") return max * sign;
      const item = el.querySelector<HTMLElement>(`[data-su-mark="${CSS.escape(start)}"]`);
      if (!item) return max * sign;
      const fromStart = sign === 1 ? item.offsetLeft : (item.offsetParent as HTMLElement).offsetWidth - item.offsetLeft - item.offsetWidth;
      return sign * Math.min(max, Math.max(0, fromStart - el.clientWidth / 3));
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!intro || reduced) {
      el.scrollLeft = targetLeft();
      return;
    }
    el.scrollLeft = 0;
    let timer = 0;
    let io: IntersectionObserver | null = null;
    const cancel = () => {
      clearTimeout(timer);
      io?.disconnect();
      io = null;
      for (const type of ["pointerdown", "wheel", "touchstart", "keydown"] as const) el.removeEventListener(type, cancel);
    };
    stopIntro.current = cancel;
    for (const type of ["pointerdown", "wheel", "touchstart", "keydown"] as const) el.addEventListener(type, cancel, { passive: true });
    io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io?.disconnect();
      io = null;
      timer = window.setTimeout(() => {
        cancel();
        el.scrollTo({ left: targetLeft(), behavior: "smooth" });
      }, INTRO_HOLD);
    });
    io.observe(el);
    return cancel;
    // The sweep runs once per mount; later prop changes do not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [horizontal]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const el = viewport.current;
    if (!el || event.target !== el || event.altKey || event.ctrlKey || event.metaKey) return;
    const smooth = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    const rtl = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    const page = Math.max(STEP, el.clientWidth * 0.8);
    let by: number | null = null;
    if (event.key === "ArrowRight") by = STEP * rtl;
    else if (event.key === "ArrowLeft") by = -STEP * rtl;
    else if (event.key === "PageDown") by = page * rtl;
    else if (event.key === "PageUp") by = -page * rtl;
    if (by !== null) {
      event.preventDefault();
      el.scrollBy({ left: by, behavior: smooth });
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const max = el.scrollWidth - el.clientWidth;
      el.scrollTo({ left: (event.key === "End") === (rtl === 1) ? max * rtl : 0, behavior: smooth });
    }
  };

  // A mouse drag pans the rail. Touch and pens keep the native scroll.
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const el = viewport.current;
    if (!el || event.pointerType !== "mouse" || event.button !== 0 || el.scrollWidth <= el.clientWidth) return;
    drag.current = { id: event.pointerId, x: event.clientX, left: el.scrollLeft, moved: false };
    swallow.current = false;
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = viewport.current;
    if (!d || !el || d.id !== event.pointerId) return;
    // A mouse that moves with no button held is hover, not a drag (the button was let go outside the window).
    if ((event.buttons & 1) === 0) return endDrag(event);
    const dx = event.clientX - d.x;
    if (!d.moved && Math.abs(dx) < DRAG_SLOP) return;
    if (!d.moved) {
      d.moved = true;
      el.setPointerCapture(event.pointerId);
      el.dataset.suPanning = "";
    }
    el.scrollLeft = d.left - dx;
  };
  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const el = viewport.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    if (!el) return;
    delete el.dataset.suPanning;
    if (el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId);
    if (d.moved) {
      swallow.current = true;
      // A click only follows a pointerup on the same element; if none comes, forget it.
      setTimeout(() => (swallow.current = false), 0);
    }
  };

  const row = "text-[12px] leading-5 font-medium tabular-nums";
  const headRow = "text-[11px] leading-5 font-medium tracking-[0.14em] uppercase text-muted-foreground";

  if (!horizontal) {
    return (
      <div role="group" aria-label={label} className={cn("relative w-full [--su-ts-rail:3.5rem]", className)} style={style}>
        {heading && (
          <div aria-hidden className="grid grid-cols-[var(--su-ts-rail)_minmax(0,1fr)] gap-x-4 pb-3">
            <p className={cn(headRow, "pe-4 text-end")}>{heading.sub}</p>
            <p className={headRow}>{heading.label}</p>
          </div>
        )}
        <ol className="relative flex flex-col pt-4">
          <span aria-hidden className="pointer-events-none absolute inset-y-0 start-(--su-ts-rail) w-px border-s border-dashed border-border" />
          {marks.map((m) => {
            const now = m.id === current;
            return (
              <li key={m.id} data-su-mark={m.id} aria-hidden={m.content || now ? undefined : true} aria-current={now ? "date" : undefined} className="relative grid grid-cols-[var(--su-ts-rail)_minmax(0,1fr)] gap-x-4 not-last:pb-4">
                <span aria-hidden className={cn("absolute top-2.5 start-(--su-ts-rail) h-px -translate-x-1/2 rtl:translate-x-1/2", now ? "w-4 bg-primary" : "w-3 bg-border")} />
                <p className={cn(row, "col-start-1 row-start-1 pe-4 text-end", now ? "text-foreground" : "text-muted-foreground")}>{m.sub}</p>
                <p className={cn(row, "col-start-2 row-start-1", now || m.content ? "text-foreground" : "text-muted-foreground", m.content && "font-semibold")}>{m.label}</p>
                {m.content && <div className="col-start-2 row-start-2 min-w-0 py-3 text-start">{m.content}</div>}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative flex w-full rounded-md [--su-ts-head:5rem] @container/ts",
        // The rail's mask would hide a ring drawn on the rail itself, so its focus ring is drawn here.
        "has-[>[data-su-ts-viewport]:focus-visible]:ring-2 has-[>[data-su-ts-viewport]:focus-visible]:ring-ring has-[>[data-su-ts-viewport]:focus-visible]:ring-offset-2 has-[>[data-su-ts-viewport]:focus-visible]:ring-offset-background",
        hasSub ? "[--su-ts-rail:3.5rem]" : "[--su-ts-rail:2.25rem]",
        className,
      )}
      style={style}
    >
      {heading && (
        <div aria-hidden className="pointer-events-none absolute start-0 top-0 z-10 w-(--su-ts-head) bg-linear-to-r from-background from-70% to-transparent pe-4 text-end rtl:bg-linear-to-l">
          <p className={headRow}>{heading.label}</p>
          {hasSub && <p className={headRow}>{heading.sub}</p>}
        </div>
      )}
      <div
        ref={viewport}
        data-su-ts-viewport=""
        role="region"
        aria-label={label}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={(e) => e.target === e.currentTarget && endDrag(e)}
        onClickCapture={(e) => {
          if (!swallow.current) return;
          swallow.current = false;
          e.preventDefault();
          e.stopPropagation();
        }}
        className={cn(
          "flex min-w-0 flex-1 overflow-x-auto overscroll-x-contain rounded-md outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "data-su-panning:cursor-grabbing data-su-panning:select-none",
          "[--su-ts-fs:0px] [--su-ts-fe:0px] data-su-fade-start:[--su-ts-fs:3rem] data-su-fade-end:[--su-ts-fe:3rem]",
          // Content passing under the heading column is gone by its edge and fades in over the next 3rem.
          "[mask-image:linear-gradient(to_right,transparent_var(--su-ts-pad),black_calc(var(--su-ts-pad)+var(--su-ts-fs)),black_calc(100%-var(--su-ts-fe)),transparent)] rtl:[mask-image:linear-gradient(to_left,transparent_var(--su-ts-pad),black_calc(var(--su-ts-pad)+var(--su-ts-fs)),black_calc(100%-var(--su-ts-fe)),transparent)]",
          heading ? "ps-(--su-ts-head) [--su-ts-pad:var(--su-ts-head)]" : "[--su-ts-pad:0px]",
        )}
      >
        <ol className="relative flex w-max items-start pe-4">
          <span aria-hidden className="pointer-events-none absolute inset-x-0 top-(--su-ts-rail) h-px border-t border-dashed border-border" />
          {marks.map((m) => {
            const now = m.id === current;
            return (
              <li
                key={m.id}
                data-su-mark={m.id}
                aria-hidden={m.content || now ? undefined : true}
                aria-current={now ? "date" : undefined}
                // A column leaves room for the heading and the start fade, so the latest one at rest is never faded.
                className={cn("relative shrink-0 pe-4", !m.content ? "w-20" : heading ? "w-[min(20rem,calc(100cqw-9.5rem))]" : "w-[min(20rem,calc(100cqw-4.5rem))]")}
              >
                <span aria-hidden className={cn("absolute start-0 top-(--su-ts-rail) w-px -translate-y-1/2", now ? "h-4 bg-primary" : "h-3 bg-border")} />
                <p className={cn(row, now ? "text-foreground" : "text-muted-foreground")}>{m.label}</p>
                {hasSub && <p className={cn(row, now ? "text-foreground" : "text-muted-foreground")}>{m.sub ?? "\u00a0"}</p>}
                {m.content && <div className="mt-4 py-4 text-start whitespace-normal">{m.content}</div>}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
