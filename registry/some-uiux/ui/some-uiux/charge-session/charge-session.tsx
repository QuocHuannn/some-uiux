"use client";
/** @registry name="charge-session" type="ui" title="Charge Session" description="A live charging card for a vehicle, a boat or any battery. Packets of energy leave the charger, run down the cable and settle in the pack, whose fill climbs to a limit you set by dragging or with the keys. Power follows a curve that tapers as the pack gets full, and the state of charge, power, time to the limit, energy added and cost move with it. Stop drains the flow; resume, raise the limit or start again." */

/**
 * ChargeSession: one card, one frame loop.
 *
 * The session is simulated from the pack size, the peak power, the taper point and the price (or follows `percent`
 * when you pass a live state of charge). Power = the charge curve at the current charge × supply, a 0..1 factor
 * that climbs when charging begins and decays when it stops, so the figures, the packet speed and the dot on the
 * curve sink as one. The loop writes text, SVG attributes and styles directly (React renders only on state changes),
 * stops once nothing moves, and holds offscreen, in a hidden tab and while `paused`.
 * The limit is a slider: drag the pack or the pill (1:1), or use the arrow, Page and Home/End keys.
 * Reduced motion: packets stand still at even spacing to show the direction, values update four times a second.
 */
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { BatteryCharging, BatteryFull, Pause, Play, RotateCcw, Square } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { buttonClass } from "../button";
import { useInView, usePageVisible, useReducedMotion } from "../illustrations/use-in-view";

export type ChargeState = "charging" | "stopped" | "full";

export interface ChargeSnapshot {
  /** State of charge, 0..100. */
  percent: number;
  /** Energy added this session, kWh. */
  kwh: number;
  /** Cost so far, in the session currency. */
  cost: number;
  limit: number;
}

