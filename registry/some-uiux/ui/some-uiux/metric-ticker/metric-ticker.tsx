"use client";
/** @registry name="metric-ticker" type="ui" title="Metric Ticker" description="One row of live numbers to sit above a dashboard. Fresh readings turn over like a counter and a signed delta lights up beside them, tinted for good or bad news per metric. Hovering, focusing or tapping a number opens a small trend chart with its range. Too many numbers for the row? It slides past as a pausable, draggable band, or becomes a scroller." */

/*
 * Metric Ticker. Values are matched by id between renders; a change rolls the kit Odometer and replays the delta
 * flash (a deeper tint that drains, the arrow sliding in from its direction, one ring). The marquee is one rAF loop
 * writing one transform, easing its speed toward the drift or toward zero (hover, focus, an open panel), handing a
 * drag's flick back to the loop, and stopping offscreen or in a hidden tab. The panel lives inside the component and
 * follows its metric on the glide spring while it is open.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { MotionStyle, Odometer, createSpring, releaseVelocity, type SpringHandle } from "@/lib/some-uiux/motion";

export interface TickerMetric {
  id: string;
  label: string;
  value: number;
  /** Number format for the value: currency, percent, or a unit such as { style: "unit", unit: "millisecond" }. Default whole numbers. */
  format?: Intl.NumberFormatOptions;
  /** "percent" shows the move as a share of the last reading; "absolute" shows the plain difference, formatted like the value. Default "percent". */
  delta?: "percent" | "absolute";
  /** Which direction is good news. "down" for latency, errors or churn. Default "up". */
  positive?: "up" | "down";
  /** Recent values, oldest first, for the sparkline. Without it the ticker keeps its own from the values it sees. */
  history?: readonly number[];
  /** Context at the top of the panel. Default "Last n updates". */
  caption?: string;
}

export interface MetricTickerProps {
  /** What to show, left to right. Hand over a fresh array on every update; the ticker pairs old and new readings by id. */
  metrics: readonly TickerMetric[];
  /** When the metrics do not fit: a drifting marquee, or horizontal scrolling with snap points. Default "marquee". */
  overflow?: "marquee" | "scroll";
  /** Marquee drift, px per second. Default 32. */
  speed?: number;
  /** How long a change stays emphasised, ms. Default 1600. */
  flashDuration?: number;
  /** How many past readings the ticker remembers per metric for its chart, used only without `history`. Default 24. */
  historyLength?: number;
  /** Formatting locale, fixed so server and client print the same digits. Default "en-US". */
  locale?: string;
  /** Accessible name of the strip. Default "Live metrics". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

interface Track {
  value: number;
  prev?: number;
  /** Changes seen since mount: keys the flash so each change plays it once. */
  n: number;
  hist: number[];
}

const formatters = new Map<string, Intl.NumberFormat>();
function numberFormat(locale: string, opts: Intl.NumberFormatOptions | undefined): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(opts ?? null)}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, opts ?? { maximumFractionDigits: 0 });
    formatters.set(key, f);
  }
  return f;
}

/** The previous reading implied by a history: the last point, or the one before it when the last is the value itself. */
function prevFromHistory(value: number, h: readonly number[] | undefined): number | undefined {
  if (!h || h.length === 0) return undefined;
  const last = h[h.length - 1]!;
  if (last !== value) return last;
  return h.length > 1 ? h[h.length - 2] : undefined;
}

/** Next tracking map: unchanged entries are reused, changed ones remember the previous value and extend the history. */
export function trackMetrics(metrics: readonly TickerMetric[], prev: ReadonlyMap<string, Track>, historyLength: number): Map<string, Track> {
  const next = new Map<string, Track>();
  for (const m of metrics) {
    const old = prev.get(m.id);
    if (!old) next.set(m.id, { value: m.value, prev: prevFromHistory(m.value, m.history), n: 0, hist: m.history ? [...m.history] : [m.value] });
    else if (old.value === m.value) next.set(m.id, m.history && m.history !== old.hist ? { ...old, hist: [...m.history] } : old);
    else next.set(m.id, { value: m.value, prev: old.value, n: old.n + 1, hist: m.history ? [...m.history] : [...old.hist, m.value].slice(-historyLength) });
  }
  return next;
}

