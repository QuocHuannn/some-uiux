"use client";
/** @registry part-of="chart" */
/**
 * Shared parts for the plain-SVG charts beside Chart (streamgraph, brush chart, waffle, slope, ridgeline, treemap): the
 * measured width, a first-view trigger, a spring that drives a morph, the tooltip that glides beside what it reads, a
 * legend toggle, the empty state and the hidden data table. Same look as Chart's own tooltip, legend and table.
 */

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { atPaper, cn, onPaper } from "@/lib/some-uiux/utils";
import { createSpring, prefersReducedMotion, type SpringConfig, type SpringHandle } from "@/lib/some-uiux/motion";

/** Chart's tooltip surface: a frosted popover card with tabular figures. */
export const CHART_TIP =
  "pointer-events-none absolute left-0 top-0 z-20 min-w-36 max-w-64 rounded-xl border border-border/80 bg-popover/95 px-3 py-2 text-[12.5px] text-popover-foreground shadow-[0_8px_24px_rgb(0_0_0/0.12),inset_0_1px_0_color-mix(in_srgb,white_6%,transparent)] backdrop-blur-md tabular-nums [overflow-wrap:anywhere]";
/** The focus ring of a focusable plot, inset so it never clips. */
export const PLOT_FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70";
/** The surface charts draw gaps and dot rings in. */
export const CHART_SURFACE = "var(--card, var(--background))";

/**
 * A data morph: critically damped (no overshoot, so a value never swings past its target), about 450ms to settle.
 * Retarget it mid-flight by starting a new one from what is drawn now.
 */
export const MORPH_SPRING: SpringConfig = { stiffness: 210, damping: 29, rest: 0.001 };
/** A first-view reveal: slower than a morph, still without overshoot. */
export const REVEAL_SPRING: SpringConfig = { stiffness: 140, damping: 24, rest: 0.001 };
/** The tooltip following the reading. */
const TIP_SPRING: SpringConfig = { stiffness: 520, damping: 44, rest: 0.05 };

/** A callback ref that also keeps the element in `current`, so it can be passed as `ref` and read like a ref object. */
export type MeasuredRef<T> = ((node: T | null) => void) & { current: T | null };

/** The element's content width, kept current with a ResizeObserver, and measured again when the element mounts later (after an empty state). 0 while unmounted. */
export function useWidth<T extends HTMLElement>(): [MeasuredRef<T>, number] {
  const [el, setEl] = useState<T | null>(null);
  const [width, setWidth] = useState(0);
  const ref = useMemo(() => {
    const r = ((node: T | null) => {
      r.current = node;
      setEl(node);
    }) as MeasuredRef<T>;
    r.current = null;
    return r;
  }, []);
  useLayoutEffect(() => {
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    const offPaper = onPaper(
      () => flushSync(read),
      () => el.querySelectorAll("canvas"),
    );
    return () => {
      ro.disconnect();
      offPaper();
    };
  }, [el]);
  return [ref, el ? width : 0];
}

/** True once the element has been a third on screen (and stays true); on the next frame where there is no observer. Intros driven by it land at once with reduced motion. */
export function useSeen(ref: RefObject<Element | null>, amount = 0.3): boolean {
  const [seen, setSeen] = useState(false);
  const watched = useRef<{ el: Element; stop: () => void } | null>(null);
  // Looked at after every render: an element that is only there with data can come after mount.
  useEffect(() => {
    const el = ref.current;
    if (watched.current?.el === el) return;
    watched.current?.stop();
    watched.current = null;
    if (!el || seen) return;
    if (typeof IntersectionObserver === "undefined") {
      const f = requestAnimationFrame(() => setSeen(true));
      watched.current = { el, stop: () => cancelAnimationFrame(f) };
      return;
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setSeen(true);
        io.disconnect();
      }
    }, { threshold: amount });
    io.observe(el);
    watched.current = { el, stop: () => io.disconnect() };
  });
  useEffect(
    () => () => {
      watched.current?.stop();
      watched.current = null;
    },
    [ref, amount],
  );
  return seen;
}

/**
 * Drives `onUpdate` with progress 0 to 1 on a spring (frame-rate independent). Reduced motion lands on 1 at once, and so does a
 * change that comes from printing.
 * Returns a stop function; stopping leaves the last frame drawn, so a new morph can start from it.
 */
export function playSpring(onUpdate: (t: number) => void, config: SpringConfig = MORPH_SPRING): () => void {
  if (prefersReducedMotion() || atPaper()) {
    onUpdate(1);
    return () => {};
  }
  const s = createSpring(0, { config, onUpdate, reduced: () => false });
  s.set(1);
  return () => s.stop();
}

/** The last non-null value: a tooltip keeps its content while it fades out instead of collapsing mid-fade. */
export function useHeld<T extends string | number>(value: T | null): T | null {
  const [held, setHeld] = useState<T | null>(value);
  if (value !== null && value !== held) setHeld(value);
  return value ?? held;
}

export interface ChartTooltipProps {
  /** The point the tooltip reads, in px from the top left of its positioned parent. null hides it (it fades and keeps its last content). */
  anchor: { x: number; y: number } | null;
  /** The box it must stay inside: its parent's size. */
  bounds: { width: number; height: number };
  /** "side": right of the anchor, flipping left near the edge, centred on it vertically. "above": over the anchor, flipping under near the top. */
  placement?: "side" | "above";
  /** Space between the anchor and the tooltip. Default 14. */
  gap?: number;
  /** Land at once instead of gliding (keyboard reads, first show). */
  instant?: boolean;
  children: ReactNode;
  className?: string;
}

