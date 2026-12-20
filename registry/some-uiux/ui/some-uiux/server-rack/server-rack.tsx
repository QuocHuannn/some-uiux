"use client";

/**
 * ServerRack: a rack you can open. You hand it hosts with a status and recent samples (`metrics`); it renders one
 * faceplate per host (health LED, load-paced activity LEDs, a readout) and, for the open host, a lid display that
 * charts those samples. Opening works by press, keyboard or pulling the faceplate. `onRestart` adds power keys whose
 * stop, power-off and self-test sequence lasts as long as your promise is pending.
 *
 * Nothing is simulated in here: the charts move only when your data does (one appended sample = one step).
 */

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { CircleCheck, OctagonAlert, Power, RotateCw, TriangleAlert } from "lucide-react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { TickNumber, useChangeCount } from "@/lib/some-uiux/motion";
import { decideRelease, releaseVelocity, rubberBand, stepSpring, type SpringConfig } from "@/lib/some-uiux/motion-utils";
import { SERIES_COLORS } from "../chart/chart-utils";

export type ServerRackKind = "server" | "switch" | "storage";
export type ServerRackStatus = "online" | "warning" | "offline";

export interface ServerRackMetric {
  /** Short name on the lid, such as "CPU" or "Temp". */
  label: string;
  /**
   * Recent samples, oldest first. Append the newest and drop the oldest and the chart scrolls one step. The lid draws
   * the newest 240; values that are not finite numbers (NaN, Infinity) are skipped.
   */
  values: readonly number[];
  /** Top of the chart. Defaults to a little above the highest sample. */
  max?: number;
  /** Written after the number, such as "%" or " Gb/s". */
  unit?: string;
  /** Formats the latest value. Defaults to whole numbers from 10 up and one decimal below. */
  format?: (value: number) => string;
}

export interface ServerRackUnit {
  id: string;
  /** Hostname on the faceplate; long names truncate, so keep it near ten characters. */
  name: string;
  /** What the host does, under the name. */
  role?: string;
  /** Faceplate: vents, a row of ports, or drive bays. Default "server". */
  kind?: ServerRackKind;
  /** Height in rack units. Default 1. */
  size?: 1 | 2;
  /** Reported state. Default "online". */
  status?: ServerRackStatus;
  /** Lid headline for a "warning" or "offline" unit: what is wrong. */
  issue?: string;
  /** Lid headline for an "online" unit, such as its uptime. */
  detail?: string;
  /** Up to three histories for the lid charts. The first one also feeds the faceplate readout. */
  metrics?: readonly ServerRackMetric[];
  /** Activity from 0 to 1 for the blink rate. Defaults to the first metric's latest value against its max. */
  load?: number;
  /** Text in the faceplate readout. Defaults to the first metric's latest value. */
  readout?: string;
}

export interface ServerRackProps {
  /** Units in mounting order, topmost first. */
  units: readonly ServerRackUnit[];
  title?: string;
  /** A second line under the title, such as the site. */
  subtitle?: string;
  /** The unit that is out, when the parent owns that state; onOpenChange reports requests to change it. */
  openId?: string | null;
  /** The unit that slides out once the rack first comes into view (uncontrolled). */
  defaultOpenId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /**
   * Your restart call. When set, every unit gets a power key and a Restart button on its lid. The restart plays while
   * the returned promise runs; a rejection shows its message on the lid. The rack never changes a unit's status
   * itself: report the recovered status from your data.
   */
  onRestart?: (unit: ServerRackUnit) => Promise<unknown> | void;
  /** Shortest time a restart takes on screen, in ms, however fast the call returns. Default 1800. */
  restartMs?: number;
  /** Stops the LED blinking only; opening, dragging and restarting are unaffected. */
  paused?: boolean;
  /** LED, readout and lid chart colour (any CSS colour). Default SERIES_COLORS[0]. */
  accent?: string;
  /** Status changes and restarts are read out through a polite status line. Default true; turn off when several racks share a page. */
  announce?: boolean;
  /** Name read by screen readers; the title when left out. */
  label?: string;
  className?: string;
}

type Phase = "stop" | "off" | "test" | "up" | "failed";
type View = ServerRackStatus | Phase;
interface Cycle {
  phase: Phase;
  error?: string;
  /** The reported status when the restart failed; a different status from props clears the failure. */
  statusAt?: ServerRackStatus;
}
interface Drawer {
  x: number;
  v: number;
  target: number;
  drag: boolean;
}
interface UnitEls {
  li: HTMLElement;
  face: HTMLElement | null;
  lidWrap: HTMLElement | null;
  lidBody: HTMLElement | null;
  rails: HTMLElement | null;
  shadow: HTMLElement | null;
  scrim: HTMLElement | null;
  latch: HTMLElement | null;
}

const STOP_MS = 650;
const OFF_MS = 550;
const UP_MS = 1000;
/** Spring target beyond the end stop, in px: the clamp at the stop then turns leftover speed into a knock. */
const OVERSHOOT = 10;
/** Newest samples a lid chart draws; more than this is wider than the chart has pixels. */
const MAX_SAMPLES = 240;
const DRAWER: SpringConfig = { stiffness: 420, damping: 30 };
const BUMP: SpringConfig = { stiffness: 700, damping: 20 };
/** Seconds per blink cycle, quiet to busy. */
const BLINK = [2.8, 1.8, 1.1, 0.66];
const busy = (v: View) => v === "stop" || v === "off" || v === "test";
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const formatDefault = (v: number) => String(Math.abs(v) >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
/** The newest MAX_SAMPLES values that are finite numbers, oldest first. */
function samplesOf(values: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = Math.max(0, values.length - MAX_SAMPLES); i < values.length; i++) {
    const v = values[i];
    if (v !== undefined && Number.isFinite(v)) out.push(v);
  }
  return out;
}
const latest = (s: readonly number[]) => (s.length ? s[s.length - 1] : undefined);
const topOf = (m: ServerRackMetric, s: readonly number[]) => (m.max !== undefined && m.max > 0 ? m.max : s.reduce((a, b) => Math.max(a, b), 0) * 1.15 || 1);
const show = (m: ServerRackMetric, v: number) => `${(m.format ?? formatDefault)(v)}${m.unit ?? ""}`;

function loadOf(u: ServerRackUnit): number {
  if (u.load !== undefined && Number.isFinite(u.load)) return clamp01(u.load);
  const m = u.metrics?.[0];
  if (!m) return 0.3;
  const s = samplesOf(m.values);
  const v = latest(s);
  return v !== undefined ? clamp01(v / topOf(m, s)) : 0.3;
}

const STATUS_WORD: Record<View, string> = {
  online: "online",
  warning: "warning",
  offline: "offline",
  stop: "restarting",
  off: "restarting",
  test: "restarting",
  up: "online",
  failed: "restart failed",
};
const READOUT_WORD: Partial<Record<View, string>> = { warning: "WARN", offline: "DOWN", stop: "STOP", off: "OFF", test: "TEST", up: "UP", failed: "FAIL" };
const READOUT_TONE: Partial<Record<View, string>> = {
  warning: "text-[#fbbf24]",
  offline: "text-[#f87171]",
  failed: "text-[#f87171]",
  stop: "text-[#cbd5e1]",
  off: "text-[#94a3b8]",
  test: "text-[#cbd5e1]",
  up: "text-[#6ee7b7]",
};