export interface ChargeSessionProps {
  /** Heading: the vehicle, the bay or the device. */
  name?: string;
  /** Line under the heading; empty hides it. */
  place?: string;
  /** Usable pack size, kWh. Default 64. */
  capacityKwh?: number;
  /** Top charging power, kW, held from 10% until the taper. Default 110. */
  peakKw?: number;
  /** Charge at the start, %, and where a new session begins. Default 18. */
  startPercent?: number;
  /** Charge limit to begin with, %. Owned by the card after mount; read it with onLimitChange. Default 90. */
  defaultLimit?: number;
  /** Lowest limit allowed, %. Default 40. */
  minLimit?: number;
  /** Charge (%) where power starts to fall away. Default 55. */
  taperFrom?: number;
  /** Price per kWh. Default 0.36. */
  pricePerKwh?: number;
  /** ISO 4217 code. Default "USD". */
  currency?: string;
  /** Default "en-US". */
  locale?: string;
  /** Simulated seconds per real second. Default 60; 0 holds the session while the flow still moves. */
  timeScale?: number;
  /** A live state of charge (%) from your backend; the card shows it instead of simulating. */
  percent?: number;
  /** Live power (kW) to show with `percent`. Default the curve at that charge. */
  powerKw?: number;
  /** Stop time and the animation where they are; dragging the limit and the button keep working. */
  paused?: boolean;
  /** A settled limit change (end of a drag or a key press). */
  onLimitChange?: (limit: number) => void;
  /** Charging stopped, resumed, reached the limit, or a new session began. */
  onSessionChange?: (state: ChargeState, snapshot: ChargeSnapshot) => void;
  /** Accessible name of the card. Default the name. */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/* ── The charge curve ── */

/** Power (kW) the pack takes at `pct` % charge: a short ramp, a flat top, then an exponential taper to 12% of peak. */
export function curvePower(pct: number, peak: number, taperFrom: number) {
  const s = Math.min(100, Math.max(0, pct));
  if (s < 10) return peak * (0.6 + 0.04 * s);
  if (s <= taperFrom) return peak;
  const k = Math.log(1 / 0.12) / Math.max(1, 100 - taperFrom);
  return peak * Math.exp(-k * (s - taperFrom));
}

/** Minutes from `from` % to `to` % along the curve, for a pack of `cap` kWh. */
export function minutesBetween(from: number, to: number, cap: number, peak: number, taperFrom: number) {
  if (to <= from) return 0;
  const steps = 40;
  const ds = (to - from) / steps;
  let hours = 0;
  for (let i = 0; i < steps; i++) hours += ((ds / 100) * cap) / curvePower(from + ds * (i + 0.5), peak, taperFrom);
  return hours * 60;
}

/* ── The scene (drawing units) ── */

const SCENE_W = 400;
const SCENE_H = 110;
const PACK = { x: 118, y: 22, w: 270, h: 66, r: 14 };
const INNER = { x: PACK.x + 6, y: PACK.y + 6, w: PACK.w - 12, h: PACK.h - 12 };
// A slack cable: it sags from the charger's port and rises into the pack's socket.
const CABLE = { p0: { x: 52, y: 66 }, p1: { x: 70, y: 104 }, p2: { x: 100, y: 102 }, p3: { x: PACK.x + 1, y: 55 } };
const PACKETS = 14;

function cablePoint(t: number) {
  const { p0, p1, p2, p3 } = CABLE;
  const u = 1 - t;
  return { x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x, y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y };
}
/** The cable as points with their running length, so packets travel at an even pace. */
const CABLE_TABLE = (() => {
  const pts = Array.from({ length: 49 }, (_, i) => cablePoint(i / 48));
  let acc = 0;
  return pts.map((p, i) => {
    if (i > 0) acc += Math.hypot(p.x - pts[i - 1]!.x, p.y - pts[i - 1]!.y);
    return { ...p, at: acc };
  });
})();
const CABLE_LEN = CABLE_TABLE[CABLE_TABLE.length - 1]!.at;
const CABLE_D = `M${CABLE.p0.x} ${CABLE.p0.y}C${CABLE.p1.x} ${CABLE.p1.y} ${CABLE.p2.x} ${CABLE.p2.y} ${CABLE.p3.x} ${CABLE.p3.y}`;

/** A point `d` units along the route: the cable, then straight on inside the pack up to the edge of the fill. */
function routePoint(d: number) {
  if (d <= CABLE_LEN) {
    let i = 1;
    while (i < CABLE_TABLE.length - 1 && CABLE_TABLE[i]!.at < d) i++;
    const a = CABLE_TABLE[i - 1]!;
    const b = CABLE_TABLE[i]!;
    const t = (d - a.at) / Math.max(0.001, b.at - a.at);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }
  return { x: CABLE.p3.x + (d - CABLE_LEN), y: INNER.y + INNER.h / 2 };
}

const CURVE_W = 300;
const CURVE_H = 100;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function ChargeSession({
  name = "Charge session",
  place = "",
  capacityKwh = 64,
  peakKw = 110,
  startPercent = 18,
  defaultLimit = 90,
  minLimit = 40,
  taperFrom = 55,
  pricePerKwh = 0.36,
  currency = "USD",
  locale = "en-US",
  timeScale = 60,
  percent,
  powerKw,
  paused = false,
  onLimitChange,
  onSessionChange,
  label,
  className,
  style,
}: ChargeSessionProps) {
  const [state, setState] = useState<ChargeState>("charging");
  const [limit, setLimit] = useState(clamp(defaultLimit, minLimit, 100));
  /** The first charge drawn by React; the loop owns every value after mount. */
  const [initial] = useState(() => percent ?? startPercent);
  /** Minutes to the limit, for the slider's spoken value: refreshed when the limit or the state changes. */
  const [etaMin, setEtaMin] = useState(() => minutesBetween(percent ?? startPercent, clamp(defaultLimit, minLimit, 100), capacityKwh, peakKw, taperFrom));
  const [said, setSaid] = useState("");
  const titleId = useId();
  const hintId = useId();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, "60px");
  const visible = usePageVisible();
  const reduced = useReducedMotion();

