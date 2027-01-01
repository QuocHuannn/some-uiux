"use client";
/** @registry name="spoiler-dust" type="ui" title="Spoiler Dust" description="Spoilers for threads, reviews and answers: hidden words or a hidden picture sit under a drift of fine, twinkling dust that the pointer stirs. Tap one and the dust scatters outward from the finger while the content comes through; tap again and it settles back. Every spoiler is a keyboard toggle, and hidden content stays out of the accessibility tree, the selection and find-in-page." */

/*
 * Spoiler Dust. SpoilerDust is a scope with one canvas over its content and one rAF loop for every SpoilerItem inside.
 * A SpoilerItem registers its element; the scope reads its line boxes (getClientRects) once per resize, font load or
 * toggle, and seeds grains into typed arrays per line box. Each grain drifts and bounces inside its box, flickers at
 * a rate of its own, and carries an offset on an underdamped spring that the pointer pushes and drags.
 *
 * A reveal is a ring expanding from the tap point: each grain stays put until the ring passes it, then streaks away
 * from the tap point, slowing and fading. Hiding runs the wave again, grains settling in a few px from the outside. A picture sits under a frosted
 * veil whose mask (a circle from the tap point) the loop writes each frame. Drawing groups the grains by opacity into
 * eight buckets of small squares per spoiler. The loop sleeps when nothing moves, off screen and in hidden tabs.
 */

import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { cn, focusRing, onPaper } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";

type Phase = "hidden" | "revealing" | "shown" | "hiding";

interface Grains {
  n: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  ox: Float32Array;
  oy: Float32Array;
  ovx: Float32Array;
  ovy: Float32Array;
  rate: Float32Array;
  phase: Float32Array;
  size: Float32Array;
  /** Wave arrival in ms after the toggle. */
  delay: Float32Array;
  /** 1 once the reveal wave has let the grain go. */
  freed: Uint8Array;
  box: Uint16Array;
}

interface Entry {
  el: HTMLElement;
  veil: HTMLElement | null;
  block: boolean;
  phase: Phase;
  t0: number;
  origin: { x: number; y: number };
  /** Line boxes in scope coordinates: x, y, w, h per box. */
  boxes: number[];
  grains: Grains | null;
  color: string;
  /** Longest wave arrival, so the toggle knows when it is over. */
  span: number;
}

interface Scope {
  register: (id: string, el: HTMLElement, veil: HTMLElement | null, block: boolean, open: boolean) => void;
  unregister: (id: string) => void;
  play: (id: string, open: boolean, origin: { x: number; y: number } | null) => void;
  announce: (label: string, open: boolean) => void;
}

const ScopeContext = createContext<Scope | null>(null);

const WAVE = 0.85; // px per ms
const FLY_MS = 520;
const SETTLE_MS = 260;
const PUSH_R = 34;
const BUCKETS = 8;
const MAX_GRAINS = 2600;

/** A small seeded generator, so a spoiler's dust is the same on every rebuild. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function seed(boxes: number[], density: number, block: boolean, key: number): Grains {
  const per = block ? 26 : 8;
  const counts: number[] = [];
  let total = 0;
  for (let i = 0; i < boxes.length; i += 4) {
    const c = Math.max(4, Math.round(((boxes[i + 2]! * boxes[i + 3]!) / per) * density));
    counts.push(c);
    total += c;
  }
  const scale = total > MAX_GRAINS ? MAX_GRAINS / total : 1;
  const n = counts.reduce((a, c) => a + Math.max(2, Math.floor(c * scale)), 0);
  const g: Grains = { n, x: new Float32Array(n), y: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), ox: new Float32Array(n), oy: new Float32Array(n), ovx: new Float32Array(n), ovy: new Float32Array(n), rate: new Float32Array(n), phase: new Float32Array(n), size: new Float32Array(n), delay: new Float32Array(n), freed: new Uint8Array(n), box: new Uint16Array(n) };
  const r = rng(key);
  let k = 0;
  counts.forEach((c, b) => {
    const m = Math.max(2, Math.floor(c * scale));
    const [bx, by, bw, bh] = boxes.slice(b * 4, b * 4 + 4) as [number, number, number, number];
    for (let i = 0; i < m; i++, k++) {
      g.x[k] = bx + r() * bw;
      g.y[k] = by + r() * bh;
      const a = r() * Math.PI * 2;
      const sp = 4 + r() * 9; // px per second
      g.vx[k] = Math.cos(a) * sp;
      g.vy[k] = Math.sin(a) * sp * 0.6;
      g.rate[k] = 1.5 + r() * 4;
      g.phase[k] = r() * Math.PI * 2;
      g.size[k] = block ? 1.1 + r() * 1 : 0.9 + r() * 0.9;
      g.box[k] = b;
    }
  });
  return g;
}

/** A spoiler's line boxes (one box for a block) in scope coordinates, flattened as x, y, w, h. */
function readBoxes(el: HTMLElement, block: boolean, base: DOMRect): number[] {
  const rects = block ? [el.getBoundingClientRect()] : Array.from(el.getClientRects());
  const boxes: number[] = [];
  for (const r of rects) if (r.width > 1 && r.height > 1) boxes.push(r.left - base.left, r.top - base.top, r.width, r.height);
  return boxes;
}