/** Materials. The frame and the lid display are dark in both themes, like the real thing; the metal follows the theme. */
const CSS = `
[data-su-rack] {
  --su-rack-frame: #1c1e22; --su-rack-post: #2b2e33; --su-rack-hole: #0d0e10;
  --su-rack-metal-a: #f3f4f6; --su-rack-metal-b: #d7dade; --su-rack-metal-c: #c3c8cd; --su-rack-metal-d: #aeb3b9;
  --su-rack-grain: rgb(0 0 0 / 0.045); --su-rack-hi: rgb(255 255 255 / 0.75); --su-rack-edge: rgb(0 0 0 / 0.22);
  --su-rack-ink: #202327; --su-rack-ink-2: #474c52; --su-rack-slot: rgb(20 22 26 / 0.62); --su-rack-port: #23262b;
  --su-rack-key: #e9ebee; --su-rack-sheen: rgb(255 255 255 / 0.55);
}
.dark [data-su-rack] {
  --su-rack-frame: #0c0d0f; --su-rack-post: #1a1c20; --su-rack-hole: #050506;
  --su-rack-metal-a: #61666d; --su-rack-metal-b: #474b52; --su-rack-metal-c: #3c4046; --su-rack-metal-d: #31353a;
  --su-rack-grain: rgb(255 255 255 / 0.035); --su-rack-hi: rgb(255 255 255 / 0.16); --su-rack-edge: rgb(0 0 0 / 0.5);
  --su-rack-ink: #eef0f2; --su-rack-ink-2: #b9bec4; --su-rack-slot: rgb(5 6 8 / 0.7); --su-rack-port: #16181b;
  --su-rack-key: #50555c; --su-rack-sheen: rgb(255 255 255 / 0.14);
}
[data-su-rack] [data-part="metal"] {
  background:
    repeating-linear-gradient(90deg, var(--su-rack-grain) 0 1px, transparent 1px 3px),
    linear-gradient(180deg, var(--su-rack-metal-a), var(--su-rack-metal-b) 12%, var(--su-rack-metal-c) 62%, var(--su-rack-metal-d));
  box-shadow: inset 0 1px 0 var(--su-rack-hi), inset 0 -1px 0 var(--su-rack-edge), 0 1px 1px rgb(0 0 0 / 0.35);
}
[data-su-rack][data-live="false"] *, [data-su-rack][data-live="false"] *::before { animation-play-state: paused !important; }
`;

/** Tracks whether the rack is near the viewport and the tab is visible. */
function useOnScreen(ref: React.RefObject<Element | null>) {
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return setInView(true);
    const io = new IntersectionObserver((entries) => setInView(entries.some((e) => e.isIntersecting)), { rootMargin: "80px" });
    io.observe(el);
    const vis = () => setVisible(document.visibilityState !== "hidden");
    vis();
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, [ref]);
  return { inView, visible };
}

function useReduced() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof matchMedia !== "function") return;
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/**
 * Drawer physics. Each unit has a spring clamped between closed (0) and open (lid height); a fast arrival at the open
 * clamp feeds a separate spring that jolts the whole rack, and the rack is raised when an open drawer would leave the
 * stage. Frames are requested only while a spring is unsettled or a drag is held, time steps are capped at 64ms (a
 * hidden tab does not jump), and geometry comes from `measure`, so a frame only writes styles.
 */
class RackMotion {
  private drawers = new Map<string, Drawer>();
  private els = new Map<string, UnitEls>();
  private geo = { lid: 140, stageH: 0, bottoms: new Map<string, number>() };
  private bump = { x: 0, v: 0 };
  private raf = 0;
  private last = 0;
  private glided = false;
  private stage: HTMLElement | null = null;
  private rack: HTMLElement | null = null;

  get lid() {
    return this.geo.lid;
  }

  drawer(id: string): Drawer {
    let d = this.drawers.get(id);
    if (!d) {
      d = { x: 0, v: 0, target: 0, drag: false };
      this.drawers.set(id, d);
    }
    return d;
  }

  lidOf(id: string) {
    return this.els.get(id)?.lidWrap ?? null;
  }

  measure(stage: HTMLElement | null, rack: HTMLElement | null) {
    if (!stage || !rack) return;
    this.stage = stage;
    this.rack = rack;
    const map = new Map<string, UnitEls>();
    const bottoms = new Map<string, number>();
    let lid = this.geo.lid;
    rack.querySelectorAll<HTMLElement>("[data-unit]").forEach((li) => {
      const id = li.dataset.unit ?? "";
      const q = (p: string) => li.querySelector<HTMLElement>(`[data-part="${p}"]`);
      const lidWrap = q("lid");
      map.set(id, { li, face: q("face"), lidWrap, lidBody: q("lid-body"), rails: q("rails"), shadow: q("shadow"), scrim: q("scrim"), latch: q("latch") });
      const list = li.offsetParent === rack ? 0 : ((li.offsetParent as HTMLElement | null)?.offsetTop ?? 0);
      bottoms.set(id, list + li.offsetTop + li.offsetHeight);
      if (lidWrap) lid = lidWrap.offsetHeight || lid;
    });
    this.els = map;
    this.geo = { lid, stageH: stage.clientHeight, bottoms };
    for (const id of [...this.drawers.keys()]) if (!map.has(id)) this.drawers.delete(id);
    for (const d of this.drawers.values()) {
      if (d.drag || d.target <= 0) continue;
      if (d.x === d.target) d.x = lid;
      d.target = lid;
    }
    this.write();
  }

  /** Aim every drawer at the open state; with reduced motion they land at once. */
  sync(ids: string[], open: string | null, reduced: boolean) {
    for (const id of ids) {
      const d = this.drawer(id);
      if (d.drag) continue;
      d.target = id === open ? this.geo.lid : 0;
      if (reduced) {
        d.x = d.target;
        d.v = 0;
      }
    }
    this.write();
    if (!reduced) this.kick();
  }

  /** A drag took hold of `id`: it follows the hand and every other drawer heads home. */
  grab(id: string, reduced: boolean) {
    this.drawer(id).drag = true;
    for (const [other, o] of this.drawers) {
      if (other === id) continue;
      o.target = 0;
      if (reduced) {
        o.x = 0;
        o.v = 0;
      }
    }
  }

  /** Place a held drawer at `raw` px out, resisting past both stops. */
  hold(id: string, raw: number) {
    const d = this.drawer(id);
    const lid = this.geo.lid;
    d.x = raw < 0 ? -rubberBand(-raw, 8) : raw > lid ? lid + rubberBand(raw - lid, 26) : raw;
    d.v = 0;
    this.write();
    this.kick();
  }

  /** Let go: `velocity` (px per s, from the last pointer samples) becomes the spring's initial speed. */
  release(id: string, open: boolean, velocity: number, reduced: boolean) {
    const d = this.drawer(id);
    d.drag = false;
    d.target = open ? this.geo.lid : 0;
    d.v = reduced ? 0 : velocity;
    if (reduced) d.x = d.target;
    this.write();
    this.kick();
  }