/** The change as words and a sign: "1.2%" or "5 ms" or "0.3 pts", direction and whether it is good news. */
export function describeDelta(m: TickerMetric, t: Track | undefined, locale: string): { text: string; dir: 1 | -1 | 0; good: boolean | null } | null {
  if (!t || t.prev === undefined) return null;
  const diff = t.value - t.prev;
  const dir = diff > 0 ? 1 : diff < 0 ? -1 : 0;
  let text: string;
  if ((m.delta ?? "percent") === "percent" && t.prev !== 0) text = `${((Math.abs(diff) / Math.abs(t.prev)) * 100).toFixed(1)}%`;
  else if (m.format?.style === "percent") text = `${(Math.abs(diff) * 100).toFixed(1)} pts`;
  else text = numberFormat(locale, m.format).format(Math.abs(diff));
  // A move too small to print ("0.0 pts", "$0") reads as no change: no arrow, no colour.
  const shown = dir !== 0 && /[1-9]/.test(text) ? dir : 0;
  return { text, dir: shown, good: shown === 0 ? null : (shown > 0) === ((m.positive ?? "up") === "up") };
}

const subscribeMotion = (cb: () => void) => {
  const mq = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  mq?.addEventListener("change", cb);
  return () => mq?.removeEventListener("change", cb);
};
const readMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const Arrow = ({ dir, className }: { dir: 1 | -1; className?: string }) => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    {dir > 0 ? <path d="M6 9.5v-7M3 5.5l3-3 3 3" /> : <path d="M6 2.5v7M3 6.5l3 3 3-3" />}
  </svg>
);

// Bad news is the destructive token, deepened toward the foreground in light mode so 11px text holds 4.5:1 on its tint.
const TONE = { good: STATE_TEXT.finished, bad: "text-[color-mix(in_oklab,var(--destructive)_72%,var(--foreground))] dark:text-destructive", flat: "text-muted-foreground" };

/** The marquee loop: one transform, speed eased toward the drift or zero. Made once per ticker. */
function createMarquee() {
  let el: HTMLElement | null = null;
  let length = 0;
  let offset = 0;
  let v = 0;
  let speed = 32;
  let raf = 0;
  let last = 0;
  let enabled = false;
  // "intro" holds the first moment still, so the strip is first seen from its start.
  const holds = new Set<string>(["intro"]);
  let visible = true;
  let nudge: SpringHandle | null = null;
  let traveled = 0;
  let onMove: (() => void) | null = null;
  const write = () => {
    if (!el) return;
    el.style.transform = enabled ? `translate3d(${(-offset).toFixed(2)}px,0,0)` : "";
    // The left edge only fades once something has scrolled under it, so the first tile starts fully visible.
    el.parentElement?.style.setProperty("--su-ticker-fade-l", `${Math.min(28, traveled).toFixed(1)}px`);
    onMove?.();
  };
  const wrap = (x: number) => (length > 0 ? ((x % length) + length) % length : 0);
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    raf = 0;
    if (!enabled || !visible) return;
    if (!holds.has("drag") && !nudge?.running) {
      const want = holds.size ? 0 : speed;
      // Ease toward the wanted speed: a halt in about half a second, a gentle pick-up, a flick decaying into the drift.
      v += (want - v) * (1 - Math.exp(-dt / 0.16));
      if (want === 0 && Math.abs(v) < 0.5) v = 0;
      traveled += Math.abs(v * dt);
      offset = wrap(offset + v * dt);
      write();
      if (want === 0 && v === 0) return;
    }
    raf = requestAnimationFrame(tick);
  };
  const run = () => {
    if (raf || !enabled || !visible) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  return {
    attach(node: HTMLElement | null) {
      el = node;
      write();
    },
    configure(on: boolean, len: number, px: number) {
      enabled = on && len > 0;
      length = len;
      speed = px;
      offset = wrap(offset);
      write();
      if (enabled) run();
    },
    hold(reason: string, on: boolean) {
      if (on) holds.add(reason);
      else holds.delete(reason);
      run();
    },
    setVisible(on: boolean) {
      visible = on;
      run();
    },
    drag(dx: number) {
      traveled += Math.abs(dx);
      offset = wrap(offset - dx);
      write();
    },
    release(velocity: number) {
      v = velocity;
      holds.delete("drag");
      run();
    },
    /** Bring [x, x + w] of the first copy into a viewport of `width`, gliding, while the loop is held. */
    reveal(x: number, w: number, width: number) {
      if (!enabled) return;
      let to = offset;
      if (x - offset < 16) to = Math.max(0, x - 16);
      else if (x + w - offset > width - 16) to = Math.min(length, x + w - width + 16);
      if (Math.abs(to - offset) < 1) return;
      nudge?.stop();
      v = 0;
      nudge = createSpring(offset, {
        onUpdate: (x2) => {
          traveled += Math.abs(x2 - offset);
          offset = x2;
          write();
        },
        onRest: () => {
          offset = wrap(offset);
          write();
          run();
        },
      });
      nudge.set(to);
    },
    get enabled() {
      return enabled;
    },
    /** True while the loop or a reveal glide is moving the strip. */
    get moving() {
      return raf !== 0 || !!nudge?.running;
    },
    /** Called after every write of the transform (the open panel follows it). */
    setListener(fn: (() => void) | null) {
      onMove = fn;
    },
    stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      nudge?.stop();
    },
  };
}