/**
 * Chart's tooltip, placed beside a reading and gliding on a spring as the reading moves; it never leaves its box. It
 * appears where it is needed (no glide from a stale spot) and fades in and out in 120ms. Decorative: pair it with a live region.
 */
export function ChartTooltip({ anchor, bounds, placement = "side", gap = 14, instant = false, children, className }: ChartTooltipProps) {
  const el = useRef<HTMLDivElement>(null);
  const springs = useRef<{ x: SpringHandle; y: SpringHandle } | null>(null);
  const shown = useRef(false);
  useEffect(() => () => {
    springs.current?.x.stop();
    springs.current?.y.stop();
  }, []);
  useLayoutEffect(() => {
    const node = el.current;
    if (!node) return;
    if (!springs.current) {
      const write = () => {
        const s = springs.current;
        if (s && el.current) el.current.style.translate = `${s.x.value.toFixed(1)}px ${s.y.value.toFixed(1)}px`;
      };
      springs.current = { x: createSpring(0, { config: TIP_SPRING, onUpdate: write }), y: createSpring(0, { config: TIP_SPRING, onUpdate: write }) };
    }
    if (!anchor) {
      shown.current = false;
      return;
    }
    const tw = node.offsetWidth;
    const th = node.offsetHeight;
    const maxX = Math.max(0, bounds.width - tw);
    const maxY = Math.max(0, bounds.height - th);
    let left: number;
    let top: number;
    if (placement === "above") {
      left = anchor.x - tw / 2;
      top = anchor.y - th - gap;
      if (top < 0) top = anchor.y + gap;
    } else {
      left = anchor.x + gap;
      if (left + tw > bounds.width) left = anchor.x - gap - tw;
      top = anchor.y - th / 2;
    }
    left = Math.min(maxX, Math.max(0, left));
    top = Math.min(maxY, Math.max(0, top));
    const s = springs.current;
    if (!shown.current || instant) {
      s.x.jump(left);
      s.y.jump(top);
    } else {
      // New content can make the tooltip wider or taller: start the glide from inside the box, so it never pokes out (and never scrolls a phone sideways) on the way.
      if (s.x.value > maxX) s.x.jump(maxX);
      if (s.y.value > maxY) s.y.jump(maxY);
      s.x.set(left);
      s.y.set(top);
    }
    shown.current = true;
  });
  return (
    <div
      ref={el}
      aria-hidden="true"
      data-shown={anchor ? "" : undefined}
      className={cn(
        CHART_TIP,
        "opacity-0 scale-[.97] transition-[opacity,scale] duration-(--su-dur-fast) ease-(--su-ease-out) data-[shown]:scale-100 data-[shown]:opacity-100 motion-reduce:transition-none",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** One line of a tooltip: a swatch, a muted name that truncates, and a value pushed right. */
export function TipRow({ color, name, value, dim, active }: { color?: string; name: ReactNode; value: ReactNode; dim?: boolean; active?: boolean }) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2 transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)", dim && "opacity-50")}>
      {color && <span className="size-2 flex-none rounded-[3px]" style={{ background: color }} />}
      <span className={cn("min-w-0 flex-1 truncate", active ? "text-foreground" : "text-muted-foreground")}>{name}</span>
      <span className="flex-none pl-3 font-medium tabular-nums">{value}</span>
    </div>
  );
}

/** A legend entry that toggles a series: Chart's legend button (line-through when off, the swatch fades). */
export function LegendToggle({ color, label, on, active, dim, disabled, onToggle, onPreview }: { color: string; label: string; on: boolean; active?: boolean; dim?: boolean; disabled?: boolean; onToggle: () => void; onPreview?: (on: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onToggle}
      onPointerEnter={(e) => e.pointerType === "mouse" && onPreview?.(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && onPreview?.(false)}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && onPreview?.(true)}
      onBlur={() => onPreview?.(false)}
      className={cn(
        "inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-[7px] px-1.5 py-0.5 transition-[color,background-color,opacity,scale] duration-(--su-dur-fast) ease-(--su-ease-out) enabled:cursor-pointer enabled:active:scale-[.94]",
        on && !dim ? "text-foreground" : "text-muted-foreground",
        !on && "line-through",
        active && "bg-muted",
        "enabled:[@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70",
      )}
    >
      <span className={cn("size-2 flex-none rounded-[3px] transition-[opacity,scale] duration-(--su-dur-fast) ease-(--su-ease-out)", !on ? "scale-75 opacity-35" : dim && "opacity-40")} style={{ background: color }} />
      <span className="min-w-0 max-w-full truncate">{label}</span>
    </button>
  );
}

/** Chart's empty state: a dashed box with a quiet line of text, named for screen readers. */
export function ChartEmpty({ label, height, children }: { label: string; height?: number; children: ReactNode }) {
  return (
    <div role="img" aria-label={`${label}: no data`} className="grid w-full place-items-center rounded-xl border border-dashed border-border px-4 text-center text-[13px] text-muted-foreground" style={{ height: height ?? 160 }}>
      {children}
    </div>
  );
}

/** The data as a table, for screen readers only. The wrapper collapses (sr-only on a table itself still widens the page). */
export function ChartDataTable({ caption, head, rows }: { caption: string; head: string[]; rows: { key: string; cells: ReactNode[] }[] }) {
  return (
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              {r.cells.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row">
                    {c}
                  </th>
                ) : (
                  <td key={i}>{c}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