  kick() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private tick = (now: number) => {
    const dt = Math.min(64, now - this.last);
    this.last = now;
    const lid = this.geo.lid;
    let moving = false;
    for (const [id, d] of this.drawers) {
      if (d.drag) {
        moving = true;
        continue;
      }
      if (d.x === d.target && d.v === 0) continue;
      const s = stepSpring({ x: d.x, v: d.v }, d.target > 0 ? d.target + OVERSHOOT : -OVERSHOOT, dt, DRAWER);
      d.x = s.x;
      d.v = s.v;
      if (d.x > lid) {
        d.x = lid;
        if (d.v > 0) {
          if (d.v > 260) {
            this.bump.v += d.v * 0.03;
            this.els.get(id)?.latch?.animate?.([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 360, easing: "ease-out" });
          }
          d.v = -d.v * 0.3;
        }
      }
      if (d.x < 0) {
        d.x = 0;
        if (d.v < 0) d.v = -d.v * 0.2;
      }
      if (Math.abs(d.x - d.target) < 0.6 && Math.abs(d.v) < 45) {
        d.x = d.target;
        d.v = 0;
      } else moving = true;
    }
    const b = this.bump;
    if (b.x !== 0 || b.v !== 0) {
      const s = stepSpring(b, 0, dt, BUMP);
      const rest = Math.abs(s.x) < 0.05 && Math.abs(s.v) < 1;
      b.x = rest ? 0 : s.x;
      b.v = rest ? 0 : s.v;
      if (!rest) moving = true;
    }
    this.write();
    this.raf = moving ? requestAnimationFrame(this.tick) : 0;
  };

  write() {
    const g = this.geo;
    let shift = 0;
    let top: string | null = null;
    let topQ = 0;
    for (const [id, d] of this.drawers) {
      const q = d.x / g.lid;
      if (q > topQ) {
        topQ = q;
        top = id;
      }
      if (d.x > 0) shift = Math.max(shift, (g.bottoms.get(id) ?? 0) + d.x - g.stageH + 4);
    }
    for (const [id, e] of this.els) {
      const x = this.drawers.get(id)?.x ?? 0;
      const q = Math.max(0, x / g.lid);
      if (e.face) e.face.style.transform = x ? `translate3d(0,${x.toFixed(2)}px,0) scale(${(1 + 0.012 * q).toFixed(4)})` : "";
      if (e.lidWrap) e.lidWrap.style.visibility = x > 0.5 ? "visible" : "hidden";
      if (e.lidBody) e.lidBody.style.transform = `translate3d(0,${(x - g.lid).toFixed(2)}px,0)`;
      if (e.rails) e.rails.style.transform = `translate3d(0,${((x - g.lid) / 2).toFixed(2)}px,0)`;
      if (e.shadow) e.shadow.style.opacity = (q * 0.6).toFixed(3);
      if (e.scrim) e.scrim.style.opacity = id === top ? "0" : (topQ * 0.42).toFixed(3);
      e.li.style.zIndex = x > 0.5 ? "20" : "";
    }
    if (this.rack) this.rack.style.transform = shift > 0.5 || this.bump.x ? `translate3d(0,${(this.bump.x - shift).toFixed(2)}px,0)` : "";
    const glide = shift > 1;
    if (glide !== this.glided && this.stage) {
      this.glided = glide;
      this.stage.dataset.glide = String(glide);
    }
  }
}