function Sparkline({ values, tone, id }: { values: readonly number[]; tone: string; id: string }) {
  const w = 216;
  const h = 52;
  if (values.length < 2) return <div className="grid h-[52px] place-items-center text-[12px] text-muted-foreground">Collecting points…</div>;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (w - 6) + 3, h - 4 - ((v - lo) / span) * (h - 10)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  const area = `${line}L${pts[pts.length - 1]![0].toFixed(1)} ${h}L${pts[0]![0].toFixed(1)} ${h}Z`;
  const [ex, ey] = pts[pts.length - 1]!;
  return (
    <svg key={id} viewBox={`0 0 ${w} ${h}`} className={cn("h-[52px] w-full overflow-visible", tone)} aria-hidden="true">
      <path d={area} fill="currentColor" className="animate-[su-metric-ticker-area_var(--su-dur-slow)_var(--su-ease-out)_120ms_backwards] opacity-[.12] motion-reduce:animate-none" />
      <path d={line} pathLength={1} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="1" className="animate-[su-metric-ticker-draw_var(--su-dur-travel)_var(--su-ease-out)_backwards] motion-reduce:animate-none" />
      <circle cx={ex} cy={ey} r="3" fill="currentColor" stroke="var(--popover)" strokeWidth="1.5" className="origin-center animate-[su-metric-ticker-dot_var(--su-dur)_var(--su-ease-out)_380ms_backwards] [transform-box:fill-box] motion-reduce:animate-none" />
    </svg>
  );
}

