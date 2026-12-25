"use client";

/**
 * Glass Segmented: a segmented control made to sit on a photo, a map or a chart. The track is glass, and the chosen
 * segment sits under a liquid drop with a separate spring per side: the leading side is stiff and the trailing side
 * soft, so the drop stretches toward the new segment, thins as it stretches (keeping its volume) and settles.
 * Drag the chosen segment and the drop follows the hand with the same lag; let go and its speed decides where it lands.
 *
 * The drop is one SVG rect whose attributes are written on animation frames: no React render and no layout per frame.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { isSettled, prefersReducedMotion, releaseVelocity, rubberBand, stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion";
import { GlassSurface } from "@/components/ui/some-uiux/glass-surface/glass-surface";

export interface GlassSegmentedOption {
  value: string;
  label: string;
  /** A 16px icon before the label. */
  icon?: ReactNode;
  /** A small count after the label, in the primary colour. 0 or empty hides it. */
  badge?: number | string;
  disabled?: boolean;
}

export interface GlassSegmentedProps {
  options: GlassSegmentedOption[];
  /** Accessible name of the group. */
  label: string;
  value?: string;
  /** Starting choice for uncontrolled use; without it the earliest option that is not disabled. */
  defaultValue?: string;
  /** Called when a segment is chosen by press, keys or a drag. */
  onValueChange?: (value: string) => void;
  /** 36px or 44px tall. Default "md". */
  size?: "sm" | "md";
  /** Fill the container with equal segments. Default false. */
  fullWidth?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** The edge facing the travel: quick, barely any overshoot. */
const LEAD: SpringConfig = { stiffness: 560, damping: 42, rest: 0.05 };
/** The trailing edge: slower, so the drop stretches and then catches up. */
const TRAIL: SpringConfig = { stiffness: 210, damping: 27, rest: 0.05 };
/** Inset of the drop inside the track, px. */
const PAD = 3;
/** How far the release speed (px/ms) carries the drop, in ms. */
const CARRY = 150;

type Box = { x: number; w: number };

export function GlassSegmented({ options, label, value, defaultValue, onValueChange, size = "md", fullWidth = false, className, style }: GlassSegmentedProps) {
  const name = useId();
  const firstEnabled = options.find((o) => !o.disabled)?.value;
  const [own, setOwn] = useState(defaultValue);
  // Without a pick the first option is on once it is there, which can be after mount, and stays on when the options change.
  if (own === undefined && firstEnabled !== undefined) setOwn(firstEnabled);
  const current = value ?? own;
  const found = options.findIndex((o) => o.value === current);
  const index = Math.max(0, found);
  const root = useRef<HTMLDivElement>(null);
  const rect = useRef<SVGRectElement>(null);
  const segEls = useRef(new Map<string, HTMLButtonElement>());
  const boxes = useRef<Box[]>([]);
  const height = useRef(0);
  const sim = useRef({ l: { x: 0, v: 0 } as SpringState, r: { x: 0, v: 0 } as SpringState, tl: 0, tr: 0, cl: TRAIL, cr: LEAD, raf: 0, last: 0, placed: false });
  const drag = useRef<{ id: number; x0: number; l0: number; w: number; moved: boolean; samples: { x: number; t: number }[] } | null>(null);
  const swallow = useRef(false);

  const paint = () => {
    const s = sim.current;
    const el = rect.current;
    if (!el) return;
    const w = Math.max(0, s.r.x - s.l.x);
    const rest = Math.max(1, s.tr - s.tl);
    const full = Math.max(0, height.current - PAD * 2);
    // Keep the volume: the longer the drop, the thinner it gets (never below 70% of its height).
    const h = full * Math.min(1, Math.max(0.7, Math.sqrt(rest / Math.max(w, 1))));
    el.setAttribute("x", String(s.l.x));
    el.setAttribute("width", String(w));
    el.setAttribute("y", String((height.current - h) / 2));
    el.setAttribute("height", String(h));
    el.setAttribute("rx", String(h / 2));
  };
  const paintRef = useRef(paint);
  useLayoutEffect(() => {
    paintRef.current = paint;
  });

  const tick = (now: number) => {
    const s = sim.current;
    const dt = Math.min(64, now - s.last);
    s.last = now;
    s.l = stepSpring(s.l, s.tl, dt, s.cl);
    s.r = stepSpring(s.r, s.tr, dt, s.cr);
    if (isSettled(s.l, s.tl, s.cl) && isSettled(s.r, s.tr, s.cr)) {
      s.l = { x: s.tl, v: 0 };
      s.r = { x: s.tr, v: 0 };
      s.raf = 0;
    } else s.raf = requestAnimationFrame(tickRef.current);
    paintRef.current();
  };
  const tickRef = useRef(tick);
  useLayoutEffect(() => {
    tickRef.current = tick;
  });
  useEffect(() => () => cancelAnimationFrame(sim.current.raf), []);

  /** Send the drop to [l, l + w]: at once, or with the edge facing the travel leading. `v` is the hand's speed, px/s. */
  const moveTo = (l: number, w: number, instant: boolean, v?: number) => {
    const s = sim.current;
    s.tl = l;
    s.tr = l + w;
    if (instant || prefersReducedMotion()) {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.l = { x: l, v: 0 };
      s.r = { x: l + w, v: 0 };
      paintRef.current();
      return;
    }
    const dir = Math.sign(l + w / 2 - (s.l.x + s.r.x) / 2);
    if (dir !== 0) {
      s.cl = dir > 0 ? TRAIL : LEAD;
      s.cr = dir > 0 ? LEAD : TRAIL;
    }
    if (v !== undefined) {
      s.l = { x: s.l.x, v };
      s.r = { x: s.r.x, v };
    }
    if (!s.raf) {
      s.last = performance.now();
      s.raf = requestAnimationFrame(tickRef.current);
    }
  };

  // Measure the segments (once laid out and on every resize) and place the drop on the chosen one.
  const optionKey = options.map((o) => `${o.value}\u0000${o.label}\u0000${o.badge ?? ""}`).join("\u0001");
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = (instant: boolean) => {
      height.current = el.clientHeight;
      boxes.current = options.map((o) => {
        const b = segEls.current.get(o.value);
        return b ? { x: b.offsetLeft, w: b.offsetWidth } : { x: 0, w: 0 };
      });
      const b = boxes.current[index];
      // With no matching value the drop is hidden; it then appears in place on the first pick instead of sliding in.
      if (found < 0) {
        sim.current.placed = false;
        return;
      }
      if (b && !drag.current?.moved) moveTo(b.x, b.w, instant || !sim.current.placed);
      sim.current.placed = true;
    };
    measure(false);
    if (typeof ResizeObserver === "undefined") return;
    let sizeKey = `${el.clientWidth}x${el.clientHeight}`;
    const ro = new ResizeObserver(() => {
      const now = `${el.clientWidth}x${el.clientHeight}`;
      if (now === sizeKey) return;
      sizeKey = now;
      measure(true);
    });
    ro.observe(el);
    return () => ro.disconnect();
    // moveTo and options are read fresh each run; the key covers what changes the layout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, found, optionKey, size, fullWidth]);

  const choose = (i: number, focus: boolean) => {
    const o = options[i];
    if (!o || o.disabled) return;
    if (focus) segEls.current.get(o.value)?.focus();
    if (o.value === current) return;
    if (value === undefined) setOwn(o.value);
    onValueChange?.(o.value);
  };

  /** The next enabled option from `from` in direction `dir`, wrapping. */
  const stepFrom = (from: number, dir: 1 | -1) => {
    const n = options.length;
    for (let k = 1; k <= n; k++) {
      const i = (((from + dir * k) % n) + n) % n;
      if (!options[i]?.disabled) return i;
    }
    return from;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const fwd = e.key === "ArrowDown" || e.key === (rtl ? "ArrowLeft" : "ArrowRight");
    const backKey = e.key === "ArrowUp" || e.key === (rtl ? "ArrowRight" : "ArrowLeft");
    if (fwd || backKey) {
      e.preventDefault();
      // From no match, forward starts at the first option and back at the last.
      choose(found < 0 ? stepFrom(fwd ? -1 : options.length, fwd ? 1 : -1) : stepFrom(index, fwd ? 1 : -1), true);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      choose(e.key === "Home" ? stepFrom(-1, 1) : stepFrom(options.length, -1), true);
    }
  };

  /* ── Drag the chosen segment ── */
  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, i: number) => {
    swallow.current = false;
    if (i !== index || found < 0 || e.button !== 0) return;
    const b = boxes.current[i];
    if (!b) return;
    drag.current = { id: e.pointerId, x0: e.clientX, l0: sim.current.tl, w: b.w, moved: false, samples: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    if (!d.moved) {
      if (Math.abs(dx) < 5) return;
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 12) d.samples.shift();
    const first = boxes.current[0];
    const last = boxes.current.at(-1);
    if (!first || !last) return;
    const min = first.x;
    const max = last.x + last.w - d.w;
    const raw = d.l0 + dx;
    // Past either end the drop resists and stays within a few pixels of the track.
    const l = raw < min ? min + rubberBand(raw - min, 8) : raw > max ? max + rubberBand(raw - max, 8) : raw;
    moveTo(l, d.w, false);
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLButtonElement>, cancel: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    swallow.current = true;
    const v = cancel ? 0 : releaseVelocity(d.samples, e.timeStamp);
    const centre = sim.current.tl + d.w / 2 + v * CARRY;
    let to = index;
    boxes.current.forEach((b, i) => {
      if (options[i]?.disabled) return;
      const best = boxes.current[to];
      if (!best || Math.abs(b.x + b.w / 2 - centre) < Math.abs(best.x + best.w / 2 - centre)) to = i;
    });
    const b = boxes.current[to];
    if (b) moveTo(b.x, b.w, false, v * 1000);
    if (to !== index) choose(to, false);
  };

  return (
    <div
      ref={root}
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      data-slot="glass-segmented"
      style={style}
      className={cn(
        "relative isolate grid touch-pan-y grid-flow-col rounded-full p-[3px] select-none",
        // Full width: equal segments. Otherwise each segment takes its label's width.
        fullWidth ? "w-full auto-cols-fr" : "inline-grid max-w-full auto-cols-auto",
        size === "sm" ? "h-9" : "h-11",
        className,
      )}
    >
      <GlassSurface aria-hidden="true" material="thick" elevation="sm" className="pointer-events-none absolute inset-0 -z-10 rounded-full" />
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible" style={{ opacity: found < 0 ? 0 : 1 }}>
        <rect
          ref={rect}
          className={cn(
            "fill-[color-mix(in_oklab,var(--background)_80%,transparent)] stroke-[color-mix(in_oklab,white_75%,transparent)] [stroke-width:1]",
            "dark:fill-[color-mix(in_oklab,var(--foreground)_17%,transparent)] dark:stroke-[color-mix(in_oklab,white_20%,transparent)]",
            "[filter:drop-shadow(0_1px_2px_color-mix(in_oklab,black_14%,transparent))_drop-shadow(0_4px_10px_color-mix(in_oklab,black_10%,transparent))]",
            "forced-colors:fill-[Highlight]",
          )}
        />
      </svg>
      {options.map((o, i) => {
        const on = i === index && found >= 0;
        const stop = on || (found < 0 && o.value === firstEnabled);
        const badge = o.badge !== undefined && o.badge !== 0 && o.badge !== "" ? o.badge : null;
        return (
          <button
            key={o.value}
            ref={(n) => {
              if (n) segEls.current.set(o.value, n);
              else segEls.current.delete(o.value);
            }}
            type="button"
            role="radio"
            name={name}
            aria-checked={on}
            aria-disabled={o.disabled || undefined}
            tabIndex={stop ? 0 : -1}
            data-su-state={on ? "on" : "off"}
            onClick={() => {
              if (swallow.current) {
                swallow.current = false;
                return;
              }
              choose(i, false);
            }}
            onPointerDown={(e) => onPointerDown(e, i)}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => onPointerUp(e, false)}
            onPointerCancel={(e) => onPointerUp(e, true)}
            className={cn(
              "relative inline-flex min-w-0 items-center justify-center rounded-full font-medium whitespace-nowrap outline-none",
              size === "sm" ? "gap-1 text-[13px]" : "gap-1.5 text-[14px]",
              fullWidth ? "px-2" : size === "sm" ? "px-2.5" : "px-4",
              "transition-colors duration-(--su-dur-base) ease-(--su-ease-out) [&_svg]:size-4 [&_svg]:flex-none",
              "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ring",
              on ? "cursor-grab text-foreground active:cursor-grabbing" : "cursor-pointer text-foreground/75 [@media(hover:hover)]:hover:text-foreground",
              o.disabled && "cursor-not-allowed opacity-45 [@media(hover:hover)]:hover:text-foreground/75",
            )}
          >
            {o.icon && <span aria-hidden="true" className="inline-flex">{o.icon}</span>}
            <span className="min-w-0 truncate">{o.label}</span>
            {badge !== null && (
              <span className="inline-flex h-4 min-w-4 flex-none items-center justify-center rounded-full bg-primary px-1 text-[10.5px] leading-none font-semibold text-primary-foreground tabular-nums">
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default GlassSegmented;