export function ServerRack({
  units,
  title,
  subtitle,
  openId,
  defaultOpenId = null,
  onOpenChange,
  onRestart,
  restartMs = 1800,
  paused = false,
  accent,
  announce: speak = true,
  label,
  className,
}: ServerRackProps) {
  const uid = useId();
  const titleId = `${uid}-title`;
  const hintId = `${uid}-hint`;
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const rack = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLParagraphElement>(null);
  const { inView, visible } = useOnScreen(root);
  const reduced = useReduced();

  const [inner, setInner] = useState<string | null>(null);
  const controlled = openId !== undefined;
  const wanted = controlled ? openId : inner;
  const open = wanted != null && units.some((u) => u.id === wanted) ? wanted : null;
  const [syncTick, setSyncTick] = useState(0);
  const [cycles, setCycles] = useState<Record<string, Cycle>>({});

  // Latest values for handlers and timers (written after render, read only in events and effects).
  const latestRef = useRef({ units, open, onOpenChange, onRestart, controlled, cycles, restartMs });
  useEffect(() => {
    latestRef.current = { units, open, onOpenChange, onRestart, controlled, cycles, restartMs };
  });

  const request = useCallback((id: string | null) => {
    const l = latestRef.current;
    if (!l.controlled) setInner(id);
    setSyncTick((t) => t + 1);
    if (id !== l.open) l.onOpenChange?.(id);
  }, []);

  /* ── Drawers: one rAF loop (RackMotion) runs while anything moves and writes transforms straight to the DOM. ── */
  const [motion] = useState(() => new RackMotion());
  useEffect(() => () => motion.stop(), [motion]);

  // Geometry is read here and on resize only; the frame loop works from these numbers.
  const unitsKey = JSON.stringify(units.map((u) => [u.id, u.size ?? 1]));
  useLayoutEffect(() => {
    motion.measure(stage.current, rack.current);
  }, [unitsKey, motion]);

  useEffect(() => {
    const st = stage.current;
    if (!st || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => motion.measure(stage.current, rack.current));
    ro.observe(st);
    return () => ro.disconnect();
  }, [motion]);

  // Point every drawer at the open state. Runs after a request, so a controlled parent that says no wins.
  useEffect(() => {
    motion.sync((JSON.parse(unitsKey) as [string, number][]).map(([id]) => id), open, reduced);
  }, [open, syncTick, unitsKey, reduced, motion]);

  /* ── Intro: the default unit slides out once the rack is first in view, unless the reader got there first. ── */
  const introDone = useRef(defaultOpenId == null || controlled);
  const cancelIntro = () => {
    introDone.current = true;
  };
  useEffect(() => {
    if (introDone.current || !inView) return;
    const t = window.setTimeout(() => {
      if (introDone.current) return;
      introDone.current = true;
      const l = latestRef.current;
      if (l.units.some((u) => u.id === defaultOpenId)) request(defaultOpenId);
    }, 450);
    return () => window.clearTimeout(t);
  }, [inView, defaultOpenId, request]);

  /* ── Focus ── */
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const lastFocus = useRef<{ el: HTMLElement; index: number } | null>(null);
  const prevOpen = useRef<string | null>(open);
  const focusUnit = (id: string | undefined) => {
    if (id) buttons.current.get(id)?.focus();
  };

  // A drawer that closes while focus is on its lid hands focus to its unit, before the lid turns inert.
  useLayoutEffect(() => {
    const was = prevOpen.current;
    prevOpen.current = open;
    if (!was || was === open) return;
    const lid = motion.lidOf(was);
    if (lid && lid.contains(document.activeElement)) buttons.current.get(was)?.focus();
  }, [open, motion]);

  // A focused unit removed by the parent hands focus to the unit now at its place.
  useLayoutEffect(() => {
    const f = lastFocus.current;
    if (!f || f.el.isConnected || (document.activeElement && document.activeElement !== document.body)) return;
    const next = units[Math.min(f.index, units.length - 1)];
    if (next) focusUnit(next.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reacts to the unit list changing shape only
  }, [unitsKey]);

  const onUnitKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const to = e.key === "ArrowDown" ? index + 1 : e.key === "ArrowUp" ? index - 1 : e.key === "Home" ? 0 : e.key === "End" ? units.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    focusUnit(units[Math.max(0, Math.min(units.length - 1, to))]?.id);
  };

  const onRootKey = (e: KeyboardEvent<HTMLDivElement>) => {
    cancelIntro();
    if (e.key !== "Escape" || !open) return;
    e.preventDefault();
    const id = open;
    request(null);
    focusUnit(id);
  };

  /* ── Drag: the drawer tracks the pointer, stretches past either end, and settles where release speed or position says. ── */
  const drag = useRef<{ id: string; pointer: number; startY: number; base: number; moved: boolean; samples: { x: number; t: number }[]; el: HTMLElement; grip: boolean } | null>(null);
  const swallowClick = useRef(false);

  const onDown = (e: ReactPointerEvent<HTMLElement>, id: string, grip: boolean) => {
    cancelIntro();
    swallowClick.current = false;
    if (e.button !== 0) return;
    // A press that never moved may have been released elsewhere without a pointerup here; only a live drag blocks.
    const cur = drag.current;
    if (cur && cur.moved && cur.el.isConnected) return;
    if (e.pointerType === "touch" && !grip && latestRef.current.open !== id) return;
    drag.current = { id, pointer: e.pointerId, startY: e.clientY, base: motion.drawer(id).x, moved: false, samples: [{ x: e.clientY, t: e.timeStamp }], el: e.currentTarget, grip };
  };

  const onMove = (e: ReactPointerEvent<HTMLElement>) => {
    const s = drag.current;
    if (!s || e.pointerId !== s.pointer) return;
    // No button held: the press ended outside the rack (no pointerup reached us), so a hover must not drag.
    if (!(e.buttons & 1)) return onUp(e, true);
    const dy = e.clientY - s.startY;
    if (!s.moved) {
      if (Math.abs(dy) < 5) return;
      s.moved = true;
      s.el.setPointerCapture?.(e.pointerId);
      motion.grab(s.id, reduced);
    }
    s.samples.push({ x: e.clientY, t: e.timeStamp });
    if (s.samples.length > 12) s.samples.shift();
    motion.hold(s.id, s.base + dy);
  };

  const onUp = (e: ReactPointerEvent<HTMLElement>, cancelled = false) => {
    const s = drag.current;
    if (!s || e.pointerId !== s.pointer) return;
    drag.current = null;
    if (!s.moved) {
      if (s.grip && !cancelled) toggle(s.id);
      return;
    }
    swallowClick.current = true;
    const lid = motion.lid;
    const velocity = cancelled ? 0 : releaseVelocity(s.samples, e.timeStamp);
    const dir = decideRelease({ offset: motion.drawer(s.id).x - s.base, velocity, size: lid });
    const willOpen = dir === 0 ? s.base > lid / 2 : dir > 0;
    motion.release(s.id, willOpen, velocity * 1000, reduced);
    request(willOpen ? s.id : null);
  };

  const toggle = (id: string) => request(latestRef.current.open === id ? null : id);

  /* ── Reflection: pointer x shifts a faint band of light along every faceplate. ── */
  const onSheen = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--su-rack-sx", (((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 140).toFixed(1));
  };

  /* ── Restart ── */
  const timers = useRef(new Set<number>());
  const tokens = useRef(new Map<string, number>());
  /** Units with a restart in flight (written synchronously, so a second press in the same frame is refused). */
  const running = useRef(new Set<string>());
  const quiet = useRef(new Set<string>());
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    const t = timers.current;
    return () => {
      mounted.current = false;
      t.forEach((id) => window.clearTimeout(id));
      t.clear();
    };
  }, []);
  const later = (ms: number, fn: () => void) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  };
  const announce = useCallback((text: string) => {
    const el = liveRef.current;
    if (!el) return;
    el.textContent = "";
    window.requestAnimationFrame(() => {
      if (liveRef.current) liveRef.current.textContent = text;
    });
  }, []);
  const setPhase = (id: string, c: Cycle | null) =>
    setCycles((all) => {
      const next = { ...all };
      if (c) next[id] = c;
      else delete next[id];
      return next;
    });

  const restart = (u: ServerRackUnit) => {
    const l = latestRef.current;
    const cur = l.cycles[u.id];
    if (!l.onRestart || running.current.has(u.id) || (cur && cur.phase !== "failed")) return;
    running.current.add(u.id);
    const token = (tokens.current.get(u.id) ?? 0) + 1;
    tokens.current.set(u.id, token);
    const present = () => latestRef.current.units.some((x) => x.id === u.id);
    const alive = () => mounted.current && tokens.current.get(u.id) === token && present();
    quiet.current.add(u.id);
    setPhase(u.id, { phase: "stop" });
    announce(`Restarting ${u.name}.`);
    let result: { ok: boolean; error?: string } | null = null;
    let ready = false;
    const done = () => {
      if (!result || !ready || !mounted.current) return;
      if (!present()) {
        // The parent removed the unit mid-restart: forget it quietly, so a unit that returns with this id can restart.
        running.current.delete(u.id);
        quiet.current.delete(u.id);
        return;
      }
      if (!alive()) return;
      if (result.ok) {
        setPhase(u.id, { phase: "up" });
        const all = latestRef.current.units;
        const others = all.filter((x) => x.id !== u.id && (x.status ?? "online") === "online" && !latestRef.current.cycles[x.id]).length;
        announce(`${u.name} restarted. Hosts online: ${others + 1} of ${all.length}.`);
        later(UP_MS, () => {
          running.current.delete(u.id);
          if (alive()) setPhase(u.id, null);
        });
        later(UP_MS + 1500, () => alive() && quiet.current.delete(u.id));
      } else {
        running.current.delete(u.id);
        quiet.current.delete(u.id);
        setPhase(u.id, { phase: "failed", error: result.error, statusAt: latestRef.current.units.find((x) => x.id === u.id)?.status ?? "online" });
        announce(`${u.name} did not restart${result.error ? `: ${result.error}` : ""}.`);
      }
    };
    later(STOP_MS, () => alive() && setPhase(u.id, { phase: "off" }));
    later(STOP_MS + OFF_MS, () => alive() && setPhase(u.id, { phase: "test" }));
    later(Math.max(l.restartMs, STOP_MS + OFF_MS + 400), () => {
      ready = true;
      done();
    });
    let ret: Promise<unknown> | void;
    try {
      ret = l.onRestart(u);
    } catch (err) {
      ret = Promise.reject(err);
    }
    Promise.resolve(ret).then(
      () => {
        result = { ok: true };
        done();
      },
      (err: unknown) => {
        result = { ok: false, error: err instanceof Error ? err.message : typeof err === "string" ? err : undefined };
        done();
      },
    );
  };

  // Speak when your data changes a unit's status (skipping the first render and the status flip a restart causes).
  const seen = useRef<Map<string, ServerRackStatus> | null>(null);
  useEffect(() => {
    const prev = seen.current;
    seen.current = new Map(units.map((u) => [u.id, u.status ?? "online"]));
    if (!prev) return;
    const lines: string[] = [];
    for (const u of units) {
      const before = prev.get(u.id);
      const now = u.status ?? "online";
      if (!before || before === now || quiet.current.has(u.id)) continue;
      if (now === "warning") lines.push(`${u.name} reports a warning${u.issue ? `: ${u.issue}` : ""}.`);
      else if (now === "offline") lines.push(`${u.name} is offline${u.issue ? `: ${u.issue}` : ""}.`);
      else lines.push(`${u.name} is online again.`);
    }
    if (lines.length) announce(lines.join(" "));
  }, [units, announce]);

  // A failed restart stays until the parent reports a different status for the unit (or it restarts fine).
  useEffect(() => {
    const stale = units.filter((u) => cycles[u.id]?.phase === "failed" && (u.status ?? "online") !== cycles[u.id]?.statusAt).map((u) => u.id);
    const gone = Object.keys(cycles).filter((id) => !units.some((u) => u.id === id));
    if (!stale.length && !gone.length) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reconciles local restart state with new props
    setCycles((all) => {
      const next = { ...all };
      for (const id of [...stale, ...gone]) delete next[id];
      return next;
    });
  }, [units, cycles]);

  /* ── Render ── */
  const viewOf = (u: ServerRackUnit): View => cycles[u.id]?.phase ?? u.status ?? "online";
  const views = units.map(viewOf);
  const restarting = units.filter((_, i) => busy(views[i]!));
  const down = views.filter((v) => v === "offline" || v === "failed").length;
  const attention = views.filter((v) => v === "warning" || v === "offline" || v === "failed").length;
  const summary = restarting.length
    ? { tone: "busy" as const, text: `Restarting ${restarting.map((u) => u.name).join(", ")}` }
    : attention
      ? { tone: down ? ("down" as const) : ("warn" as const), text: attention === 1 ? "1 host needs attention" : `${attention} hosts need attention` }
      : { tone: "ok" as const, text: units.length === 1 ? "Online" : `All ${units.length} online` };
  const pops = useChangeCount(summary.text);
  const totalU = units.reduce((n, u) => n + (u.size ?? 1), 0);
  const accentColor = accent ?? SERIES_COLORS[0];
  const live = inView && visible && !paused;
  const restartable = !!onRestart;

  return (
    <div
      ref={root}
      data-su-rack=""
      data-live={live}
      role="group"
      aria-labelledby={label ? undefined : title ? titleId : undefined}
      aria-label={label ?? (title ? undefined : "Server rack")}
      onKeyDown={onRootKey}
      onFocusCapture={cancelIntro}
      style={{ "--su-rack-accent": accentColor, "--su-rack-glow": `color-mix(in oklab, ${accentColor} 42%, white)` } as CSSProperties}
      className={cn("w-full max-w-[640px] rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)}
    >
      <style href="su-server-rack" precedence="default">
        {CSS}
      </style>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          {title && (
            <h3 id={titleId} className="text-[15px] font-semibold leading-tight tracking-[-0.01em]">
              {title}
            </h3>
          )}
          {subtitle && <p className="mt-0.5 text-[13px] text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="ml-auto flex flex-col items-end gap-1">
          <span
            key={pops}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium",
              pops > 0 && "motion-safe:animate-[su-rack-pop_420ms_var(--su-ease-out)]",
              summary.tone === "ok" && "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
              summary.tone === "warn" && "bg-amber-500/12 text-amber-700 dark:text-amber-400",
              summary.tone === "down" && "bg-red-500/10 text-red-700 dark:text-red-400",
              summary.tone === "busy" && "bg-muted text-muted-foreground",
            )}
          >
            {summary.tone === "ok" ? (
              <CircleCheck aria-hidden="true" className="size-3.5" />
            ) : summary.tone === "busy" ? (
              <RotateCw aria-hidden="true" className="size-3.5 motion-safe:animate-spin" />
            ) : summary.tone === "down" ? (
              <OctagonAlert aria-hidden="true" className="size-3.5" />
            ) : (
              <TriangleAlert aria-hidden="true" className="size-3.5" />
            )}
            {summary.text}
          </span>
          <span className="font-mono text-[11.5px] tabular-nums text-muted-foreground">
            {totalU}U · {units.length === 1 ? "1 host" : `${units.length} hosts`}
          </span>
        </div>
      </div>

      <div
        ref={stage}
        data-glide="false"
        onPointerMove={onSheen}
        className="@container relative mt-4 overflow-clip rounded-[12px] bg-(--su-rack-frame) [--u:clamp(30px,7.2cqw,44px)] [--ear:clamp(13px,3.1cqw,19px)] [--lid:max(132px,calc(var(--u)*3.7))] data-[glide=true]:[mask-image:linear-gradient(to_bottom,transparent,#000_28px)]"
      >
        <div ref={rack} className="relative rounded-[12px] bg-(--su-rack-frame) px-[clamp(8px,2.4cqw,14px)] pt-[clamp(10px,2.6cqw,16px)] pb-[clamp(18px,4.4cqw,26px)] shadow-[inset_0_1px_0_rgb(255_255_255/0.07),inset_0_0_0_1px_rgb(255_255_255/0.04)]">
          {/* Mounting posts with their square holes, behind the ears. */}
          {(["left", "right"] as const).map((side) => (
            <span
              key={side}
              aria-hidden="true"
              className={cn(
                "absolute inset-y-[clamp(8px,2cqw,12px)] w-[calc(var(--ear)+2px)] rounded-[2px] bg-(--su-rack-post)",
                "[background-image:repeating-linear-gradient(180deg,transparent_0_5px,var(--su-rack-hole)_5px_8px,transparent_8px_calc(var(--u)/3))] [background-size:5px_100%] [background-repeat:no-repeat] [background-position:center]",
                side === "left" ? "left-[clamp(7px,2.2cqw,13px)]" : "right-[clamp(7px,2.2cqw,13px)]",
              )}
            />
          ))}
          <ul className="relative flex flex-col gap-[2px]" aria-label={title ? `${title} units` : "Units"}>
            {units.map((u, i) => (
              <RackUnit
                key={u.id}
                unit={u}
                index={i}
                view={views[i]!}
                error={cycles[u.id]?.error}
                isOpen={open === u.id}
                covered={open != null && i > units.findIndex((x) => x.id === open)}
                onClose={() => request(null)}
                hintId={hintId}
                uid={uid}
                reduced={reduced}
                restartable={restartable}
                buttonRef={(el) => {
                  if (el) buttons.current.set(u.id, el);
                  else buttons.current.delete(u.id);
                }}
                onClick={() => {
                  if (swallowClick.current) {
                    swallowClick.current = false;
                    return;
                  }
                  toggle(u.id);
                }}
                onFocus={(el) => {
                  lastFocus.current = { el, index: i };
                  if (latestRef.current.open && latestRef.current.open !== u.id && !drag.current) request(null);
                }}
                onKey={(e) => onUnitKey(e, i)}
                onDown={(e, grip) => onDown(e, u.id, grip)}
                onMove={onMove}
                onUp={onUp}
                onRestart={() => restart(u)}
              />
            ))}
          </ul>
        </div>
      </div>

      <p id={hintId} className="mt-3 text-[12.5px] leading-snug text-muted-foreground">
        Each host keeps its recent numbers on its lid: press the host, or drag its faceplate down, to open it.
        {restartable ? " The power key, or Restart on the lid, reboots it." : ""}
      </p>
      {speak && <p ref={liveRef} role="status" aria-live="polite" className="sr-only" />}
    </div>
  );
}