export interface SpoilerDustProps {
  /** Any content; place SpoilerItem elements wherever they are needed. */
  children: ReactNode;
  /** How thick the dust is, 0.3 to 2. Default 1. */
  grain?: number;
  /** How fast it drifts and twinkles. Default 1. */
  drift?: number;
  /** Stops the drift and the flicker. Input still disturbs the grains. */
  paused?: boolean;
  /** Announced (politely) when the user shows or hides a spoiler. */
  formatStatus?: (label: string, open: boolean) => string;
  className?: string;
  style?: CSSProperties;
}

const DEFAULT_STATUS = (label: string, open: boolean) => `${label.charAt(0).toUpperCase()}${label.slice(1)} ${open ? "shown" : "hidden"}`;

export function SpoilerDust({ children, grain = 1, drift = 1, paused = false, formatStatus = DEFAULT_STATUS, className, style }: SpoilerDustProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const entries = useRef(new Map<string, Entry>());
  const raf = useRef(0);
  const last = useRef(0);
  const clock = useRef(0);
  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const pointer = useRef<{ x: number; y: number; vx: number; vy: number; t: number } | null>(null);
  const visible = useRef(true);
  const settings = useRef({ grain, drift, paused });
  const [status, setStatus] = useState("");
  const formatRef = useRef(formatStatus);
  useLayoutEffect(() => {
    settings.current = { grain: Math.min(2, Math.max(0.3, grain)), drift: Math.max(0, drift), paused };
    formatRef.current = formatStatus;
  });

  const keyOf = useCallback((id: string) => {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
    return h;
  }, []);

  /** Line boxes, colour and fresh grains for one spoiler. */
  const measure = useCallback(
    (id: string, e: Entry) => {
      const root = rootRef.current;
      if (!root) return;
      e.boxes = readBoxes(e.el, e.block, root.getBoundingClientRect());
      e.color = getComputedStyle(e.el).color;
      // A rebuild mid-toggle lands it: the dust is whole again, or gone.
      if (e.phase === "hiding") e.phase = "hidden";
      if (e.phase === "revealing") e.phase = "shown";
      if (e.veil) {
        e.veil.style.maskImage = e.veil.style.webkitMaskImage = "";
        e.veil.style.visibility = e.phase === "shown" ? "hidden" : "visible";
      }
      e.grains = e.phase === "hidden" && e.boxes.length ? seed(e.boxes, settings.current.grain, e.block, keyOf(id)) : null;
    },
    [keyOf],
  );

  const draw = useCallback(() => {
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const { w, h, dpr } = size.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const t = clock.current / 1000;
    const now = performance.now();
    const buckets: number[][] = Array.from({ length: BUCKETS }, () => []);
    for (const e of entries.current.values()) {
      const g = e.grains;
      if (!g) continue;
      for (const b of buckets) b.length = 0;
      const since = now - e.t0;
      for (let i = 0; i < g.n; i++) {
        let a = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(g.phase[i]! + t * g.rate[i]!));
        if (e.phase === "revealing") {
          const free = since - g.delay[i]!;
          if (free > 0) a *= Math.max(0, 1 - free / FLY_MS);
        } else if (e.phase === "hiding") {
          const shown = since - g.delay[i]!;
          a *= shown <= 0 ? 0 : Math.min(1, shown / SETTLE_MS);
        }
        if (a <= 0.02) continue;
        buckets[Math.min(BUCKETS - 1, Math.floor(a * BUCKETS))]!.push(i);
      }
      ctx.fillStyle = e.color;
      buckets.forEach((list, b) => {
        if (!list.length) return;
        ctx.globalAlpha = (b + 0.5) / BUCKETS;
        for (const i of list) {
          const s = g.size[i]!;
          ctx.fillRect(g.x[i]! + g.ox[i]! - s / 2, g.y[i]! + g.oy[i]! - s / 2, s, s);
        }
      });
    }
    ctx.globalAlpha = 1;
  }, []);

  // The loop schedules itself through a ref, so the frame callback always runs the latest tick.
  const frame = useRef<FrameRequestCallback>(() => {});
  const loop = useCallback((now: number) => frame.current(now), []);
  const tick = useCallback(
    (now: number) => {
      raf.current = 0;
      const dt = Math.min(64, now - (last.current || now));
      last.current = now;
      const reduced = prefersReducedMotion();
      const { drift: speed, paused: still } = settings.current;
      const live = !still && !reduced && speed > 0;
      if (live) clock.current += dt * speed;
      const s = dt / 1000;
      const p = pointer.current;
      const stirring = !!p && !reduced && now - p.t < 1200;
      // Only dust keeps the loop awake: with every spoiler shown, it sleeps.
      let moving = false;
      let dusty = false;
      for (const e of entries.current.values()) {
        const g = e.grains;
        if (!g) continue;
        dusty = true;
        if (live) moving = true;
        const since = now - e.t0;
        if (e.phase === "revealing" && since > e.span + FLY_MS) {
          e.phase = "shown";
          e.grains = null;
          if (e.veil) e.veil.style.visibility = "hidden";
          continue;
        }
        if (e.phase === "hiding" && since > e.span + SETTLE_MS) {
          e.phase = "hidden";
          if (e.veil) e.veil.style.maskImage = e.veil.style.webkitMaskImage = "";
        }
        if (e.phase === "revealing" || e.phase === "hiding") moving = true;
        if (e.veil && (e.phase === "revealing" || e.phase === "hiding")) {
          const r = Math.max(0, since * WAVE);
          const { x, y } = e.origin;
          const b = e.boxes;
          const lx = x - (b[0] ?? 0);
          const ly = y - (b[1] ?? 0);
          const mask = e.phase === "revealing" ? `radial-gradient(circle at ${lx}px ${ly}px, transparent ${r}px, black ${r + 28}px)` : `radial-gradient(circle at ${lx}px ${ly}px, black ${r}px, transparent ${r + 28}px)`;
          e.veil.style.maskImage = e.veil.style.webkitMaskImage = mask;
        }
        let energy = 0;
        for (let i = 0; i < g.n; i++) {
          const bi = g.box[i]! * 4;
          const bx = e.boxes[bi]!;
          const by = e.boxes[bi + 1]!;
          const bw = e.boxes[bi + 2]!;
          const bh = e.boxes[bi + 3]!;
          if (e.phase === "revealing" && since > g.delay[i]!) {
            // Let go: fly straight out from the tap point, slowing with drag.
            if (!g.freed[i]) {
              g.freed[i] = 1;
              const dx = g.x[i]! + g.ox[i]! - e.origin.x;
              const dy = g.y[i]! + g.oy[i]! - e.origin.y;
              const d = Math.hypot(dx, dy) || 1;
              const sp = 70 + ((i * 7919) % 100);
              g.vx[i] = (dx / d) * sp;
              g.vy[i] = (dy / d) * sp - 12;
            }
            const drag = Math.exp(-2.6 * s);
            g.vx[i] = g.vx[i]! * drag;
            g.vy[i] = g.vy[i]! * drag;
            g.x[i] = g.x[i]! + g.vx[i]! * s;
            g.y[i] = g.y[i]! + g.vy[i]! * s;
            continue;
          }
          // Not there yet: grains settling in wait for the wave.
          if (e.phase === "hiding" && since < g.delay[i]!) continue;
          if (live) {
            g.x[i] = g.x[i]! + g.vx[i]! * s;
            g.y[i] = g.y[i]! + g.vy[i]! * s;
            if (g.x[i]! < bx || g.x[i]! > bx + bw) {
              g.vx[i] = -g.vx[i]!;
              g.x[i] = Math.min(bx + bw, Math.max(bx, g.x[i]!));
            }
            if (g.y[i]! < by || g.y[i]! > by + bh) {
              g.vy[i] = -g.vy[i]!;
              g.y[i] = Math.min(by + bh, Math.max(by, g.y[i]!));
            }
          }
          // Offset spring (a soft wobble), pushed and dragged by the pointer.
          let ax = -90 * g.ox[i]! - 8 * g.ovx[i]!;
          let ay = -90 * g.oy[i]! - 8 * g.ovy[i]!;
          if (stirring && p) {
            const dx = g.x[i]! + g.ox[i]! - p.x;
            const dy = g.y[i]! + g.oy[i]! - p.y;
            const d = Math.hypot(dx, dy);
            if (d < PUSH_R && d > 0.01) {
              const f = (1 - d / PUSH_R) ** 2;
              ax += (dx / d) * 2600 * f + p.vx * 9 * f;
              ay += (dy / d) * 2600 * f + p.vy * 9 * f;
            }
          }
          g.ovx[i] = g.ovx[i]! + ax * s;
          g.ovy[i] = g.ovy[i]! + ay * s;
          g.ox[i] = g.ox[i]! + g.ovx[i]! * s;
          g.oy[i] = g.oy[i]! + g.ovy[i]! * s;
          energy = Math.max(energy, Math.abs(g.ovx[i]!) + Math.abs(g.ovy[i]!) + Math.abs(g.ox[i]!) + Math.abs(g.oy[i]!));
        }
        if (energy > 0.05) moving = true;
        else if (!live) {
          g.ox.fill(0);
          g.oy.fill(0);
          g.ovx.fill(0);
          g.ovy.fill(0);
        }
      }
      if (stirring && dusty) moving = true;
      draw();
      if (moving && visible.current) raf.current = requestAnimationFrame(loop);
      else last.current = 0;
    },
    [draw, loop],
  );

  useLayoutEffect(() => {
    frame.current = tick;
  }, [tick]);

  const kick = useCallback(() => {
    if (!raf.current && visible.current && typeof requestAnimationFrame !== "undefined") raf.current = requestAnimationFrame(loop);
  }, [loop]);

  const rebuild = useCallback(() => {
    const root = rootRef.current;
    const cv = canvasRef.current;
    if (!root || !cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = root.clientWidth;
    const h = root.clientHeight;
    size.current = { w, h, dpr };
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    for (const [id, e] of entries.current) measure(id, e);
    draw();
    kick();
  }, [measure, draw, kick]);

  // Size, fonts, theme, visibility.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    rebuild();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(rebuild) : null;
    ro?.observe(root);
    const offPaper = onPaper(rebuild, () => canvasRef.current);
    document.fonts?.ready.then(rebuild).catch(() => {});
    const recolor = () => {
      for (const e of entries.current.values()) e.color = getComputedStyle(e.el).color;
      draw();
    };
    const mo = new MutationObserver(recolor);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    mq?.addEventListener("change", recolor);
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([en]) => {
            visible.current = !!en?.isIntersecting && document.visibilityState === "visible";
            if (visible.current) kick();
          })
        : null;
    io?.observe(root);
    const onVis = () => {
      visible.current = document.visibilityState === "visible";
      if (visible.current) kick();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      ro?.disconnect();
      offPaper();
      mo.disconnect();
      mq?.removeEventListener("change", recolor);
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [rebuild, draw, kick]);

  // New settings: a different grain rebuilds the dust; drift and pause wake the loop.
  useEffect(() => {
    rebuild();
  }, [grain, rebuild]);
  useEffect(() => {
    kick();
  }, [drift, paused, kick]);

  const scope = useMemo<Scope>(
    () => ({
      register: (id, el, veil, block, open) => {
        const e: Entry = { el, veil, block, phase: open ? "shown" : "hidden", t0: 0, origin: { x: 0, y: 0 }, boxes: [], grains: null, color: "", span: 0 };
        entries.current.set(id, e);
        if (veil) veil.style.visibility = open ? "hidden" : "visible";
        measure(id, e);
        draw();
        kick();
      },
      unregister: (id) => {
        entries.current.delete(id);
        draw();
      },
      play: (id, open, at) => {
        const e = entries.current.get(id);
        const root = rootRef.current;
        if (!e || !root) return;
        const base = root.getBoundingClientRect();
        e.boxes = readBoxes(e.el, e.block, base);
        e.color = getComputedStyle(e.el).color;
        const boxes = e.boxes;
        // A reveal blows away the dust that is there; a hide brings fresh dust.
        if (!open || !e.grains) e.grains = boxes.length ? seed(boxes, settings.current.grain, e.block, keyOf(id)) : null;
        e.phase = open ? "revealing" : "hiding";
        let cx = 0;
        let cy = 0;
        let x0 = Infinity;
        let x1 = -Infinity;
        for (let i = 0; i < boxes.length; i += 4) {
          x0 = Math.min(x0, boxes[i]!);
          x1 = Math.max(x1, boxes[i]! + boxes[i + 2]!);
          cy += boxes[i + 1]! + boxes[i + 3]! / 2;
        }
        cx = boxes.length ? (x0 + x1) / 2 : 0;
        cy = boxes.length ? cy / (boxes.length / 4) : 0;
        // From the tap point, or from the middle for keys and changes from outside.
        e.origin = at ? { x: at.x - base.left, y: at.y - base.top } : { x: cx, y: cy };
        e.t0 = performance.now();
        const g = e.grains;
        let span = 0;
        if (g) {
          for (let i = 0; i < g.n; i++) {
            const d = Math.hypot(g.x[i]! - e.origin.x, g.y[i]! - e.origin.y);
            g.delay[i] = d / WAVE;
            span = Math.max(span, g.delay[i]!);
            g.freed[i] = 0;
            if (!open) {
              // Settling in: each grain slides the last few px toward its spot.
              const k = 5 / (d || 1);
              g.ox[i] = (g.x[i]! - e.origin.x) * k;
              g.oy[i] = (g.y[i]! - e.origin.y) * k;
              g.ovx[i] = 0;
              g.ovy[i] = 0;
            }
          }
        }
        e.span = span;
        if (e.veil) e.veil.style.visibility = "visible";
        if (prefersReducedMotion()) {
          e.phase = open ? "shown" : "hidden";
          if (open) e.grains = null;
          else if (g) {
            g.ox.fill(0);
            g.oy.fill(0);
          }
          if (e.veil) {
            e.veil.style.maskImage = e.veil.style.webkitMaskImage = "";
            e.veil.style.visibility = open ? "hidden" : "visible";
          }
          draw();
          return;
        }
        kick();
      },
      announce: (label, open) => setStatus(formatRef.current(label, open)),
    }),
    [measure, draw, kick, keyOf],
  );

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const root = rootRef.current;
    if (!root) return;
    const b = root.getBoundingClientRect();
    const x = e.clientX - b.left;
    const y = e.clientY - b.top;
    const prev = pointer.current;
    const dt = prev ? Math.max(1, e.timeStamp - prev.t) : 16;
    pointer.current = { x, y, vx: prev ? ((x - prev.x) / dt) * 1000 : 0, vy: prev ? ((y - prev.y) / dt) * 1000 : 0, t: e.timeStamp };
    kick();
  };

  return (
    <ScopeContext.Provider value={scope}>
      <div ref={rootRef} data-slot="spoiler-dust" onPointerMove={onPointerMove} onPointerLeave={() => (pointer.current = null)} className={cn("relative", className)} style={style}>
        {children}
        <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full" />
        <p className="sr-only" role="status" aria-live="polite">
          {status}
        </p>
      </div>
    </ScopeContext.Provider>
  );
}

