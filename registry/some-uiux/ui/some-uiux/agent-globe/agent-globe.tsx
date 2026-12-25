"use client";
/** @registry name="agent-globe" type="ui" title="Agent Activity Globe" description="A dotted globe with an arc for every run, tool call and hand-off between regions, next to live runs, spend and tokens per region." */

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { ToggleGroup } from "@/components/ui/some-uiux/toggle-group";
import { cn, NONE, orSample } from "@/lib/some-uiux/utils";
import { isLand, toVec, type Vec3 } from "@/lib/some-uiux/world-land";
import {
  DEMO_LIVE,
  DEMO_RANGES,
  DEMO_REGIONS,
  DEMO_SEED,
  DEMO_STATS,
  KIND_COLOR,
  randomEvent,
  seeded,
  type GlobeEvent,
  type GlobeRange,
  type GlobeRegion,
  type GlobeStats,
  type Totals,
} from "./agent-globe-data";

export type { GlobeEvent, GlobeRange, GlobeRegion, GlobeStats } from "./agent-globe-data";

const RAD = Math.PI / 180;
const INDIGO = "99, 102, 241";
const FLIGHT_MS = 1800;
const LINGER_MS = 5200;

/* ── The globe ── */

export interface AgentGlobeProps {
  regions?: GlobeRegion[];
  /** Append as things happen: each new id flies as an arc. */
  events?: GlobeEvent[];
  selected?: string | null;
  onSelect?: (id: string | null) => void;
  /** Drift, degrees per second. Default 6. Zero holds it still. */
  spin?: number;
  /** The view at the start: latitude and longitude of the centre. */
  initialView?: { lat: number; lon: number };
  /** Hold the globe. */
  paused?: boolean;
  /** The accessible name. */
  label?: string;
  className?: string;
}

interface Flight {
  e: GlobeEvent;
  a: Vec3;
  b: Vec3;
  omega: number;
  t0: number;
  color: string;
}

interface Dots {
  land: Float32Array;
  sea: Float32Array;
}

/** Lattice points about 2 degrees apart on land, 4 apart at sea, as flat xyz triples. Built once. */
let dotCache: Dots | null = null;
function lattice(): Dots {
  if (dotCache) return dotCache;
  const land: number[] = [];
  const sea: number[] = [];
  for (let lat = -88; lat <= 88; lat += 2) {
    const n = Math.max(1, Math.round((360 * Math.cos(lat * RAD)) / 2));
    for (let i = 0; i < n; i++) {
      const lng = -180 + ((i + 0.5) * 360) / n;
      const v = toVec(lat, lng);
      if (isLand(lat, lng)) land.push(v[0], v[1], v[2]);
      else if (lat % 4 === 0 && i % 2 === 0) sea.push(v[0], v[1], v[2]);
    }
  }
  dotCache = { land: Float32Array.from(land), sea: Float32Array.from(sea) };
  return dotCache;
}