/* ── One unit: faceplate, the lid behind it, and the parts the loop moves. ── */

interface RackUnitProps {
  unit: ServerRackUnit;
  index: number;
  view: View;
  error?: string;
  isOpen: boolean;
  /** Below the open drawer: its faceplate is mostly hidden, so a press on it closes the drawer instead. */
  covered: boolean;
  onClose: () => void;
  hintId: string;
  uid: string;
  reduced: boolean;
  restartable: boolean;
  buttonRef: (el: HTMLButtonElement | null) => void;
  onClick: () => void;
  onFocus: (el: HTMLButtonElement) => void;
  onKey: (e: KeyboardEvent<HTMLButtonElement>) => void;
  onDown: (e: ReactPointerEvent<HTMLElement>, grip: boolean) => void;
  onMove: (e: ReactPointerEvent<HTMLElement>) => void;
  onUp: (e: ReactPointerEvent<HTMLElement>, cancelled?: boolean) => void;
  onRestart: () => void;
}

function RackUnit({ unit: u, index, view, error, isOpen, covered, onClose, hintId, uid, reduced, restartable, buttonRef, onClick, onFocus, onKey, onDown, onMove, onUp, onRestart }: RackUnitProps) {
  const size = u.size ?? 1;
  const kind = u.kind ?? "server";
  const lidId = `${uid}-lid-${index}`;
  const m0 = u.metrics?.[0];
  const v0 = m0 ? latest(samplesOf(m0.values)) : undefined;
  const cycling = busy(view);
  const off = view === "offline" || view === "off" || view === "stop";
  const rate = view === "test" ? 0.24 : BLINK[Math.min(3, Math.floor(loadOf(u) * 4))]!;
  const readout = READOUT_WORD[view] ?? u.readout ?? (m0 && v0 != null ? show(m0, v0) : "—");
  const role = u.role ? `, ${u.role}` : "";
  const pointer = {
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => onDown(e, false),
    onPointerMove: onMove,
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => onUp(e),
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => onUp(e, true),
    // Capture lost without a pointerup (window blur, a system dialog): settle the drawer instead of holding it forever.
    onLostPointerCapture: (e: ReactPointerEvent<HTMLElement>) => onUp(e, true),
  };
  const grip = { ...pointer, onPointerDown: (e: ReactPointerEvent<HTMLElement>) => onDown(e, true) };

  return (
    <li
      data-unit={u.id}
      data-view={view}
      className="relative"
      style={{ height: `calc(var(--u) * ${size} + ${(size - 1) * 2}px)`, "--su-rack-rate": `${rate}s` } as CSSProperties}
    >
      {/* Dims this unit while another one is out. */}
      <span data-part="scrim" aria-hidden="true" onClick={covered ? onClose : undefined} className={cn("absolute inset-0 z-[3] rounded-[3px] bg-black opacity-0", covered ? "pointer-events-auto" : "pointer-events-none")} />

      <div data-part="face" className={cn("absolute inset-0 z-[2] origin-top", covered && "pointer-events-none [&_*]:pointer-events-none!")}>
        <span data-part="shadow" aria-hidden="true" className="pointer-events-none absolute inset-x-1 top-full h-5 bg-[linear-gradient(180deg,rgb(0_0_0/0.55),transparent)] opacity-0 blur-[3px]" />
        <div className="group/face relative h-full">
          <div data-part="metal" className="absolute inset-0 overflow-hidden rounded-[3px]">
            {/* Pointer light and the recovery sweep. */}
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-[30%] w-[40%] bg-[linear-gradient(90deg,transparent,var(--su-rack-sheen),transparent)] opacity-70 transition-transform duration-700 ease-out [transform:translateX(calc(var(--su-rack-sx,0)*1%))] motion-reduce:transition-none"
            />
            {view === "up" && (
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1/3 bg-[linear-gradient(90deg,transparent,rgb(110_231_183/0.55),transparent)] animate-[su-rack-sweep_900ms_ease-out_both] motion-reduce:hidden" />
            )}
          </div>

          <button
            ref={buttonRef}
            type="button"
            aria-label={`${u.name}${role}, ${STATUS_WORD[view]}`}
            aria-expanded={isOpen}
            aria-controls={lidId}
            aria-describedby={hintId}
            onClick={onClick}
            onFocus={(e) => onFocus(e.currentTarget)}
            onKeyDown={onKey}
            {...pointer}
            className={cn("absolute inset-0 cursor-pointer rounded-[3px] outline-none select-none", isOpen ? "touch-none" : "touch-pan-y", focusRing)}
          />

          {/* Visible faceplate: drawn above the button, but only the power key takes the pointer. */}
          <div className="pointer-events-none relative flex h-full items-center gap-[clamp(6px,1.6cqw,10px)] transition-transform duration-200 ease-out group-has-[button:focus-visible]/face:-translate-y-px">
            <Ear side="left" handlers={grip} size={size} />
            {restartable ? (
              <button
                type="button"
                aria-label={`Restart ${u.name}`}
                aria-disabled={cycling || view === "up" || undefined}
                onClick={() => !(cycling || view === "up") && onRestart()}
                onFocus={(e) => onFocus(e.currentTarget)}
                onPointerDown={(e) => e.stopPropagation()}
                className={cn(
                  "pointer-events-auto relative grid size-[clamp(20px,calc(var(--u)*0.56),26px)] shrink-0 place-items-center rounded-full bg-(--su-rack-key) text-(--su-rack-ink-2)",
                  "shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_0_0_1.5px_rgb(0_0_0/0.18),0_1px_2px_rgb(0_0_0/0.3)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_0_0_1.5px_rgb(0_0_0/0.5),0_1px_2px_rgb(0_0_0/0.5)]",
                  "transition-transform duration-150 enabled:active:scale-95 aria-disabled:cursor-default",
                  focusRing,
                )}
              >
                <Power aria-hidden="true" className="size-[55%]" strokeWidth={2.4} />
                <span
                  aria-hidden="true"
                  className={cn("absolute inset-[-2.5px] rounded-full border-[1.5px] transition-colors duration-300", ringTone(view))}
                />
              </button>
            ) : null}
            <span className="flex shrink-0 gap-[3px]" aria-hidden="true">
              <Led tone={healthTone(view)} pulse={view === "warning" || view === "test"} off={off} bloom={view === "up"} />
              <Led tone="accent" blink={!off && view !== "failed"} off={off || view === "failed"} index={index} />
            </span>
            <span className={cn("min-w-0 shrink leading-tight", size === 2 ? "w-[clamp(64px,22cqw,130px)]" : "w-[clamp(46px,18cqw,118px)]")} aria-hidden="true">
              <span className="block truncate font-mono text-[clamp(10.5px,2.3cqw,13px)] font-semibold text-(--su-rack-ink)">{u.name}</span>
              {u.role && <span className={cn("block truncate text-[clamp(9.5px,1.9cqw,11.5px)] text-(--su-rack-ink-2)", size === 1 && "@max-md:hidden")}>{u.role}</span>}
            </span>
            <Texture kind={kind} size={size} off={off} test={view === "test"} />
            <span
              aria-hidden="true"
              className={cn(
                "block h-[clamp(18px,calc(var(--u)*0.5),24px)] w-max min-w-[clamp(40px,10.5cqw,60px)] max-w-[30cqw] shrink-0 truncate rounded-[3px] bg-[#0b0d10] px-1.5 text-center font-mono leading-[clamp(18px,calc(var(--u)*0.5),24px)] text-[clamp(10px,2.05cqw,12.5px)] tabular-nums shadow-[inset_0_1px_2px_rgb(0_0_0/0.7),0_1px_0_rgb(255_255_255/0.35)] dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.8),0_1px_0_rgb(255_255_255/0.08)]",
                READOUT_TONE[view] ?? "text-(--su-rack-glow)",
                view === "test" && "motion-safe:animate-[su-rack-pulse_600ms_steps(2,end)_infinite]",
              )}
            >
              {readout}
            </span>
            <Ear side="right" handlers={grip} size={size} />
          </div>
          {/* Latch light: flashes when the drawer hits its stop. */}
          <span data-part="latch" aria-hidden="true" className="pointer-events-none absolute left-[calc(var(--ear)-3px)] top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-(--su-rack-glow) opacity-0 shadow-[0_0_6px_var(--su-rack-glow)]" />
        </div>
      </div>

      {/* Lid: the top of the drawer, revealed above the faceplate as it comes out. After the faceplate in tab order. */}
      <div data-part="lid" className="pointer-events-none absolute inset-x-(--ear) top-0 z-[1] h-(--lid) overflow-hidden" style={{ visibility: "hidden" }}>
        <div data-part="rails" aria-hidden="true" className="absolute inset-0">
          <span className="absolute inset-y-0 left-0 w-[3px] rounded-full bg-[linear-gradient(90deg,#9aa0a7,#e3e6e9,#8a9096)] opacity-80" />
          <span className="absolute inset-y-0 right-0 w-[3px] rounded-full bg-[linear-gradient(90deg,#8a9096,#e3e6e9,#9aa0a7)] opacity-80" />
        </div>
        <div
          id={lidId}
          data-part="lid-body"
          role="region"
          aria-label={`Recent metrics for ${u.name}`}
          inert={!isOpen}
          className={cn("absolute inset-x-[5px] top-0 h-full", isOpen && "pointer-events-auto", isOpen && reduced && "animate-[su-rack-fade_180ms_ease-out]")}
        >
          <div data-part="metal" className="flex h-full flex-col rounded-t-[4px] px-[5px] pt-[5px]">
            <Lid unit={u} view={view} error={error} isOpen={isOpen} reduced={reduced} restartable={restartable} onRestart={onRestart} />
          </div>
        </div>
      </div>
    </li>
  );
}