export function MetricTicker({ metrics, overflow = "marquee", speed = 32, flashDuration = 1600, historyLength = 24, locale = "en-US", label = "Live metrics", className, style }: MetricTickerProps) {
  const uid = useId();
  const panelId = `${uid}-panel`;
  const reduced = useSyncExternalStore(subscribeMotion, readMotion, () => false);

  // Tracking is adjusted during render, so a changed value flashes on the same render that shows it.
  const [track, setTrack] = useState(() => trackMetrics(metrics, new Map(), historyLength));
  let cur = track;
  if (metrics.length !== track.size || metrics.some((m) => track.get(m.id)?.value !== m.value || (m.history && track.get(m.id)?.hist.length !== m.history.length))) {
    cur = trackMetrics(metrics, track, historyLength);
    setTrack(cur);
  }

  const [mode, setMode] = useState<"fit" | "marquee" | "scroll">("fit");
  const [focusIdx, setFocusIdx] = useState(0);
  const [open, setOpen] = useState<{ id: string; pinned: boolean } | null>(null);
  const [eng] = useState(createMarquee);
  const rootRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLUListElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLElement | null>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const drag = useRef<{ x: number; y: number; id: number; moved: boolean; samples: { x: number; t: number }[] } | null>(null);
  const suppressClick = useRef(false);
  const panelSpring = useRef<SpringHandle | null>(null);

  const fmt = (m: TickerMetric, v: number) => numberFormat(locale, m.format).format(v);
  const effective = mode === "marquee" && (overflow === "scroll" || reduced) ? "scroll" : mode;
  const marquee = effective === "marquee";
  const safeFocus = Math.min(focusIdx, Math.max(0, metrics.length - 1));
  const openMetric = open ? metrics.find((m) => m.id === open.id) : undefined;

  // Fit or overflow, from a hidden copy at natural width (with 8px of hysteresis so it never flaps).
  // Both are only there with metrics to show, which can come after mount.
  const drawn = metrics.length > 0;
  useLayoutEffect(() => {
    const view = viewRef.current;
    const meas = measureRef.current;
    if (!view || !meas) return;
    const check = () => {
      const need = meas.scrollWidth;
      const have = view.clientWidth;
      setMode((m) => (need > have + (m === "fit" ? 0 : -8) ? "marquee" : "fit"));
    };
    check();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(check);
    ro.observe(view);
    ro.observe(meas);
    return () => ro.disconnect();
  }, [drawn]);

  // Loop configuration follows the mode and the copy's width.
  useLayoutEffect(() => {
    eng.attach(trackRef.current);
    const copy = copyRef.current;
    const sync = () => eng.configure(marquee, copy?.offsetWidth ?? 0, speed);
    sync();
    if (!marquee || !copy || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(sync);
    ro.observe(copy);
    return () => ro.disconnect();
  }, [eng, marquee, speed, metrics.length]);

  // Offscreen and hidden tabs stop the loop.
  useEffect(() => {
    const root = rootRef.current;
    let inView = true;
    const apply = () => eng.setVisible(inView && document.visibilityState !== "hidden");
    const io = typeof IntersectionObserver === "undefined" || !root ? null : new IntersectionObserver(([e]) => ((inView = !!e?.isIntersecting), apply()));
    if (root) io?.observe(root);
    document.addEventListener("visibilitychange", apply);
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", apply);
      eng.stop();
    };
  }, [eng]);

  useEffect(() => eng.hold("panel", !!open), [eng, open]);

  // The marquee waits a beat after mount before it starts to drift.
  useEffect(() => {
    const t = setTimeout(() => eng.hold("intro", false), 1400);
    return () => clearTimeout(t);
  }, [eng]);

  // The panel follows its metric every frame while open, on the glide spring.
  useLayoutEffect(() => {
    if (!open) return;
    const root = rootRef.current;
    const panel = panelRef.current;
    if (!root || !panel) return;
    let raf = 0;
    let first = !panelSpring.current;
    panelSpring.current ??= createSpring(0, { onUpdate: (x) => (panel.style.translate = `${x.toFixed(1)}px 0`) });
    const s = panelSpring.current;
    // Frames only while something moves (the strip or the panel's own spring); a resize, a scroll or a strip
    // write starts them again.
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    const step = () => {
      raf = 0;
      place();
      if (eng.moving || s.running) kick();
    };
    const place = () => {
      const a = anchorRef.current;
      if (a?.isConnected) {
        const r = root.getBoundingClientRect();
        const b = a.getBoundingClientRect();
        const pw = panel.offsetWidth;
        const center = b.left + b.width / 2 - r.left;
        const x = Math.max(0, Math.min(r.width - pw, center - pw / 2));
        if (first) {
          panel.style.transformOrigin = `${(center - x).toFixed(0)}px top`;
          s.jump(x);
          first = false;
        } else if (Math.abs(s.target - x) > 0.5) s.set(x);
      }
    };
    place();
    kick();
    eng.setListener(kick);
    window.addEventListener("resize", kick);
    window.addEventListener("scroll", kick, true);
    return () => {
      cancelAnimationFrame(raf);
      eng.setListener(null);
      window.removeEventListener("resize", kick);
      window.removeEventListener("scroll", kick, true);
    };
  }, [open, eng]);

  // Closed: forget the spring, so the next open lands at its metric instead of gliding from the last one.
  useEffect(() => {
    if (open) return;
    panelSpring.current?.stop();
    panelSpring.current = null;
  }, [open]);

  // A press outside closes a pinned panel.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const show = (id: string, el: HTMLElement, pinned = false) => {
    clearTimeout(hoverTimer.current);
    anchorRef.current = el;
    setOpen((o) => ({ id, pinned: pinned || (!!o?.pinned && o.id === id) }));
  };

  const onItemEnter = (e: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    if (e.pointerType !== "mouse" || drag.current?.moved) return;
    const el = e.currentTarget;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => show(id, el), open ? 0 : 110);
  };

  const onRootLeave = (e: ReactPointerEvent) => {
    if (e.pointerType !== "mouse") return;
    eng.hold("hover", false);
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setOpen((o) => (o?.pinned ? o : null)), 160);
  };

  const onItemFocus = (e: FocusEvent<HTMLButtonElement>, i: number, id: string) => {
    setFocusIdx(i);
    eng.hold("focus", true);
    const el = e.currentTarget;
    if (eng.enabled && viewRef.current) eng.reveal(el.offsetLeft, el.offsetWidth, viewRef.current.clientWidth);
    // A pointer press focuses too; its click decides (a tap pins). Only keyboard focus opens here.
    if (el.matches(":focus-visible")) show(id, el);
  };

  const onRootBlur = (e: FocusEvent) => {
    if (rootRef.current?.contains(e.relatedTarget as Node)) return;
    eng.hold("focus", false);
    setOpen((o) => (o?.pinned ? o : null));
  };

  const onItemKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = metrics.length;
    let to = -1;
    if (e.key === "ArrowRight") to = (i + 1) % n;
    else if (e.key === "ArrowLeft") to = (i - 1 + n) % n;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = n - 1;
    else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(null);
      return;
    }
    if (to < 0) return;
    e.preventDefault();
    items.current[to]?.focus();
  };

  const onItemClick = (id: string, el: HTMLElement) => {
    if (suppressClick.current) return;
    if (open?.id === id && open.pinned) setOpen(null);
    else show(id, el, true);
  };

  // Drag to scrub the marquee; release hands the flick back to the loop. Vertical drags stay page scrolls.
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    suppressClick.current = false;
    if (!eng.enabled || e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, samples: [{ x: e.clientX, t: e.timeStamp }] };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      eng.hold("drag", true);
      clearTimeout(hoverTimer.current);
    }
    eng.drag(dx);
    d.x = e.clientX;
    d.samples.push({ x: e.clientX, t: e.timeStamp });
    if (d.samples.length > 8) d.samples.shift();
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.moved) return;
    suppressClick.current = true;
    eng.release(-releaseVelocity(d.samples, e.timeStamp) * 1000);
  };

  const renderItem = (m: TickerMetric, i: number, copy: boolean) => {
    const t = cur.get(m.id);
    const d = describeDelta(m, t, locale);
    const valueText = fmt(m, m.value);
    const name = `${m.label}, ${valueText}${d && d.dir !== 0 ? `, ${d.dir > 0 ? "up" : "down"} ${d.text}` : ""}`;
    const tone = d?.good === null || !d ? TONE.flat : d.good ? TONE.good : TONE.bad;
    const flashing = !!t && t.n > 0;
    return (
      <li key={m.id} className={cn("flex min-w-0", effective === "fit" ? "flex-1" : "flex-none", effective === "scroll" && "snap-start", i > 0 && "before:my-3 before:w-px before:flex-none before:bg-border")}>
        <button
          ref={copy ? undefined : (el) => void (items.current[i] = el)}
          type="button"
          tabIndex={copy ? -1 : i === safeFocus ? 0 : -1}
          aria-label={copy ? undefined : name}
          aria-expanded={copy ? undefined : open?.id === m.id}
          aria-controls={copy || open?.id !== m.id ? undefined : panelId}
          onPointerEnter={(e) => onItemEnter(e, m.id)}
          onFocus={copy ? undefined : (e) => onItemFocus(e, i, m.id)}
          onKeyDown={copy ? undefined : (e) => onItemKey(e, i)}
          onClick={(e) => onItemClick(m.id, e.currentTarget)}
          className={cn(
            "flex w-full min-w-0 flex-col items-start gap-0.5 rounded-[10px] px-4 py-2.5 text-start outline-none transition-colors duration-(--su-dur-fast) hover:bg-muted/60 aria-expanded:bg-muted/60 motion-reduce:transition-none @[420px]/ticker:px-5 @[420px]/ticker:py-3",
            "focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
          )}
        >
          <span className="max-w-[14rem] truncate text-[12px] text-muted-foreground">{m.label}</span>
          <span className="flex items-baseline gap-2 whitespace-nowrap">
            <Odometer value={m.value} format={(v) => fmt(m, v)} className="whitespace-pre text-[16px] leading-6 font-semibold tracking-tight @[420px]/ticker:text-[19px] @[420px]/ticker:leading-7" />
            {d && d.dir !== 0 && (
              <span
                key={t?.n}
                className={cn("relative inline-flex items-center gap-0.5 rounded-md px-1 text-[11.5px] leading-[18px] font-medium tabular-nums", tone)}
                style={{
                  backgroundColor: "color-mix(in srgb, currentColor 9%, transparent)",
                  animation: flashing && !reduced ? `su-metric-ticker-flash ${flashDuration}ms var(--su-ease-out) both` : undefined,
                }}
              >
                {flashing && !reduced && <span aria-hidden="true" className="pointer-events-none absolute inset-0 animate-[su-metric-ticker-ring_600ms_var(--su-ease-out)_both] rounded-md border border-current" />}
                <Arrow dir={d.dir} className={cn("size-3", flashing && (d.dir > 0 ? "animate-[su-metric-ticker-up_var(--su-dur-slow)_var(--su-ease-out)_backwards]" : "animate-[su-metric-ticker-down_var(--su-dur-slow)_var(--su-ease-out)_backwards]"), "motion-reduce:animate-none")} />
                {d.text}
              </span>
            )}
          </span>
        </button>
      </li>
    );
  };

  const openTrack = openMetric ? cur.get(openMetric.id) : undefined;
  const openHist = openMetric ? (openMetric.history ?? openTrack?.hist ?? []) : [];
  const trendDelta = openHist.length > 1 ? openHist[openHist.length - 1]! - openHist[0]! : 0;
  const trendGood = trendDelta === 0 ? null : (trendDelta > 0) === ((openMetric?.positive ?? "up") === "up");
  const trendTone = trendGood === null ? TONE.flat : trendGood ? TONE.good : TONE.bad;
  const trendText = (() => {
    if (!openMetric || openHist.length < 2) return "Not enough updates for a trend yet.";
    const first = openHist[0]!;
    const amount = (openMetric.delta ?? "percent") === "percent" && first !== 0 ? `${((Math.abs(trendDelta) / Math.abs(first)) * 100).toFixed(1)}%` : openMetric.format?.style === "percent" ? `${(Math.abs(trendDelta) * 100).toFixed(1)} pts` : fmt(openMetric, Math.abs(trendDelta));
    return trendDelta === 0 ? `Flat over the last ${openHist.length} points.` : `${trendDelta > 0 ? "Up" : "Down"} ${amount} over the last ${openHist.length} points.`;
  })();

  return (
    <div ref={rootRef} className={cn("@container/ticker relative w-full min-w-0", className)} style={style} onPointerLeave={onRootLeave} onBlur={onRootBlur}>
      <MotionStyle />
      <section aria-label={label} className="relative rounded-[14px] bg-card text-card-foreground shadow-[0_0_0_1px_var(--border)]">
        {metrics.length === 0 ? (
          <p className="px-4 py-4 text-[13px] text-muted-foreground">No metrics yet.</p>
        ) : (
          <div
            ref={viewRef}
            onScroll={(e) => {
              // Focus can scroll a clipped box; the marquee owns its position.
              if (marquee) e.currentTarget.scrollLeft = 0;
            }}
            onPointerEnter={(e) => e.pointerType === "mouse" && eng.hold("hover", true)}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onClickCapture={(e) => {
              if (suppressClick.current) {
                e.stopPropagation();
                suppressClick.current = false;
              }
            }}
            className={cn(
              "relative rounded-[inherit] p-1",
              effective === "scroll" ? "snap-x snap-mandatory overflow-x-auto [scrollbar-width:thin]" : "overflow-hidden",
              marquee && "touch-pan-y [mask-image:linear-gradient(to_right,transparent,black_var(--su-ticker-fade-l,0px),black_calc(100%-28px),transparent)]",
            )}
          >
            <div ref={trackRef} className={cn("flex", effective === "fit" ? "w-full" : "w-max")}>
              <ul ref={copyRef} className={cn("flex", effective === "fit" ? "w-full" : "w-max", marquee && "pe-1")}>
                {metrics.map((m, i) => renderItem(m, i, false))}
              </ul>
              {marquee && (
                <ul aria-hidden="true" inert className="flex w-max pe-1 before:my-3 before:w-px before:flex-none before:bg-border">
                  {metrics.map((m, i) => renderItem(m, i, true))}
                </ul>
              )}
            </div>
          </div>
        )}
        {/* Natural width of the metrics, to decide between sharing the width and overflowing. */}
        <div aria-hidden="true" className="pointer-events-none invisible absolute inset-x-0 top-0 h-0 overflow-hidden">
          <div ref={measureRef} className="flex w-max p-1">
          {metrics.map((m) => (
            <span key={m.id} className="flex flex-col px-5 py-3 whitespace-nowrap">
              <span className="max-w-[14rem] truncate text-[12px]">{m.label}</span>
              <span className="text-[19px] font-semibold tabular-nums">
                {fmt(m, m.value)}
                <span className="ms-2 px-1 ps-4 text-[11.5px]">{describeDelta(m, cur.get(m.id), locale)?.text}</span>
              </span>
            </span>
          ))}
          </div>
        </div>
      </section>

      {openMetric && (
        <div
          ref={panelRef}
          id={panelId}
          role="group"
          aria-label={`${openMetric.label} trend`}
          onPointerEnter={() => clearTimeout(hoverTimer.current)}
          className="absolute top-full left-0 z-20 mt-2 w-[min(248px,100%)] animate-[su-metric-ticker-open_var(--su-dur-glide)_var(--su-ease-glide)_backwards] rounded-xl bg-popover p-3 text-[12.5px] text-popover-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_12%,transparent),0_12px_32px_-12px_rgb(0_0_0/0.3),0_2px_6px_rgb(0_0_0/0.06)] motion-reduce:animate-[su-metric-ticker-fade_var(--su-dur-fast)_linear_backwards]"
        >
          <div key={openMetric.id} className="animate-[su-metric-ticker-swap_var(--su-dur)_var(--su-ease-out)_backwards] motion-reduce:animate-none">
            <p className="truncate text-[11.5px] text-muted-foreground">{openMetric.caption ?? `Last ${openHist.length} updates`}</p>
            <p className="mt-0.5 flex items-baseline justify-between gap-2">
              <span className="truncate font-medium">{openMetric.label}</span>
              <span className="text-[13.5px] font-semibold tabular-nums">{fmt(openMetric, openMetric.value)}</span>
            </p>
            <div className="mt-2">
              <Sparkline id={openMetric.id} values={openHist} tone={trendTone} />
            </div>
            <p className={cn("mt-2", trendTone === TONE.flat ? "text-muted-foreground" : trendTone)}>{trendText}</p>
            {openHist.length > 1 && (
              <p className="mt-1 flex justify-between gap-3 text-muted-foreground tabular-nums">
                <span>
                  Low <span className="text-foreground">{fmt(openMetric, Math.min(...openHist))}</span>
                </span>
                <span>
                  High <span className="text-foreground">{fmt(openMetric, Math.max(...openHist))}</span>
                </span>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default MetricTicker;