export interface SpoilerItemProps {
  /** What to hide: inline words, or (with `block`) a picture or another box. */
  children: ReactNode;
  /** Controlled state. Flipping it from the host animates from the spoiler's centre. */
  open?: boolean;
  /** Initial state when uncontrolled. Default false. */
  defaultOpen?: boolean;
  /** Receives the next state after a tap, click, Enter or Space. */
  onOpenChange?: (open: boolean) => void;
  /** Treats the child as a box (a picture, a chart): a blurred pane covers it below the dust. Size it with className. */
  block?: boolean;
  /** What is hidden, without giving it away: "the ending", "the score". Names the button "Show <label>". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export function SpoilerItem({ children, open: openProp, defaultOpen = false, onOpenChange, block = false, label = "hidden text", className, style }: SpoilerItemProps) {
  const scope = useContext(ScopeContext);
  const id = useId();
  const controlled = openProp !== undefined;
  const [own, setOwn] = useState(defaultOpen);
  const open = controlled ? openProp : own;
  const elRef = useRef<HTMLElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const byUser = useRef(false);
  const played = useRef(open);
  const cb = useRef(onOpenChange);
  useLayoutEffect(() => {
    cb.current = onOpenChange;
  });

  useLayoutEffect(() => {
    const el = elRef.current;
    if (!scope || !el) return;
    scope.register(id, el, veilRef.current, block, played.current);
    return () => scope.unregister(id);
  }, [scope, id, block]);

  useEffect(() => {
    if (!scope || played.current === open) return;
    played.current = open;
    scope.play(id, open, origin.current);
    if (byUser.current) scope.announce(label, open);
    origin.current = null;
    byUser.current = false;
  }, [scope, id, open, label]);

  const toggle = (at: { x: number; y: number } | null) => {
    origin.current = at;
    byUser.current = true;
    const next = !open;
    if (!controlled) setOwn(next);
    cb.current?.(next);
  };
  const onClick = (e: ReactMouseEvent<HTMLElement>) => toggle(e.detail > 0 ? { x: e.clientX, y: e.clientY } : null);
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!e.repeat) toggle(null);
  };

  const common = {
    role: "button",
    tabIndex: 0,
    "aria-pressed": open,
    "aria-label": open ? undefined : `Show ${label}`,
    "data-su-spoiler": open ? "open" : "hidden",
    onClick,
    onKeyDown,
    style,
  } as const;

  if (block)
    return (
      <div ref={elRef as RefObject<HTMLDivElement>} {...common} className={cn("relative block cursor-pointer overflow-hidden text-background outline-none select-none dark:text-foreground", focusRing, className)}>
        {/* Paper knows no backdrop blur: what is hidden is left out there. */}
        <div aria-hidden={!open} inert={!open} className={cn("size-full", !open && "print:invisible")}>
          {children}
        </div>
        <div ref={veilRef} aria-hidden className="pointer-events-none absolute inset-0 bg-foreground/25 backdrop-blur-xl transition-colors [[data-su-spoiler]:focus-visible>&]:bg-foreground/40 dark:bg-background/30" />
      </div>
    );

  return (
    <span
      ref={elRef as RefObject<HTMLSpanElement>}
      {...common}
      className={cn("relative cursor-pointer rounded-[4px] px-0.5 [box-decoration-break:clone] outline-none [-webkit-box-decoration-break:clone]", !open && "bg-current/[0.06] select-none", focusRing, "focus-visible:bg-current/[0.12]", className)}
    >
      <span aria-hidden={!open} inert={!open} className={cn("transition-[opacity,filter] ease-out motion-reduce:transition-none", open ? "opacity-100 blur-0 delay-75 duration-300" : "opacity-0 blur-[3px] duration-150")}>
        {children}
      </span>
    </span>
  );
}

export default SpoilerDust;