function ringTone(view: View) {
  if (view === "warning") return "border-amber-400/80";
  if (view === "offline" || view === "failed") return "border-red-400/80";
  if (busy(view)) return "border-transparent";
  return "border-emerald-400/60";
}

function healthTone(view: View): "ok" | "warn" | "down" | "dim" | "test" {
  if (view === "warning") return "warn";
  if (view === "offline" || view === "failed") return "down";
  if (view === "test") return "test";
  if (view === "stop" || view === "off") return "dim";
  return "ok";
}

const LED_COLOR = { ok: "#34d399", warn: "#fbbf24", down: "#f87171", dim: "#6b7280", test: "#fde68a", accent: "var(--su-rack-glow)" } as const;

function Led({ tone, blink, pulse, off, bloom, index = 0 }: { tone: keyof typeof LED_COLOR; blink?: boolean; pulse?: boolean; off?: boolean; bloom?: boolean; index?: number }) {
  const c = LED_COLOR[tone];
  return (
    <span className="relative size-[clamp(4px,1cqw,6px)]">
      <span
        className={cn(
          "absolute inset-0 rounded-full transition-opacity duration-500",
          off ? "opacity-[0.14]" : "opacity-100",
          blink && "animate-[su-rack-blink_var(--su-rack-rate)_steps(1,end)_infinite] motion-reduce:animate-none",
          pulse && !off && "animate-[su-rack-pulse_1.3s_ease-in-out_infinite] motion-reduce:animate-none",
        )}
        style={{ background: c, boxShadow: off ? undefined : `0 0 5px ${c}`, animationDelay: blink ? `${(-index * 0.41) % 3}s` : undefined }}
      />
      {bloom && <span className="absolute inset-0 rounded-full animate-[su-rack-bloom_800ms_ease-out_both] motion-reduce:hidden" style={{ background: c }} />}
    </span>
  );
}