  const money = useMemo(() => new Intl.NumberFormat(locale, { style: "currency", currency }), [locale, currency]);
  const one = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 }), [locale]);
  const whole = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }), [locale]);

  // Session state the loop owns.
  const sim = useRef({ soc: percent ?? startPercent, avail: 0, phase: 0, landed: 0, raf: 0, last: 0, tick: 0 });
  const el = useRef<Record<string, Element | null>>({});
  const packets = useRef<(SVGCircleElement | null)[]>([]);
  const written = useRef(new Map<Element, string>());

  const opts = { capacityKwh, peakKw, startPercent, taperFrom, pricePerKwh, timeScale, percent, powerKw, paused, limit, state, reduced, money, one, whole };
  const latest = useRef(opts);
  const callbacks = useRef({ onSessionChange, onLimitChange });
  useEffect(() => {
    latest.current = opts;
    callbacks.current = { onSessionChange, onLimitChange };
  });

  const snapshot = (): ChargeSnapshot => {
    const s = sim.current;
    const kwh = Math.max(0, ((s.soc - startPercent) / 100) * capacityKwh);
    return { percent: Math.round(s.soc), kwh, cost: kwh * pricePerKwh, limit };
  };
  const sentence = (prefix: string, snap: ChargeSnapshot) => `${prefix} ${snap.percent}%. ${one.format(snap.kwh)} kWh added for ${money.format(snap.cost)}.`;

  const go = (next: ChargeState, prefix: string) => {
    // The loop reads the new state at once, so a frame before the next commit cannot report it twice.
    latest.current = { ...latest.current, state: next };
    setState(next);
    setEtaMin(minutesBetween(sim.current.soc, limit, capacityKwh, peakKw, taperFrom));
    const snap = snapshot();
    setSaid(sentence(prefix, snap));
    callbacks.current.onSessionChange?.(next, snap);
  };

  // The loop.
  const running = inView && visible && !paused;
  useEffect(() => {
    const s = sim.current;
    const put = (node: Element | null | undefined, key: string, value: string) => {
      if (!node) return;
      const id = `${key}`;
      const map = written.current;
      const prev = map.get(node);
      const next = `${id}=${value}`;
      if (prev === next) return;
      map.set(node, next);
      if (key === "text") node.textContent = value;
      else if (key.startsWith("--")) (node as HTMLElement).style.setProperty(key, value);
      else node.setAttribute(key, value);
    };
    const frame = (now: number, still = false) => {
      s.raf = 0;
      const o = latest.current;
      const dt = still ? 0 : s.last ? Math.min(64, now - s.last) : 16;
      s.last = now;
      // Availability ramps up while charging, drains exponentially otherwise.
      const want = o.state === "charging" ? 1 : 0;
      if (o.reduced) s.avail = want;
      else s.avail = want > s.avail ? Math.min(1, s.avail + dt / 900) : s.avail * Math.exp(-dt / 320);
      // Below 1% of the flow it is drained: the power reads 0 kW and the loop can stop.
      if (s.avail < 0.01 && want === 0) s.avail = 0;
      const curve = curvePower(s.soc, o.peakKw, o.taperFrom);
      const power = o.percent !== undefined ? (o.powerKw ?? curve) * s.avail : curve * s.avail;
      // Advance the session.
      if (o.percent !== undefined) s.soc = o.percent;
      else if (o.state === "charging") {
        // A limit moved under the charge stops it where it is: a pack never gives charge back.
        const above = s.soc >= o.limit;
        if (!above) s.soc = Math.min(o.limit, s.soc + (power / o.capacityKwh) * (dt / 1000) * (o.timeScale / 3600) * 100);
        if (s.soc >= o.limit) go("full", above ? "Limit lowered; finished at" : "Charged to");
      }
      // Packets: pace follows power; under reduced motion they stand still to show the direction.
      const frontX = INNER.x + (INNER.w * s.soc) / 100;
      const route = CABLE_LEN + Math.max(0, frontX - CABLE.p3.x);
      if (!o.reduced) {
        const before = s.phase;
        s.phase += (dt / 1000) * (0.12 + 0.5 * (power / o.peakKw));
        if (Math.floor(before * PACKETS) !== Math.floor(s.phase * PACKETS) && power > 1) s.landed = 1;
      }
      s.landed *= Math.exp(-dt / 160);
      for (let i = 0; i < PACKETS; i++) {
        const u = (((o.reduced ? 0.5 : s.phase) + i / PACKETS) % 1 + 1) % 1;
        // Ease out of the charger, glide, slow as they meet the front.
        const eased = u < 0.5 ? u * (0.9 + 0.2 * u) : 1 - (1 - u) * (1 - u) * 1.9 - (1 - u) * 0.05;
        const p = routePoint(clamp(eased, 0, 1) * route);
        const fade = Math.min(1, u / 0.08, (1 - u) / 0.1);
        const node = packets.current[i];
        put(node, "cx", p.x.toFixed(1));
        put(node, "cy", p.y.toFixed(1));
        put(node, "opacity", (s.avail * fade).toFixed(2));
      }
      // Pack, curve and numbers.
      const r = el.current;
      put(r.fill, "width", ((INNER.w * s.soc) / 100).toFixed(1));
      put(r.front, "x", (frontX - 3).toFixed(1));
      put(r.front, "opacity", (0.25 + 0.6 * s.landed * s.avail).toFixed(2));
      put(r.travel, "width", ((CURVE_W * s.soc) / 100).toFixed(1));
      put(r.dot, "--su-x", `${s.soc.toFixed(2)}%`);
      put(r.dot, "--su-y", `${(100 - (curve / o.peakKw) * 88 * Math.max(s.avail, 0.02)).toFixed(2)}%`);
      const moving = o.state === "charging" || s.avail > 0 || s.landed > 0.01;
      // Text four times a second under reduced motion, every frame otherwise, and always on the last frame.
      s.tick += dt;
      if (!o.reduced || s.tick > 250 || still || !moving) {
        s.tick = 0;
        const kwh = Math.max(0, ((s.soc - o.startPercent) / 100) * o.capacityKwh);
        put(r.percent, "text", `${Math.floor(s.soc)}`);
        put(r.power, "text", `${o.whole.format(power)} kW`);
        put(r.kwh, "text", `${o.one.format(kwh)} kWh`);
        put(r.cost, "text", o.money.format(kwh * o.pricePerKwh));
        const mins = minutesBetween(s.soc, o.limit, o.capacityKwh, o.peakKw, o.taperFrom);
        put(r.eta, "text", o.state === "full" ? "Reached" : o.state === "stopped" ? "On hold" : mins < 1 ? "Under a minute" : mins < 60 ? `${Math.round(mins)} min` : `${Math.floor(mins / 60)} h ${Math.round(mins % 60)} min`);
      }
      if (moving && !still) s.raf = requestAnimationFrame((t) => frame(t));
      else s.last = 0;
    };
    if (running) s.raf = requestAnimationFrame((t) => frame(t));
    // Held (offscreen, hidden tab, paused): draw the current values once without advancing time.
    else s.raf = requestAnimationFrame((t) => frame(t, true));
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.last = 0;
    };
    // go/sentence read the latest state through refs and setState; restart only on run conditions and state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, state, limit, reduced, percent]);

  // Limit: drag the pack or the pill, keys on the pill.
  const pack = useRef<SVGRectElement>(null);
  const dragging = useRef<number | null>(null);
  const setFromX = (clientX: number) => {
    const r = pack.current?.getBoundingClientRect();
    if (!r) return;
    const inner = { left: r.left + (r.width * 6) / PACK.w, width: (r.width * INNER.w) / PACK.w };
    pickLimit(clamp(Math.round(((clientX - inner.left) / inner.width) * 100), minLimit, 100));
  };
  const pickLimit = (next: number) => {
    setLimit(next);
    setEtaMin(minutesBetween(sim.current.soc, next, capacityKwh, peakKw, taperFrom));
  };
  const commitLimit = (next: number) => {
    callbacks.current.onLimitChange?.(next);
    const soc = sim.current.soc;
    if (state === "full" && next > soc + 0.5) go("charging", "Limit raised; charging from");
    else if (state === "charging" && next <= soc) go("full", "Limit lowered; finished at");
    else setSaid(`Charge limit ${next}%.`);
  };
  const onDown = (e: PointerEvent<Element>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    dragging.current = e.pointerId;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setFromX(e.clientX);
    pill.current?.focus({ preventScroll: true });
  };
  const onMove = (e: PointerEvent<Element>) => {
    if (dragging.current === e.pointerId) setFromX(e.clientX);
  };
  const onUp = (e: PointerEvent<Element>) => {
    if (dragging.current !== e.pointerId) return;
    dragging.current = null;
    commitLimit(limit);
  };
  const pill = useRef<HTMLDivElement>(null);
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
    let next: number | undefined;
    if (step !== undefined) next = limit + (e.shiftKey && Math.abs(step) === 1 ? step * 10 : step);
    if (e.key === "Home") next = minLimit;
    if (e.key === "End") next = 100;
    if (next === undefined) return;
    e.preventDefault();
    next = clamp(next, minLimit, 100);
    if (next === limit) return;
    pickLimit(next);
    commitLimit(next);
  };

  const toggle = () => {
    if (state === "charging") go("stopped", "Paused at");
    else if (state === "stopped") go("charging", "Charging again from");
    else {
      sim.current.soc = percent ?? startPercent;
      sim.current.avail = 0;
      go("charging", "New session from");
    }
  };

  const eta = Math.max(1, Math.round(etaMin));
  const curvePath = useMemo(() => {
    const pts = Array.from({ length: 61 }, (_, i) => {
      const s = (i / 60) * 100;
      return `${((s / 100) * CURVE_W).toFixed(1)} ${(CURVE_H - (curvePower(s, peakKw, taperFrom) / peakKw) * CURVE_H * 0.88).toFixed(1)}`;
    });
    return { line: `M${pts.join("L")}`, area: `M0 ${CURVE_H}L${pts.join("L")}L${CURVE_W} ${CURVE_H}Z` };
  }, [peakKw, taperFrom]);
  const clipId = useId().replace(/:/g, "");
  const stateWord = { charging: "Charging", stopped: "Paused", full: "At limit" }[state];
  const StateIcon = { charging: BatteryCharging, stopped: Pause, full: BatteryFull }[state];

  return (
    <div ref={root} role="group" {...(label ? { "aria-label": label } : { "aria-labelledby": titleId })} data-slot="charge-session" data-state={state} className={cn("w-full max-w-xl rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)} style={style}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={titleId} className="truncate text-sm font-medium">
            {name}
          </h3>
          {place && <p className="truncate text-[12.5px] text-muted-foreground">{place}</p>}
        </div>
        <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-medium", state === "charging" ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" : state === "stopped" ? "bg-amber-500/14 text-amber-800 dark:text-amber-300" : "bg-muted text-foreground")}>
          <StateIcon aria-hidden="true" className="size-3.5" />
          {stateWord}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <p className="text-4xl leading-none font-semibold tracking-tight tabular-nums">
          <span ref={(n) => void (el.current.percent = n)}>{Math.floor(initial)}</span>
          <span className="text-xl font-medium text-muted-foreground">%</span>
        </p>
        <p className="text-[13px] text-muted-foreground tabular-nums">
          <span ref={(n) => void (el.current.power = n)} className="font-medium text-foreground">
            0 kW
          </span>{" "}
          now
        </p>
      </div>

      {/* The scene: charger, cable, pack. Drag across the pack to set the limit. */}
      <div className="relative mt-3 touch-pan-y select-none" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} className="block h-auto w-full cursor-ew-resize overflow-visible" aria-hidden="true">
          {/* Charger post */}
          <rect x="10" y="18" width="42" height="80" rx="10" className="fill-muted stroke-border" strokeWidth="1.5" />
          <rect x="18" y="28" width="26" height="16" rx="4" className="fill-foreground/80" />
          <circle cx="31" cy="56" r="3" className={cn("transition-[fill] duration-(--su-dur)", state === "charging" ? "fill-emerald-500" : "fill-muted-foreground/40")} />
          <rect x="24" y="98" width="14" height="10" rx="2" className="fill-muted-foreground/30" />
          {/* Cable */}
          <path d={CABLE_D} fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-foreground/75" />
          <path d={CABLE_D} fill="none" strokeWidth="2" strokeLinecap="round" className={cn("transition-[stroke] duration-(--su-dur-slow)", state === "charging" ? "stroke-emerald-400/80" : "stroke-foreground/30")} />
          {/* Pack */}
          <rect ref={pack} x={PACK.x} y={PACK.y} width={PACK.w} height={PACK.h} rx={PACK.r} className="fill-background stroke-border" strokeWidth="2" />
          <rect x={PACK.x + PACK.w} y={PACK.y + 22} width="6" height="22" rx="2" className="fill-border" />
          <defs>
            <clipPath id={`${clipId}-pack`}>
              <rect x={INNER.x} y={INNER.y} width={INNER.w} height={INNER.h} rx={PACK.r - 5} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId}-pack)`}>
            <rect x={INNER.x} y={INNER.y} width={INNER.w} height={INNER.h} className="fill-muted" />
            <rect ref={(n) => void (el.current.fill = n)} x={INNER.x} y={INNER.y} width={((INNER.w * initial) / 100).toFixed(1)} height={INNER.h} className="fill-emerald-500" />
            <rect ref={(n) => void (el.current.front = n)} x={INNER.x + (INNER.w * initial) / 100 - 3} y={INNER.y} width="6" height={INNER.h} className="fill-white" opacity="0.25" />
            {/* Cell seams */}
            {Array.from({ length: 9 }, (_, i) => (
              <line key={i} x1={INNER.x + ((i + 1) * INNER.w) / 10} x2={INNER.x + ((i + 1) * INNER.w) / 10} y1={INNER.y} y2={INNER.y + INNER.h} strokeWidth="1.5" className="stroke-background/70" />
            ))}
            {/* Above the limit: hatched, it will not be filled. */}
            <rect x={INNER.x + (INNER.w * limit) / 100} y={INNER.y} width={(INNER.w * (100 - limit)) / 100} height={INNER.h} className="fill-foreground/[0.07]" />
          </g>
          <line x1={INNER.x + (INNER.w * limit) / 100} x2={INNER.x + (INNER.w * limit) / 100} y1={PACK.y - 4} y2={PACK.y + PACK.h + 4} strokeWidth="2" className="stroke-foreground" />
          {/* Packets */}
          {Array.from({ length: PACKETS }, (_, i) => (
            <circle key={i} ref={(n) => void (packets.current[i] = n)} r="2.6" cx={CABLE.p0.x} cy={CABLE.p0.y} opacity="0" className="fill-emerald-300" />
          ))}
        </svg>
        {/* The limit pill: a real slider, HTML so its text and 44px target keep their size. */}
        <div
          ref={pill}
          role="slider"
          tabIndex={0}
          aria-label="Charge limit"
          aria-valuemin={minLimit}
          aria-valuemax={100}
          aria-valuenow={limit}
          aria-valuetext={`${limit}%${state === "charging" ? `, about ${eta} minutes to go` : ""}`}
          aria-describedby={hintId}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            e.stopPropagation();
            onDown(e);
          }}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          className={cn("absolute grid h-11 min-w-11 -translate-x-1/2 cursor-ew-resize touch-none place-items-center rounded-full", focusRing)}
          style={{ left: `${((INNER.x + (INNER.w * limit) / 100) / SCENE_W) * 100}%`, top: `${((PACK.y + PACK.h - 2) / SCENE_H) * 100}%` }}
        >
          <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[12px] font-medium tabular-nums shadow-xs">{limit}%</span>
        </div>
      </div>

      <dl className="mt-9 grid grid-cols-3 gap-2 text-left">
        {[
          { term: `To ${limit}%`, key: "eta" },
          { term: "Added", key: "kwh" },
          { term: "Cost", key: "cost" },
        ].map((s) => (
          <div key={s.key} className="min-w-0 rounded-lg bg-muted/50 px-2.5 py-2">
            <dt className="truncate text-[12px] text-muted-foreground">{s.term}</dt>
            <dd ref={(n) => void (el.current[s.key] = n)} className="truncate text-sm font-medium tabular-nums">
              &nbsp;
            </dd>
          </div>
        ))}
      </dl>

      {/* The charge curve: power by charge, the travelled part filled, the live point riding it. */}
      <div className="mt-4">
        <div className="flex items-baseline justify-between text-[12px] text-muted-foreground">
          <span>Power by charge</span>
          <span className="tabular-nums">peak {whole.format(peakKw)} kW</span>
        </div>
        <div className="relative mt-1.5 h-20" aria-hidden="true">
          <svg viewBox={`0 0 ${CURVE_W} ${CURVE_H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <defs>
              <clipPath id={`${clipId}-travel`}>
                <rect ref={(n) => void (el.current.travel = n)} x="0" y="0" width={((CURVE_W * initial) / 100).toFixed(1)} height={CURVE_H} />
              </clipPath>
            </defs>
            <path d={curvePath.area} className="fill-muted/60" />
            <path d={curvePath.area} clipPath={`url(#${clipId}-travel)`} className="fill-emerald-500/20" />
            <path d={curvePath.line} fill="none" strokeWidth="1.5" vectorEffect="non-scaling-stroke" className="stroke-muted-foreground/60" />
            <path d={curvePath.line} fill="none" strokeWidth="2" vectorEffect="non-scaling-stroke" clipPath={`url(#${clipId}-travel)`} className="stroke-emerald-500" />
            <line x1={(CURVE_W * limit) / 100} x2={(CURVE_W * limit) / 100} y1="0" y2={CURVE_H} strokeDasharray="3 3" strokeWidth="1" vectorEffect="non-scaling-stroke" className="stroke-foreground/50" />
          </svg>
          <span ref={(n) => void (el.current.dot = n)} className="absolute top-(--su-y) left-(--su-x) size-2.5 -translate-1/2 rounded-full border-2 border-card bg-emerald-500 shadow-xs" style={{ ["--su-x" as string]: `${initial}%`, ["--su-y" as string]: "100%" }} />
        </div>
        {/* The taper mark sits under the point where the curve starts to fall. */}
        <div className="relative mt-1 h-4 text-[11.5px] leading-4 text-muted-foreground tabular-nums">
          <span className="absolute left-0">0%</span>
          {taperFrom > 12 && taperFrom < 88 && (
            <span className="absolute -translate-x-1/2" style={{ left: `${taperFrom}%` }}>
              {taperFrom}%
            </span>
          )}
          <span className="absolute right-0">100%</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <p id={hintId} className="min-w-0 flex-1 text-[12.5px] text-muted-foreground">
          Slide along the battery to change where charging stops, or use the arrow keys on the limit.
        </p>
        <button type="button" onClick={toggle} className={buttonClass(state === "stopped" ? "primary" : "secondary", "md", false, "grid max-[26rem]:w-full")}>
          {/* All three labels share one cell, so the button keeps one width. */}
          {(
            [
              ["charging", Square, "Stop"],
              ["stopped", Play, "Resume"],
              ["full", RotateCcw, "New session"],
            ] as const
          ).map(([k, Icon, text]) => (
            <span key={k} aria-hidden={k !== state} className={cn("col-start-1 row-start-1 inline-flex items-center justify-center gap-2", k === state ? "visible" : "invisible")}>
              <Icon aria-hidden="true" />
              {text}
            </span>
          ))}
        </button>
      </div>
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}

export default ChargeSession;
