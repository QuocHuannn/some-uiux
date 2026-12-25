"use client";
/* Adapted from starc007/ui-components (MIT, © 2026 Saurabh Chauhan) components/motion/timeline.tsx @3dab42e. */

/**
 * EventTimeline: dated events as cards on a track, with one in focus at full size on the centre line and its
 * neighbours smaller and veiled to either side. Drag or flick the track and it coasts onto an event; swipe sideways on
 * a trackpad; click a side card; or Tab to the focused card and use the arrow keys, Home and End. Large year numerals
 * drift behind at half speed, tick groups mark the gaps, and thin cables fan from the centre line to the cards nearest
 * it. Past either end the track gives like rubber.
 *
 * Changes from the source: no motion library (one kit spring drives a single position, written to every layer in one
 * pass), drags that survive a fast first move and a release outside the window, the click that ends a drag swallowed,
 * a tap that settles a moving track, right-to-left time flow, a stage that fits its container and kit tokens.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { createSpring, type SpringHandle } from "@/lib/some-uiux/motion";
import { releaseVelocity } from "@/lib/some-uiux/motion-utils";

export interface TimelineEvent {
  /** Stable identity, used for `value` and keys. */
  id: string;
  /** ISO date or Date, read in UTC. Events should be in date order. */
  date: string | Date;
  /** Card heading under the date (one line). */
  title: string;
  /** A picture inside the card. Keep it non-interactive: the card is the button. */
  media?: ReactNode;
  /** A footer line: a figure, a tag, a count. */
  meta?: ReactNode;
}

export interface EventTimelineProps {
  events: TimelineEvent[];
  /** Focused event id (controlled). */
  value?: string;
  /** Focused event id to start with. Default: the first. */
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Card width at full size, px. Shrinks to fit narrow stages. */
  itemWidth?: number;
  /** Stage height, px. */
  height?: number;
  /** Large year numerals drifting behind the cards. */
  years?: boolean;
  /** Tick groups in the gaps between cards. */
  ruler?: boolean;
  /** Lines fanning from the centre line to the cards nearest it. */
  cables?: boolean;
  /** Date on each card. Default "Mar 4 ’26". */
  formatDate?: (date: Date) => string;
  /** Year numerals. Default "’26". */
  formatYear?: (date: Date) => string;
  "aria-label"?: string;
  className?: string;
}

const SIDE_SCALE = 0.72;
const SIDE_DIM = 0.4;
const YEAR_PARALLAX = 0.5;
const RUBBER = 0.3;
const FLICK = 0.3;
const MAX_FLICK = 4;
const GAP_TICKS = 5;
const CABLE_REACH = 0.8;
const CABLE_HOLD = 1;
const CABLE_FADE = 1.6;
const GLIDE = { stiffness: 170, damping: 26, rest: 0.001 };

const MONTH = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const yearOf = (d: Date) => `’${String(d.getUTCFullYear()).slice(-2)}`;
const dateOf = (d: Date) => `${MONTH.format(d)} ${d.getUTCDate()} ${yearOf(d)}`;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const scaleAt = (o: number) => 1 - (1 - SIDE_SCALE) * Math.min(Math.abs(o), 1);

type Geometry = { step: number; card: number; near: number; half: number; gap: number };

/** Card centre from the stage centre: the first step travels `near`, so the gap beside the big card equals the rest. */
function cardX(o: number, g: Geometry) {
  const a = Math.abs(o);
  return Math.sign(o) * (a <= 1 ? a * g.near : g.near + (a - 1) * g.step);
}