/** Rack ears with thumbscrews. They take the pointer on every input type, so on touch they are where a drag starts. */
function Ear({ side, handlers, size }: { side: "left" | "right"; handlers: Record<string, (e: ReactPointerEvent<HTMLElement>) => void>; size: 1 | 2 }) {
  return (
    <span
      aria-hidden="true"
      {...handlers}
      className={cn(
        "pointer-events-auto relative flex h-full w-(--ear) shrink-0 cursor-grab touch-none flex-col items-center justify-around py-[3px] active:cursor-grabbing",
        side === "left" ? "border-r" : "border-l",
        "border-black/10 dark:border-black/40",
      )}
    >
      {Array.from({ length: size }, (_, i) => (
        <span key={i} className="size-[clamp(5px,1.3cqw,7px)] rounded-full bg-[radial-gradient(circle_at_35%_30%,#f5f6f7,#9097a0_60%,#5d636a)] shadow-[0_0_0_1px_rgb(0_0_0/0.25)]">
          <span className="block h-full w-full rotate-[30deg] bg-[linear-gradient(90deg,transparent_43%,rgb(0_0_0/0.45)_43%_57%,transparent_57%)]" />
        </span>
      ))}
    </span>
  );
}

/** Kind-specific middle of the faceplate. A fixed height with overflow clipped drops the ports or bays a narrow rack has no room for. */
function Texture({ kind, size, off, test }: { kind: ServerRackKind; size: 1 | 2; off: boolean; test: boolean }) {
  if (kind === "switch") {
    return (
      <span aria-hidden="true" className="flex h-[calc(var(--u)*0.56)] min-w-0 flex-1 flex-wrap content-start gap-[2px] overflow-hidden">
        {Array.from({ length: 48 }, (_, i) => {
          const used = (i * 7) % 11 !== 3;
          return (
            <span key={i} className="relative h-[calc((var(--u)*0.56-2px)/2)] w-[clamp(7px,1.7cqw,10px)] rounded-[1.5px] bg-(--su-rack-port) shadow-[inset_0_1px_1px_rgb(0_0_0/0.6)]">
              {used && (
                <span
                  className={cn(
                    "absolute inset-x-[1.5px] top-[1.5px] h-[2px] rounded-full bg-(--su-rack-glow) transition-opacity duration-500",
                    off ? "opacity-0" : "opacity-100 animate-[su-rack-blink_var(--su-rack-rate)_steps(1,end)_infinite] motion-reduce:animate-none",
                    test && "opacity-100",
                  )}
                  style={{ animationDelay: `${-((i * 0.37) % 2.6)}s` }}
                />
              )}
            </span>
          );
        })}
      </span>
    );
  }
  if (kind === "storage") {
    return (
      <span aria-hidden="true" className={cn("flex min-w-0 flex-1 flex-wrap content-start gap-[3px] overflow-hidden", size === 2 ? "h-[calc(var(--u)*1.6)]" : "h-[calc(var(--u)*0.64)]")}>
        {Array.from({ length: 24 }, (_, i) => (
          <span
            key={i}
            className={cn(
              "relative w-[clamp(20px,5.4cqw,32px)] rounded-[2px] bg-(--su-rack-port) shadow-[inset_0_1px_1px_rgb(0_0_0/0.6),0_1px_0_rgb(255_255_255/0.2)]",
              size === 2 ? "h-[calc((var(--u)*1.6-3px)/2)]" : "h-full",
            )}
          >
            <span className="absolute inset-x-[22%] top-1/2 h-px -translate-y-1/2 bg-white/10" />
            <span
              className={cn(
                "absolute left-[3px] top-[3px] size-[3px] rounded-full bg-(--su-rack-glow) transition-opacity duration-500",
                off ? "opacity-0" : "opacity-100 animate-[su-rack-blink_var(--su-rack-rate)_steps(1,end)_infinite] motion-reduce:animate-none",
                test && "opacity-100",
              )}
              style={{ animationDelay: `${-((i * 0.53) % 2.8)}s` }}
            />
          </span>
        ))}
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="flex min-w-0 flex-1 flex-col justify-center gap-[3px]">
      {Array.from({ length: size }, (_, i) => (
        <span
          key={i}
          className="block h-[calc(var(--u)*0.42)] rounded-[2px] bg-[repeating-linear-gradient(90deg,var(--su-rack-slot)_0_2px,transparent_2px_5px)] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)]"
        />
      ))}
    </span>
  );
}

/* ── Lid: headline, Restart, and the metric charts on a dark display. ── */

function Lid({ unit: u, view, error, isOpen, reduced, restartable, onRestart }: { unit: ServerRackUnit; view: View; error?: string; isOpen: boolean; reduced: boolean; restartable: boolean; onRestart: () => void }) {
  const metrics = (u.metrics ?? []).slice(0, 3);
  const cycling = busy(view);
  const headline =
    view === "warning"
      ? u.issue ?? "Reporting a warning"
      : view === "offline"
        ? u.issue ?? "Not reporting"
        : view === "failed"
          ? `Restart failed${error ? `: ${error}` : ""}`
          : view === "stop"
            ? "Draining and stopping"
            : view === "off"
              ? "Power off"
              : view === "test"
                ? "Starting up, self-test"
                : view === "up"
                  ? "Online again"
                  : u.detail ?? "Running normally";
  const icon =
    view === "warning" ? (
      <TriangleAlert className="size-3.5 shrink-0 text-amber-400" aria-hidden="true" />
    ) : view === "offline" || view === "failed" ? (
      <OctagonAlert className="size-3.5 shrink-0 text-red-400" aria-hidden="true" />
    ) : cycling ? (
      <RotateCw className="size-3.5 shrink-0 text-slate-300 motion-safe:animate-spin" aria-hidden="true" />
    ) : (
      <CircleCheck className="size-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
    );

  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-2 rounded-t-[5px] bg-[#0c0e12] px-[clamp(8px,2.2cqw,14px)] pt-[clamp(7px,1.8cqw,11px)] pb-2 text-[#e8eaed] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.07),inset_0_1px_10px_rgb(0_0_0/0.6)]",
        "transition-opacity duration-300",
        isOpen ? "opacity-100" : "opacity-60",
      )}
    >
      <div className="flex min-h-7 items-center justify-between gap-2">
        <p className="flex min-w-0 items-center gap-1.5 text-[12px] leading-snug">
          {icon}
          <span className="line-clamp-2 min-w-0">{headline}</span>
        </p>
        {restartable && (
          <button
            type="button"
            aria-disabled={cycling || view === "up" || undefined}
            onClick={() => !(cycling || view === "up") && onRestart()}
            className={cn(
              "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-2.5 text-[12px] font-medium text-white transition-colors hover:bg-white/[0.12] aria-disabled:cursor-default aria-disabled:opacity-60 aria-disabled:hover:bg-white/[0.06]",
              focusRing,
            )}
          >
            <RotateCw aria-hidden="true" className={cn("size-3.5", cycling && "motion-safe:animate-spin")} />
            Restart
          </button>
        )}
      </div>
      {metrics.length ? (
        <div className={cn("grid min-h-0 flex-1 gap-x-[clamp(8px,2.4cqw,16px)] transition-opacity duration-300", cycling && "opacity-40")} style={{ gridTemplateColumns: `repeat(${metrics.length}, minmax(0, 1fr))` }}>
          {metrics.map((m, i) => (
            <Spark key={`${m.label}-${i}`} metric={m} index={i} isOpen={isOpen} reduced={reduced} />
          ))}
        </div>
      ) : (
        <p className="text-[12px] text-[#9aa1a9]">No metrics reported.</p>
      )}
    </div>
  );
}