/** Point `v` as seen from a view centred on (lat0, lng0): [x right, y up, z towards the viewer]. */
function rotate(v: Vec3, sl: number, cl: number, sa: number, ca: number): Vec3 {
  const x1 = v[0] * cl - v[2] * sl;
  const z1 = v[0] * sl + v[2] * cl;
  return [x1, v[1] * ca - z1 * sa, v[1] * sa + z1 * ca];
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const shortest = (from: number, to: number) => ((((to - from + 180) % 360) + 360) % 360) - 180;

function slerp(a: Vec3, b: Vec3, omega: number, t: number): Vec3 {
  if (omega < 1e-4) return a;
  const s = Math.sin(omega);
  const ka = Math.sin((1 - t) * omega) / s;
  const kb = Math.sin(t * omega) / s;
  return [a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb];
}

/** The globe alone: land dots, region points with their live pulse, and an arc for every new event. */
export function AgentGlobe(given: AgentGlobeProps) {
  // The demo regions show when neither regions nor events are given.
  const data = orSample(given, { regions: DEMO_REGIONS, events: NONE });
  return <AgentGlobeView key={data === given ? "data" : "sample"} data={data} />;
}

function AgentGlobeView({ data }: { data: AgentGlobeProps }) {
  const { regions = NONE, events = NONE, selected = null, onSelect, spin = 6, initialView = { lat: 22, lon: 20 }, paused = false, label = "Agent activity globe. Drag or use the arrow keys to turn it; click a region to select it.", className } = data;
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const [hot, setHot] = useState<string | null>(null);

  // Everything the loop reads lives in refs, so the loop never restarts for a prop change.
  const props = useRef({ regions, selected, spin, paused, onSelect });
  useEffect(() => {
    props.current = { regions, selected, spin, paused, onSelect };
  });
  const view = useRef({ lat: initialView.lat, lng: initialView.lon, vLng: 0, vLat: 0, fly: null as null | { lat: number; lng: number }, drag: null as null | { x: number; y: number; moved: number; id: number; t: number }, hover: false, hot: null as string | null });
  const flights = useRef<Flight[]>([]);
  const seen = useRef<Set<string> | null>(null);
  const wake = useRef<() => void>(() => {});
  const size = useRef({ w: 0, dpr: 1 });

  // New event ids fly; the ones present at the start only count as recent links.
  useEffect(() => {
    const byId = new Map(props.current.regions.map((r) => [r.id, r]));
    const first = seen.current === null;
    const known = (seen.current ??= new Set());
    const now = performance.now();
    events.forEach((e, i) => {
      if (known.has(e.id)) return;
      known.add(e.id);
      const from = byId.get(e.from);
      const to = byId.get(e.to);
      if (!from || !to) return;
      const a = toVec(from.lat, from.lon);
      const b = toVec(to.lat, to.lon);
      const omega = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
      const kind = e.kind ?? "run";
      // The feed present at the start has already landed; a few of the newest are still in the air.
      const age = first ? Math.max(0, events.length - 1 - i) * 520 : 0;
      flights.current.push({ e, a, b, omega, t0: now - age, color: e.color ?? KIND_COLOR[kind] });
    });
    if (flights.current.length > 40) flights.current.splice(0, flights.current.length - 40);
    wake.current();
  }, [events]);

  // Select from outside: fly to the region.
  useEffect(() => {
    const r = regions.find((x) => x.id === selected);
    view.current.fly = r ? { lat: r.lat, lng: r.lon } : null;
    wake.current();
  }, [selected, regions]);

  useEffect(() => {
    const box = boxRef.current;
    const cv = canvasRef.current;
    if (!box || !cv) return;
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let visible = false;
    let last = 0;
    let frame = 0;
    let fg = "#111";
    let font = "system-ui, sans-serif";
    let dark = false;
    const dots = lattice();

    const resize = () => {
      const w = box.clientWidth;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      size.current = { w, dpr };
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(w * dpr);
      wake.current();
    };

    const draw = (now: number, dt: number) => {
      const ctx = cv.getContext("2d");
      const { w, dpr } = size.current;
      if (!ctx || !w) return;
      const p = props.current;
      const v = view.current;
      if (frame++ % 30 === 0) {
        const cs = getComputedStyle(box);
        fg = cs.color;
        font = cs.fontFamily;
        dark = document.documentElement.classList.contains("dark");
      }

      // Motion: a throw keeps turning, a fly eases to its target, otherwise the drift.
      if (!p.paused && !reduced) {
        if (v.drag) {
          v.vLng *= 0.8;
          v.vLat *= 0.8;
        } else if (v.fly) {
          const k = 1 - Math.exp(-dt * 6);
          v.lng += shortest(v.lng, v.fly.lng) * k;
          v.lat += (v.fly.lat - v.lat) * k;
          v.vLng = 0;
          v.vLat = 0;
        } else {
          const drift = v.hover || p.selected ? 0 : p.spin;
          v.vLng += (drift - v.vLng) * Math.min(1, dt * 1.2);
          v.vLat *= Math.exp(-dt * 3);
          v.lng += v.vLng * dt;
          v.lat = clamp(v.lat + v.vLat * dt, -80, 80);
        }
      } else if (v.fly) {
        v.lng = v.fly.lng;
        v.lat = v.fly.lat;
      }
      v.lng = ((v.lng + 540) % 360) - 180;

      const S = w * dpr;
      const R = 0.45 * S;
      const cx = S / 2;
      const cy = S / 2;
      const sl = Math.sin(v.lng * RAD);
      const cl = Math.cos(v.lng * RAD);
      const sa = Math.sin(v.lat * RAD);
      const ca = Math.cos(v.lat * RAD);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, S, S);

      // Glow, sphere, rim.
      const glow = ctx.createRadialGradient(cx, cy, R * 0.97, cx, cy, R * 1.12);
      glow.addColorStop(0, `rgba(${INDIGO}, ${dark ? 0.16 : 0.13})`);
      glow.addColorStop(1, `rgba(${INDIGO}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.12, 0, Math.PI * 2);
      ctx.fill();
      const body = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.34, R * 0.05, cx - R * 0.05, cy - R * 0.08, R * 1.25);
      if (dark) {
        body.addColorStop(0, "#2a2a31");
        body.addColorStop(0.6, "#1a1a1f");
        body.addColorStop(1, "#121215");
      } else {
        body.addColorStop(0, "#fcfcfe");
        body.addColorStop(0.55, "#f2f2f7");
        body.addColorStop(1, "#d6d6ea");
      }
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = dpr;
      ctx.strokeStyle = `rgba(${INDIGO}, ${dark ? 0.32 : 0.2})`;
      ctx.stroke();

      // Dots, in a few depth bands so each band is one path.
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = fg;
      const bands = 5;
      const paint = (list: Float32Array, alpha: number, side: number) => {
        const paths: Path2D[] = Array.from({ length: bands }, () => new Path2D());
        for (let i = 0; i < list.length; i += 3) {
          const x1 = list[i] * cl - list[i + 2] * sl;
          const z1 = list[i] * sl + list[i + 2] * cl;
          const z = list[i + 1] * sa + z1 * ca;
          if (z <= 0.02) continue;
          const y = list[i + 1] * ca - z1 * sa;
          const b = Math.min(bands - 1, Math.floor(Math.sqrt(z) * bands));
          const s = side * (0.55 + 0.75 * z) * dpr;
          paths[b].rect(cx + x1 * R - s / 2, cy - y * R - s / 2, s, s);
        }
        for (let b = 0; b < bands; b++) {
          ctx.globalAlpha = alpha * (0.3 + 0.7 * ((b + 0.5) / bands));
          ctx.fill(paths[b]);
        }
      };
      paint(dots.sea, dark ? 0.16 : 0.13, 1.1);
      paint(dots.land, dark ? 0.92 : 0.88, 1.9);
      ctx.restore();
      ctx.globalAlpha = 1;

      // Arcs.
      const rows = p.regions;
      const fl = flights.current;
      for (let i = fl.length - 1; i >= 0; i--) {
        const f = fl[i];
        const age = now - f.t0;
        if (age > FLIGHT_MS + LINGER_MS) {
          fl.splice(i, 1);
          continue;
        }
        const head = reduced ? 1 : clamp(age / FLIGHT_MS, 0, 1);
        const settle = clamp((age - FLIGHT_MS) / LINGER_MS, 0, 1);
        const tail = reduced ? 0 : clamp((age - FLIGHT_MS * 0.35) / (FLIGHT_MS * 0.9), 0, 1);
        const fade = reduced ? 0.55 : 1 - settle;
        const lift = 0.2 * Math.min(1, f.omega / 2.2 + 0.25);
        const at = (t: number): [number, number, boolean] => {
          const q = slerp(f.a, f.b, f.omega, t);
          const k = 1 + lift * Math.sin(Math.PI * t);
          const r = rotate([q[0] * k, q[1] * k, q[2] * k], sl, cl, sa, ca);
          return [cx + r[0] * R, cy - r[1] * R, r[2] > 0 || r[0] * r[0] + r[1] * r[1] > 1];
        };
        const steps = 36;
        // The settled link: faint, the whole way.
        const t0 = tail * 1;
        ctx.lineCap = "round";
        ctx.strokeStyle = f.color;
        ctx.globalAlpha = (head >= 1 ? 0.2 : 0.1) * fade;
        ctx.lineWidth = 1 * dpr;
        ctx.beginPath();
        let pen = false;
        for (let s = 0; s <= steps; s++) {
          const [x, y, ok] = at((s / steps) * (head >= 1 ? 1 : head));
          if (!ok) {
            pen = false;
            continue;
          }
          if (pen) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          pen = true;
        }
        ctx.stroke();
        // The live stretch, brighter towards the head.
        if (!reduced && settle < 1) {
          const segs = 18;
          for (let s = 0; s < segs; s++) {
            const ta = t0 + ((head - t0) * s) / segs;
            const tb = t0 + ((head - t0) * (s + 1)) / segs;
            if (tb <= ta) continue;
            const [x1, y1, o1] = at(ta);
            const [x2, y2, o2] = at(tb);
            if (!o1 || !o2) continue;
            const k = (s + 1) / segs;
            ctx.globalAlpha = (0.15 + 0.85 * k) * (1 - settle);
            ctx.lineWidth = (0.8 + 1.7 * k) * dpr;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
          if (head < 1 || age < FLIGHT_MS + 400) {
            const [hx, hy, ok] = at(head);
            if (ok) {
              ctx.globalAlpha = 0.25 * (1 - settle);
              ctx.fillStyle = f.color;
              ctx.beginPath();
              ctx.arc(hx, hy, 6 * dpr, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1 - settle;
              ctx.beginPath();
              ctx.arc(hx, hy, 2.8 * dpr, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        ctx.globalAlpha = 1;
      }

      // Regions.
      const front: { r: GlobeRegion; x: number; y: number; z: number }[] = [];
      for (const r of rows) {
        const q = rotate(toVec(r.lat, r.lon), sl, cl, sa, ca);
        if (q[2] <= 0) continue;
        front.push({ r, x: cx + q[0] * R, y: cy - q[1] * R, z: q[2] });
      }
      const phase = (now % 2400) / 2400;
      for (const { r, x, y, z } of front) {
        const on = (r.live ?? 0) > 0;
        const sel = p.selected === r.id;
        const fadeEdge = clamp(z * 3, 0.25, 1);
        ctx.globalAlpha = fadeEdge;
        if (on || sel) {
          if (on && !reduced) {
            ctx.strokeStyle = `rgba(${INDIGO}, ${0.5 * (1 - phase)})`;
            ctx.lineWidth = dpr;
            ctx.beginPath();
            ctx.arc(x, y, (4 + 9 * phase) * dpr, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = `rgba(${INDIGO}, 0.13)`;
          ctx.beginPath();
          ctx.arc(x, y, 7.5 * dpr, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = sel ? `rgba(${INDIGO}, 0.9)` : `rgba(${INDIGO}, 0.35)`;
          ctx.lineWidth = dpr;
          ctx.stroke();
          ctx.fillStyle = `rgb(${INDIGO})`;
          ctx.beginPath();
          ctx.arc(x, y, 3.6 * dpr, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = fg;
          ctx.globalAlpha = 0.5 * fadeEdge;
          ctx.beginPath();
          ctx.arc(x, y, 2.8 * dpr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      ctx.font = `500 ${11.5 * dpr}px ${font}`;
      ctx.textBaseline = "middle";
      const placed: { l: number; t: number; r: number; b: number }[] = [];
      const labelled = [...front].sort((a, b) => (p.selected === b.r.id ? 1 : 0) - (p.selected === a.r.id ? 1 : 0) || b.z - a.z);
      for (const { r, x, y, z } of labelled) {
        const sel = p.selected === r.id;
        const on = (r.live ?? 0) > 0;
        if (!(sel || (on && z > 0.45) || v.hot === r.id)) continue;
        const text = on ? `${r.name} ${r.live}` : r.name;
        const tw = ctx.measureText(text).width;
        const padX = 8 * dpr;
        const bw = tw + padX * 2;
        const bh = 20 * dpr;
        const bx = x + 9 * dpr;
        const by = y - bh / 2;
        const box = { l: bx, t: by, r: bx + bw, b: by + bh };
        if (!sel && placed.some((q) => box.l < q.r && box.r > q.l && box.t < q.b && box.b > q.t)) continue;
        placed.push(box);
        ctx.globalAlpha = sel ? 1 : clamp(z * 2.2, 0, 1);
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, bh / 2);
        ctx.fillStyle = dark ? "rgba(32, 32, 38, 0.92)" : "rgba(255, 255, 255, 0.94)";
        ctx.fill();
        ctx.lineWidth = dpr;
        ctx.strokeStyle = dark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.1)";
        ctx.stroke();
        ctx.fillStyle = fg;
        ctx.fillText(text, bx + padX, y + 0.5 * dpr);
        ctx.globalAlpha = 1;
      }
    };

    // One loop that runs only while the globe is on screen and the tab is visible.
    const loop = (t: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
      last = t;
      draw(t, dt);
      const v = view.current;
      const moving = !props.current.paused && !reduced;
      if (moving || flights.current.length || v.drag) raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (raf || !visible || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    wake.current = start;

    const sync = () => {
      if (visible && !document.hidden) {
        setLive(true);
        start();
      } else {
        setLive(false);
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    io.observe(box);
    const ro = new ResizeObserver(resize);
    ro.observe(box);
    resize();
    document.addEventListener("visibilitychange", sync);
    const mo = new MutationObserver(() => {
      frame = 0;
      start();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", sync);
      wake.current = () => {};
    };
  }, []);

  // A paused or reduced-motion globe still redraws when something changes.
  useEffect(() => wake.current(), [paused, regions, selected]);

  /** The region under a pointer, in CSS px of the box. */
  const regionAt = useCallback((px: number, py: number): string | null => {
    const w = size.current.w;
    const R = 0.45 * w;
    const v = view.current;
    const sl = Math.sin(v.lng * RAD);
    const cl = Math.cos(v.lng * RAD);
    const sa = Math.sin(v.lat * RAD);
    const ca = Math.cos(v.lat * RAD);
    let best: string | null = null;
    let bestD = 14 * 14;
    for (const r of props.current.regions) {
      const q = rotate(toVec(r.lat, r.lon), sl, cl, sa, ca);
      if (q[2] <= 0.05) continue;
      const d = (w / 2 + q[0] * R - px) ** 2 + (w / 2 - q[1] * R - py) ** 2;
      if (d < bestD) {
        bestD = d;
        best = r.id;
      }
    }
    return best;
  }, []);

  const local = (e: ReactPointerEvent) => {
    const b = boxRef.current!.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top] as const;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    view.current.drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId, t: performance.now() };
    view.current.fly = null;
    wake.current();
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const v = view.current;
    const [px, py] = local(e);
    if (v.drag) {
      const dx = e.clientX - v.drag.x;
      const dy = e.clientY - v.drag.y;
      const now = performance.now();
      const dt = Math.max(1, now - v.drag.t) / 1000;
      const R = 0.45 * size.current.w;
      const dLng = -(dx / R) / RAD / Math.max(0.35, Math.cos(v.lat * RAD) * 0.6 + 0.4);
      const dLat = (dy / R) / RAD;
      v.lng += dLng;
      v.lat = clamp(v.lat + dLat, -80, 80);
      v.vLng = clamp(dLng / dt, -240, 240);
      v.vLat = clamp(dLat / dt, -120, 120);
      v.drag.moved += Math.abs(dx) + Math.abs(dy);
      v.drag.x = e.clientX;
      v.drag.y = e.clientY;
      v.drag.t = now;
      wake.current();
      return;
    }
    const id = regionAt(px, py);
    if (id !== v.hot) {
      v.hot = id;
      setHot(id);
      wake.current();
    }
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const v = view.current;
    const d = v.drag;
    v.drag = null;
    if (!d) return;
    if (performance.now() - d.t > 90) {
      v.vLng = 0;
      v.vLat = 0;
    }
    if (d.moved < 5) {
      const [px, py] = local(e);
      const id = regionAt(px, py);
      props.current.onSelect?.(id);
    }
    wake.current();
  };
  const turn = (dLng: number, dLat: number) => {
    const v = view.current;
    v.fly = null;
    v.lng += dLng;
    v.lat = clamp(v.lat + dLat, -80, 80);
    wake.current();
  };
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") turn(-10, 0);
    else if (e.key === "ArrowRight") turn(10, 0);
    else if (e.key === "ArrowUp") turn(0, 8);
    else if (e.key === "ArrowDown") turn(0, -8);
    else if (e.key === "Escape") onSelect?.(null);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={boxRef}
      role="group"
      aria-roledescription="globe"
      aria-label={label}
      tabIndex={0}
      data-live={live ? "true" : "false"}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerEnter={() => {
        view.current.hover = true;
      }}
      onPointerLeave={() => {
        view.current.hover = false;
        view.current.hot = null;
        setHot(null);
        wake.current();
      }}
      className={cn("relative aspect-square w-full cursor-grab select-none rounded-2xl text-foreground [touch-action:pan-y] active:cursor-grabbing focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", hot && "cursor-pointer", className)}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
    </div>
  );
}

/* ── The block ── */

export interface AgentActivityGlobeProps {
  regions?: GlobeRegion[];
  /** Totals per range and region; selecting a region filters them. */
  stats?: GlobeStats;
  /** Append as things happen. The demo feed plays only when no data is given at all. */
  events?: GlobeEvent[];
  ranges?: GlobeRange[];
  range?: string;
  onRangeChange?: (id: string) => void;
  title?: string;
  description?: string;
  /** Hold the globe and the demo feed. */
  paused?: boolean;
  className?: string;
}

const LEGEND = [
  { label: "Runs", color: KIND_COLOR.run },
  { label: "Tool calls", color: KIND_COLOR.tool },
  { label: "Hand-offs", color: KIND_COLOR.handoff },
];

const int = new Intl.NumberFormat("en-US");
const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const change = (now: number, prev: number | undefined) => (prev ? ((now - prev) / prev) * 100 : null);
const pct = (d: number) => `${d < 0 ? "−" : "+"}${Math.abs(d).toFixed(1)}%`;
const sum = (rows: Totals[]): Totals => rows.reduce((a, r) => ({ runs: a.runs + r.runs, spend: a.spend + r.spend, tokens: a.tokens + r.tokens }), { runs: 0, spend: 0, tokens: 0 });

const CSS = `
@keyframes su-ag-in { from { opacity: 0; translate: 0 -4px; } to { opacity: 1; translate: 0 0; } }
`;

interface Tick {
  live: Record<string, number>;
  runs: Record<string, number>;
  tokens: Record<string, number>;
  spend: Record<string, number>;
  events: GlobeEvent[];
}

/** The demo feed: runs start and end, tokens and spend tick, and an event flies about once a second. */
function useDemoFeed(regions: GlobeRegion[], active: boolean, enabled: boolean): Tick {
  const [tick, setTick] = useState<Tick>(() => {
    const live: Record<string, number> = {};
    for (const r of regions) live[r.id] = r.live ?? 0;
    return { live, runs: {}, tokens: {}, spend: {}, events: DEMO_SEED };
  });
  const sim = useRef<{ runs: { region: string; left: number }[]; n: number; rand: () => number } | null>(null);
  useEffect(() => {
    if (!enabled || !active) return;
    if (!sim.current) {
      const rand = seeded(11);
      const ids = new Set(regions.map((r) => r.id));
      const runs = DEMO_LIVE.filter(([id]) => ids.has(id)).map(([region, left]) => ({ region, left }));
      sim.current = { runs, n: 0, rand };
    }
    const s = sim.current;
    const step = 900;
    const timer = window.setInterval(() => {
      s.n += 1;
      const started: GlobeEvent[] = [];
      const bump: Tick = { live: {}, runs: {}, tokens: {}, spend: {}, events: [] };
      for (const run of s.runs) {
        run.left -= step / 1000;
        const grown = Math.round(110 + s.rand() * 90);
        bump.tokens[run.region] = (bump.tokens[run.region] ?? 0) + grown;
        bump.spend[run.region] = (bump.spend[run.region] ?? 0) + grown * 1.05e-5;
      }
      s.runs = s.runs.filter((r) => r.left > 0);
      const spawn = s.rand() < 0.85 ? 1 + (s.rand() < 0.3 ? 1 : 0) : 0;
      for (let i = 0; i < spawn; i++) {
        const ev = randomEvent(`e${s.n}-${i}`, regions, s.rand);
        started.push(ev);
        s.runs.push({ region: ev.to, left: 6 + s.rand() * 14 });
        bump.runs[ev.to] = (bump.runs[ev.to] ?? 0) + 1;
      }
      setTick((t) => {
        const live: Record<string, number> = {};
        for (const r of regions) live[r.id] = 0;
        for (const r of s.runs) live[r.region] = (live[r.region] ?? 0) + 1;
        const add = (a: Record<string, number>, b: Record<string, number>) => {
          const o = { ...a };
          for (const k of Object.keys(b)) o[k] = (o[k] ?? 0) + b[k];
          return o;
        };
        return { live, runs: add(t.runs, bump.runs), tokens: add(t.tokens, bump.tokens), spend: add(t.spend, bump.spend), events: started.length ? [...t.events, ...started].slice(-12) : t.events };
      });
    }, step);
    return () => window.clearInterval(timer);
  }, [regions, active, enabled]);
  return tick;
}

/** The block: the globe, with live runs, spend and tokens per region and the latest events beside it. */
export function AgentActivityGlobe(props: AgentActivityGlobeProps) {
  // The demo data and its feed play when no data is given. With some of it given, the missing rest is left out.
  const data = orSample(props, { regions: DEMO_REGIONS, stats: DEMO_STATS, events: undefined, ranges: DEMO_RANGES });
  return <AgentActivityGlobeView key={data === props ? "data" : "sample"} data={data} sample={data !== props} />;
}

function AgentActivityGlobeView({ data, sample }: { data: AgentActivityGlobeProps; sample: boolean }) {
  const demo = sample;
  const {
    regions = NONE,
    stats,
    events,
    ranges = NONE,
    range,
    onRangeChange,
    title = "Agent activity",
    description = "Runs, tool calls and hand-offs between regions, live.",
    paused = false,
    className,
  } = data;
  // Until somebody picks, or when the pick is gone, the first range shows: ranges and numbers can come after mount.
  const [ownRange, setOwnRange] = useState("");
  const current = range ?? (ranges.some((r) => r.id === ownRange) ? ownRange : (ranges[0]?.id ?? Object.keys(stats ?? {})[0] ?? ""));
  const [selected, setSelected] = useState<string | null>(null);
  const feed = useDemoFeed(regions, !paused, demo);
  const stream = demo ? feed.events : events ?? NONE;

  const rows = useMemo(
    () => regions.map((r) => ({ ...r, live: demo ? feed.live[r.id] ?? 0 : r.live ?? 0 })),
    [regions, demo, feed.live],
  );
  const live = rows.reduce((n, r) => n + (r.live ?? 0), 0);
  const base = stats?.[current] ?? {};
  const grown = (id: string): Totals | undefined => {
    const b = base[id];
    if (!b) return undefined;
    return demo ? { runs: b.runs + (feed.runs[id] ?? 0), spend: b.spend + (feed.spend[id] ?? 0), tokens: b.tokens + (feed.tokens[id] ?? 0) } : b;
  };
  // Totals without regions to name still add up.
  const ids = selected ? [selected] : rows.length ? rows.map((r) => r.id) : Object.keys(base);
  const totals = sum(ids.map(grown).filter((x): x is Totals => !!x));
  const prev = sum(ids.map((id) => base[id]?.prev).filter((x): x is Totals => !!x));
  const hasPrev = ids.some((id) => base[id]?.prev);
  const list = rows
    .map((r) => ({ r, runs: grown(r.id)?.runs ?? 0 }))
    .sort((a, b) => b.runs - a.runs)
    .slice(0, 6);
  const top = list[0]?.runs || 1;
  const selectedRegion = rows.find((r) => r.id === selected);
  const rangeLabel = ranges.find((r) => r.id === current)?.label ?? current;
  const scope = `${selectedRegion ? selectedRegion.name : "All regions"}${rangeLabel && `, last ${rangeLabel}`}`;
  const hasLive = demo || regions.some((r) => r.live !== undefined);
  const names = new Map(rows.map((r) => [r.id, r.name]));
  const latest = stream.slice(-5).reverse();
  const tokensText = (n: number) => compact.format(n);

  const metrics = [
    { key: "runs", label: "Runs", value: totals.runs, fmt: (n: number) => int.format(n), d: change(totals.runs, prev.runs), good: false },
    { key: "spend", label: "Spend", value: totals.spend, fmt: usd, d: change(totals.spend, prev.spend), good: true },
    { key: "tokens", label: "Tokens", value: totals.tokens, fmt: tokensText, d: change(totals.tokens, prev.tokens), good: false },
  ];

  return (
    <section aria-label={title} className={cn("@container w-full", className)}>
      <style>{CSS}</style>
      <div className="overflow-hidden rounded-2xl border border-border bg-card [border-color:color-mix(in_srgb,var(--foreground)_8%,transparent)] shadow-[inset_0_1px_0_color-mix(in_srgb,#fff_6%,transparent)] dark:[background:color-mix(in_srgb,var(--card)_82%,#000)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3.5 sm:px-5 [border-color:color-mix(in_srgb,var(--foreground)_7%,transparent)]">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
              {hasLive && <span className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_9%,transparent)]">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-500" />
                {live} live
              </span>}
            </div>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">{description}</p>
          </div>
          {ranges.length > 0 && <ToggleGroup
            type="single"
            required
            variant="outline"
            size="sm"
            aria-label="Time range"
            options={ranges.map((r) => ({ value: r.id, label: r.label }))}
            value={current}
            onValueChange={(v) => {
              if (!v) return;
              setOwnRange(v);
              onRangeChange?.(v);
            }}
          />}
        </div>
        <p className="sr-only" aria-live="polite">
          {stats && `${scope}: ${int.format(totals.runs)} runs, ${usd(totals.spend)} spend, ${int.format(Math.round(totals.tokens))} tokens.`}{stats && list[0] ? ` Busiest region: ${list[0].r.name}.` : ""}
        </p>
        <div className="grid grid-cols-1 @[760px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="relative flex flex-col items-center justify-center gap-2 border-b px-3 pb-4 pt-3 @[760px]:border-b-0 @[760px]:border-r [border-color:color-mix(in_srgb,var(--foreground)_7%,transparent)]">
            <AgentGlobe regions={rows} events={stream} selected={selected} onSelect={setSelected} paused={paused} className="max-w-[640px]" />
            <div aria-hidden="true" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
              {LEGEND.map((l) => (
                <span key={l.label} className="inline-flex items-center gap-1.5">
                  <span className="h-[2px] w-3 rounded-full" style={{ background: l.color }} />
                  {l.label}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5">
                <span className="size-1.5 rounded-full ring-1 ring-sky-500/60" />
                Live runs
              </span>
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-5 p-4 sm:p-5">
            <div>
              <div className="mb-2 flex items-center justify-between text-[12px] text-muted-foreground">
                <span>{scope}</span>
                {selectedRegion && (
                  <button type="button" onClick={() => setSelected(null)} className="rounded-md px-1 text-[12px] font-medium text-foreground focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    Show all
                  </button>
                )}
              </div>
              <dl className="grid grid-cols-3 divide-x rounded-xl border [border-color:color-mix(in_srgb,var(--foreground)_7%,transparent)] [&>div]:border-[inherit]">
                {metrics.map((m) => (
                  <div key={m.key} className="min-w-0 px-3 py-2.5 first:pl-3.5">
                    <dt className="text-[11.5px] text-muted-foreground">{m.label}</dt>
                    <dd className="mt-0.5 truncate text-[19px] font-semibold leading-tight tracking-tight">
                      {stats ? <AnimatedNumber value={m.value} format={m.fmt} /> : <span className="text-muted-foreground">-</span>}
                    </dd>
                    {/* The change is a second value for the same term, so it is a dd too (a dl's divs hold only dt and dd). */}
                    {hasPrev && m.d !== null && (
                      <dd className="mt-0.5 truncate text-[11.5px] tabular-nums text-muted-foreground">
                        <span className={m.good && m.d < 0 ? "text-emerald-700 dark:text-emerald-400" : "text-foreground/70"}>{pct(m.d)}</span> <span className="@max-[480px]:hidden">vs prior</span>
                      </dd>
                    )}
                  </div>
                ))}
              </dl>
            </div>
            {list.length > 0 && <div>
              <h4 className="mb-1.5 text-[12px] font-medium text-muted-foreground">Regions</h4>
              <ul className="-mx-1.5 grid gap-0.5">
                {list.map(({ r, runs }) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      aria-pressed={selected === r.id}
                      onClick={() => setSelected(selected === r.id ? null : r.id)}
                      className={cn(
                        "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-lg px-1.5 py-1.5 text-left text-[13px] transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                        selected === r.id && "bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)]",
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span aria-hidden="true" className={cn("size-1.5 flex-none rounded-full", (r.live ?? 0) > 0 ? "bg-sky-500" : "bg-[color-mix(in_srgb,var(--foreground)_22%,transparent)]")} />
                        <span className="truncate font-medium">{r.name}</span>
                        {(r.live ?? 0) > 0 && <span className="text-[11.5px] text-muted-foreground tabular-nums">{r.live} live</span>}
                      </span>
                      {stats && <span className="text-[12.5px] text-muted-foreground tabular-nums">
                        <AnimatedNumber value={runs} suffix=" runs" />
                      </span>}
                      {stats && <span aria-hidden="true" className="col-span-2 mt-1.5 block h-[3px] overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]">
                        <span
                          className="block h-full origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none"
                          style={{ transform: `scaleX(${runs / top})`, background: (r.live ?? 0) > 0 ? "rgb(99, 102, 241)" : "color-mix(in srgb, var(--foreground) 24%, transparent)" }}
                        />
                      </span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>}
            {(demo || events) && <div>
              <h4 className="mb-1.5 text-[12px] font-medium text-muted-foreground">Latest</h4>
              <ol className="grid gap-1.5" aria-label="Latest events">
                {latest.map((e) => (
                  <li key={e.id} className="flex min-w-0 items-center gap-2 text-[12.5px] motion-safe:animate-[su-ag-in_var(--su-dur)_var(--su-ease-out)]">
                    <span aria-hidden="true" className="size-1.5 flex-none rounded-full" style={{ background: e.color ?? KIND_COLOR[e.kind ?? "run"] }} />
                    <span className="min-w-0 truncate">
                      {e.agent && <span className="font-medium">{e.agent} </span>}
                      <span className="text-muted-foreground">{e.what ?? "started a run"}</span>
                    </span>
                    <span className="ml-auto flex-none text-[11.5px] text-muted-foreground">
                      {names.get(e.from) ?? e.from} → {names.get(e.to) ?? e.to}
                    </span>
                  </li>
                ))}
              </ol>
              {latest.length === 0 && <p className="text-[12.5px] text-muted-foreground">Nothing has happened yet.</p>}
            </div>}
          </div>
        </div>
      </div>
    </section>
  );
}

export default AgentActivityGlobe;