export function EventTimeline({
  events,
  value,
  defaultValue,
  onValueChange,
  itemWidth = 320,
  height = 520,
  years = true,
  ruler = true,
  cables = true,
  formatDate = dateOf,
  formatYear = yearOf,
  "aria-label": ariaLabel = "Timeline",
  className,
}: EventTimelineProps) {
  const hintId = useId();
  const count = events.length;
  const last = Math.max(0, count - 1);
  const [own, setOwn] = useState(defaultValue ?? events[0]?.id);
  const found = events.findIndex((e) => e.id === (value ?? own));
  const active = found === -1 ? 0 : found;

  const stageRef = useRef<HTMLElement>(null);
  const [width, setWidth] = useState(0);
  const [rtl, setRtl] = useState(false);
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    // The observer reports the first size at once, so nothing is set inside the effect itself.
    const ro = new ResizeObserver(([e]) => {
      setWidth(e!.contentRect.width);
      setRtl(getComputedStyle(el).direction === "rtl");
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stageW = width || 800;
  const card = Math.min(itemWidth, stageW * (stageW < 640 ? 0.58 : 0.36));
  const gap = clamp(card * 0.22, 36, 72);
  const g: Geometry = useMemo(() => ({ step: card * SIDE_SCALE + gap, card, near: (card * (1 + SIDE_SCALE)) / 2 + gap, half: stageW / 2, gap }), [card, gap, stageW]);
  const dir = rtl ? -1 : 1;

  const dates = useMemo(() => events.map((e) => (typeof e.date === "string" ? new Date(e.date) : e.date)), [events]);
  // One numeral per year, centred where that year begins.
  const yearMarks = useMemo(() => {
    const marks: { key: string; label: string; at: number }[] = [];
    let prev: number | null = null;
    dates.forEach((d, i) => {
      const y = d.getUTCFullYear();
      if (y === prev) return;
      prev = y;
      marks.push({ key: String(y), label: formatYear(d), at: i === 0 ? 0 : i - 0.5 });
    });
    return marks;
  }, [dates, formatYear]);

  // Every moving layer, written in one pass from the track position (in events; event i is centred at i).
  const cardEls = useRef<(HTMLLIElement | null)[]>([]);
  const veilEls = useRef<(HTMLDivElement | null)[]>([]);
  const cableEls = useRef<(SVGGElement | null)[]>([]);
  const tickEls = useRef<(HTMLDivElement | null)[]>([]);
  const yearEls = useRef<(HTMLDivElement | null)[]>([]);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const pos = useRef(active);
  const geo = useRef({ g, dir, height, yearMarks });
  useLayoutEffect(() => {
    geo.current = { g, dir, height, yearMarks };
  });

  const paint = useCallback((s: number) => {
    pos.current = s;
    const { g: G, dir: D, yearMarks: Y } = geo.current;
    cardEls.current.forEach((el, i) => {
      if (!el) return;
      const o = i - s;
      el.style.transform = `translateX(${(D * cardX(o, G)).toFixed(2)}px) scale(${scaleAt(o).toFixed(4)})`;
      el.style.zIndex = String(100 - Math.round(Math.abs(o) * 10));
      const veil = veilEls.current[i];
      if (veil) veil.style.opacity = (SIDE_DIM * Math.min(Math.abs(o), 1)).toFixed(3);
    });
    cableEls.current.forEach((el, i) => {
      if (!el) return;
      const o = i - s;
      const reach = (G.card / 2) * scaleAt(o) * CABLE_REACH;
      const cx = G.half + D * cardX(o, G);
      el.style.opacity = clamp((CABLE_FADE - Math.abs(o)) / (CABLE_FADE - CABLE_HOLD), 0, 1).toFixed(3);
      const lines = el.children;
      for (let k = 0; k < lines.length; k++) lines[k]!.setAttribute("x2", (k % 2 ? cx + reach : cx - reach).toFixed(2));
    });
    tickEls.current.forEach((el, i) => {
      if (!el) return;
      const o = i - s;
      const right = cardX(o, G) + (G.card * scaleAt(o)) / 2;
      const left = cardX(o + 1, G) - (G.card * scaleAt(o + 1)) / 2;
      el.style.transform = `translateX(calc(${(D * (right + left)) / 2}px - 50%)) translateY(-50%)`;
    });
    yearEls.current.forEach((el, i) => {
      const m = Y[i];
      if (el && m) el.style.transform = `translateX(calc(${D * (m.at - s) * G.step * YEAR_PARALLAX}px - 50%))`;
    });
  }, []);

  // One spring for the track; it writes styles, never React state.
  const spring = useRef<SpringHandle | null>(null);
  const gliding = useRef(false);
  useEffect(() => {
    const sp = createSpring(pos.current, {
      config: GLIDE,
      onUpdate: paint,
      onRest: () => {
        gliding.current = false;
      },
    });
    spring.current = sp;
    return () => sp.stop();
  }, [paint]);
  // Geometry or direction changed (resize, RTL): repaint where the track is, before the browser paints.
  useLayoutEffect(() => paint(pos.current), [g, dir, height, yearMarks, count, paint]);

  const latest = useRef({ events, active, onValueChange, value, last });
  useLayoutEffect(() => {
    latest.current = { events, active, onValueChange, value, last };
  });

  const commit = useCallback((i: number) => {
    const L = latest.current;
    const ev = L.events[i];
    if (!ev || i === L.active) return;
    L.active = i;
    if (L.value === undefined) setOwn(ev.id);
    L.onValueChange?.(ev.id);
  }, []);

  const glideTo = useCallback(
    (to: number, velocity?: number) => {
      commit(to);
      gliding.current = true;
      const sp = spring.current;
      if (!sp) return;
      // A drag or a sideways wheel moved the track without the spring: start from where the track is now.
      if (!sp.running && sp.value !== pos.current) sp.jump(pos.current);
      sp.set(to, velocity === undefined ? undefined : { velocity });
    },
    [commit],
  );

  // Follow a value set from outside, or a list that shrank.
  const dragging = useRef(false);
  useEffect(() => {
    if (dragging.current || gliding.current) return;
    if (clamp(Math.round(pos.current), 0, last) !== active) glideTo(active);
  }, [active, last, glideTo]);

  const select = (i: number, focus = false) => {
    const to = clamp(i, 0, last);
    glideTo(to);
    if (focus) buttons.current[to]?.focus({ preventScroll: true });
  };

  // The page's direction can change after mount (a language switch): read it again on input.
  const readRtl = () => {
    const now = !!stageRef.current && getComputedStyle(stageRef.current).direction === "rtl";
    if (now !== rtl) setRtl(now);
    return now;
  };

  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const r = readRtl();
    const fwd = r ? "ArrowLeft" : "ArrowRight";
    const back = r ? "ArrowRight" : "ArrowLeft";
    // From the event in focus on the track, which a drag may have moved away from the button that has focus.
    const i = latest.current.active;
    const next = e.key === fwd ? i + 1 : e.key === back ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  };

  // Drag: the window carries the gesture once it starts, so a fast first move or a release outside still ends it.
  // The spring stops here and the drag paints the track directly; glideTo starts the spring again from that spot.
  const stopDrag = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stopDrag.current?.(), []);
  const down = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    readRtl();
    const stage = e.currentTarget;
    const wasMoving = spring.current?.running ?? false;
    spring.current?.stop();
    gliding.current = false;
    const startX = e.clientX;
    const startPos = pos.current;
    const samples = [{ x: e.clientX, t: performance.now() }];
    let moved = false;
    dragging.current = true;
    const move = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      const dx = ev.clientX - startX;
      if (!moved) {
        if (Math.abs(dx) < 4) return;
        moved = true;
        stage.setPointerCapture?.(e.pointerId);
      }
      const { g: G, dir: D } = geo.current;
      const raw = startPos - (D * dx) / G.step;
      const L = latest.current.last;
      const s = raw < 0 ? raw * RUBBER : raw > L ? L + (raw - L) * RUBBER : raw;
      paint(s);
      commit(clamp(Math.round(s), 0, L));
      samples.push({ x: ev.clientX, t: performance.now() });
      if (samples.length > 8) samples.shift();
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    const up = (ev: globalThis.PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      stop();
      dragging.current = false;
      const L = latest.current.last;
      if (!moved) {
        // A tap that stopped a moving track settles it; a still tap leaves the click to the card under it.
        if (wasMoving) glideTo(clamp(Math.round(pos.current), 0, L));
        return;
      }
      if (stage.hasPointerCapture?.(e.pointerId)) stage.releasePointerCapture(e.pointerId);
      // The click that ends a drag must not select the card under the pointer.
      const swallow = (c: MouseEvent) => {
        if (c.detail > 0) c.stopPropagation();
      };
      window.addEventListener("click", swallow, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
      const { g: G, dir: D } = geo.current;
      const v = (-D * releaseVelocity(samples, performance.now())) / G.step; // events per ms
      const projected = pos.current + clamp(v * 1000 * FLICK, -MAX_FLICK, MAX_FLICK);
      glideTo(clamp(Math.round(projected), 0, L), v * 1000);
    };
    stopDrag.current = stop;
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // Sideways wheel and trackpad swipes move the track; the vertical wheel stays with the page.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let timer: number | undefined;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      spring.current?.stop();
      gliding.current = false;
      const { g: G, dir: D } = geo.current;
      const L = latest.current.last;
      const s = clamp(pos.current + (D * e.deltaX) / G.step, -0.3, L + 0.3);
      paint(s);
      commit(clamp(Math.round(s), 0, L));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => glideTo(clamp(Math.round(pos.current), 0, latest.current.last), 0), 140);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.clearTimeout(timer);
    };
  }, [paint, commit, glideTo]);

  // First paint (server and before measuring): cards at rest around the starting event.
  const [start] = useState(active);
  const restX = (i: number) => dir * cardX(i - start, g);
  const tickCount = ruler ? Math.max(0, count - 1) : 0;
  const spacing = (gap * 0.7) / (GAP_TICKS - 1);

  return (
    <section
      ref={stageRef}
      aria-label={ariaLabel}
      aria-describedby={hintId}
      data-slot="event-timeline"
      onPointerDown={down}
      className={cn(
        "relative w-full touch-pan-y select-none overflow-hidden overscroll-x-contain cursor-grab active:cursor-grabbing",
        "[mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]",
        className,
      )}
      style={{ height }}
    >
      <p id={hintId} className="sr-only">
        Use the arrow keys to move between events.
      </p>
      {years &&
        yearMarks.map((m, i) => (
          <div key={m.key} ref={(n) => void (yearEls.current[i] = n)} aria-hidden="true" className="absolute left-1/2" style={{ top: height * 0.2 * 0.33, transform: `translateX(calc(${dir * (m.at - start) * g.step * YEAR_PARALLAX}px - 50%))` }}>
            <span className="block font-medium leading-none tracking-tighter tabular-nums text-foreground/[0.07]" style={{ fontSize: height * 0.2 }}>
              {m.label}
            </span>
          </div>
        ))}
      {cables && (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full stroke-foreground/[0.16] [mask-image:linear-gradient(to_bottom,transparent,black_6%,black_94%,transparent)]" fill="none" strokeWidth={1}>
          {events.map((ev, i) => {
            const o = i - start;
            const reach = (card / 2) * scaleAt(o) * CABLE_REACH;
            const cx = g.half + dir * cardX(o, g);
            const op = clamp((CABLE_FADE - Math.abs(o)) / (CABLE_FADE - CABLE_HOLD), 0, 1);
            return (
              <g key={ev.id} ref={(n) => void (cableEls.current[i] = n)} style={{ opacity: op }}>
                <line x1={g.half} y1={0} x2={cx - reach} y2={height / 2} />
                <line x1={g.half} y1={0} x2={cx + reach} y2={height / 2} />
                <line x1={g.half} y1={height} x2={cx - reach} y2={height / 2} />
                <line x1={g.half} y1={height} x2={cx + reach} y2={height / 2} />
              </g>
            );
          })}
        </svg>
      )}
      {/* The centre line the cables hang from. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[linear-gradient(to_bottom,transparent,var(--foreground)_6%,var(--foreground)_94%,transparent)] opacity-70" />
      {Array.from({ length: tickCount }, (_, i) => (
        <div key={events[i]!.id} ref={(n) => void (tickEls.current[i] = n)} aria-hidden="true" className="absolute top-1/2 left-1/2 flex items-center" style={{ gap: spacing - 1 }}>
          {Array.from({ length: GAP_TICKS }, (_, k) => (
            <span key={k} className={cn("block w-px rounded-full", k === 2 ? "bg-foreground/45" : "bg-foreground/25")} style={{ height: card * (k === 2 ? 0.2 : 0.13) }} />
          ))}
        </div>
      ))}
      <ol className="absolute inset-0 m-0 list-none p-0">
        {events.map((ev, i) => {
          const on = i === active;
          return (
            <li
              key={ev.id}
              ref={(n) => void (cardEls.current[i] = n)}
              data-active={on || undefined}
              className="absolute top-1/2 left-1/2"
              style={{ width: card, marginLeft: -card / 2, transform: `translateX(${restX(i)}px) scale(${scaleAt(i - start)})`, zIndex: 100 - Math.round(Math.abs(i - start) * 10) }}
            >
              <div className="relative -translate-y-1/2">
                <div className="relative overflow-hidden rounded-3xl border border-border bg-card">
                  <div className="px-3.5 pt-3 pb-2">
                    <p id={`${hintId}-d${i}`} className="text-xs tabular-nums text-muted-foreground">
                      {formatDate(dates[i]!)}
                    </p>
                    <h3 id={`${hintId}-t${i}`} className="truncate text-base font-medium tracking-tight text-foreground">
                      {ev.title}
                    </h3>
                  </div>
                  {ev.media && (
                    <div className="px-2">
                      <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-background">{ev.media}</div>
                    </div>
                  )}
                  {ev.meta ? <div className="flex items-center gap-1.5 px-3.5 py-2.5 text-sm tabular-nums text-muted-foreground [&_svg]:size-4">{ev.meta}</div> : <div className="h-2" />}
                  <div ref={(n) => void (veilEls.current[i] = n)} aria-hidden="true" className="pointer-events-none absolute inset-0 bg-background" style={{ opacity: SIDE_DIM * Math.min(Math.abs(i - start), 1) }} />
                </div>
                <button
                  ref={(n) => void (buttons.current[i] = n)}
                  type="button"
                  tabIndex={on ? 0 : -1}
                  aria-current={on ? "step" : undefined}
                  aria-labelledby={`${hintId}-d${i} ${hintId}-t${i}`}
                  onClick={() => select(i)}
                  onKeyDown={key}
                  className="absolute inset-0 cursor-pointer rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default EventTimeline;