/** Lid chart: area and line over the samples. A one-sample shift slides in from the right, and the head value counts. */
function Spark({ metric: m, index, isOpen, reduced }: { metric: ServerRackMetric; index: number; isOpen: boolean; reduced: boolean }) {
  const [prev, setPrev] = useState(m.values);
  const [lead, setLead] = useState<number | null>(null);
  const [shifts, setShifts] = useState(0);
  const values = samplesOf(m.values);
  if (prev !== m.values) {
    const before = samplesOf(prev);
    let shifted = before.length === values.length && values.length > 2;
    for (let i = 0; shifted && i < values.length - 1; i++) shifted = before[i + 1] === values[i];
    setPrev(m.values);
    setLead(shifted ? before[0]! : null);
    if (shifted) setShifts((n) => n + 1);
  }
  const group = useRef<SVGGElement>(null);
  const cover = useRef<HTMLSpanElement>(null);
  const n = values.length;
  const step = n > 1 ? 100 / (n - 1) : 100;

  useEffect(() => {
    if (!shifts || !isOpen || reduced) return;
    const a = group.current?.animate?.([{ transform: `translateX(${step}px)` }, { transform: "translateX(0)" }], { duration: 520, easing: "cubic-bezier(.2,.7,.3,1)" });
    return () => a?.cancel();
  }, [shifts, isOpen, reduced, step]);

  // A cover over each chart shrinks toward its right edge, staggered by chart, when the lid opens.
  useEffect(() => {
    if (!isOpen || reduced) return;
    const a = cover.current?.animate?.([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: 560, delay: 120 + index * 80, easing: "cubic-bezier(.3,.6,.2,1)", fill: "backwards" });
    return () => a?.cancel();
  }, [isOpen, reduced, index]);

  const top = topOf(m, values);
  const y = (v: number) => 38 - clamp01(v / top) * 34;
  const pts = values.map((v, i) => `${(i * step).toFixed(2)},${y(v).toFixed(2)}`);
  if (lead != null && n > 1) pts.unshift(`${(-step).toFixed(2)},${y(lead).toFixed(2)}`);
  const line = pts.length > 1 ? `M${pts.join("L")}` : "";
  const firstX = lead != null && n > 1 ? -step : 0;
  const area = line ? `${line}L100,40L${firstX.toFixed(2)},40Z` : "";
  const head = latest(values);

  return (
    <div className="flex min-h-0 min-w-0 flex-col">
      <div className="flex items-baseline justify-between gap-x-1 text-[11px] leading-4 @max-md:flex-col @max-md:items-start">
        <span className="text-[#9aa1a9]">{m.label}</span>
        <span className="shrink-0 font-mono text-[12px] font-medium tabular-nums text-white">
          {head == null ? "—" : isOpen ? <TickNumber value={head} format={(v) => show(m, v)} ms={420} /> : show(m, head)}
        </span>
      </div>
      <div className="relative mt-1 min-h-[34px] flex-1 overflow-hidden rounded-[3px]">
        {line ? (
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-hidden">
            <line x1="0" x2="100" y1="39.5" y2="39.5" stroke="rgb(255 255 255 / 0.12)" vectorEffect="non-scaling-stroke" />
            <g ref={group}>
              <path d={area} fill="var(--su-rack-glow)" fillOpacity={0.16} />
              <path d={line} fill="none" stroke="var(--su-rack-glow)" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </g>
          </svg>
        ) : (
          <span className="absolute inset-x-0 bottom-1 border-t border-dashed border-white/20" aria-hidden="true" />
        )}
        {head != null && line && (
          <span aria-hidden="true" className="absolute inset-0 transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translateY(${((y(head) / 40) * 100).toFixed(2)}%)` }}>
            <span className="absolute -right-[3px] -top-[3px] size-[6px] rounded-full bg-(--su-rack-glow) shadow-[0_0_0_2px_#0c0e12,0_0_8px_var(--su-rack-glow)]" />
          </span>
        )}
        <span ref={cover} aria-hidden="true" className="absolute inset-0 origin-right bg-[#0c0e12] [transform:scaleX(0)]" />
      </div>
    </div>
  );
}

export default ServerRack;
