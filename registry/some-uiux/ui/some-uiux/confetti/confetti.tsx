"use client";
/** @registry name="confetti" type="ui" title="Confetti" description="A burst of confetti for a moment worth marking: a finished setup, a first deploy, a goal reached. fireConfetti() bursts over the page from a point or an element, <Confetti> keeps it inside a box with an imperative fire(), and ConfettiButton bursts from itself. Zero-dependency canvas with count, angle, spread, velocity, gravity, colours and shapes; frame-rate independent, pauses offscreen, skipped with reduced motion." */

// Adapted from magicuidesign/magicui (MIT, © Magic UI) apps/www/registry/magicui/confetti.tsx @2ef6969.
// The upstream wraps the canvas-confetti package; this is a zero-dependency canvas rewrite of the same options.

/**
 * Confetti, three ways in:
 *  - `fireConfetti(options)` bursts over the whole page, on a fixed canvas that is created on demand and removed
 *    when the last piece has fallen. `from` takes an element to burst from its centre.
 *  - `<Confetti ref>` is a canvas that fills its `relative` parent, with `ref.current.fire(options)` and `reset()`,
 *    so the burst stays inside a card or a panel.
 *  - `<ConfettiButton>` is a Button that bursts from itself when clicked.
 *
 * The canvas is decorative (aria-hidden, no pointer events): announce the success itself in text. Each burst is a
 * few seconds long, drawn by one rAF loop per canvas that stops when nothing is left. Physics run per 60fps tick,
 * scaled by the real frame time, so 120Hz screens do not double the speed. A box canvas pauses while offscreen.
 * With reduced motion nothing is drawn and fire() resolves at once.
 */
import { useEffect, useImperativeHandle, useRef, type CSSProperties, type MouseEvent, type Ref } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button, type ButtonProps } from "../button";

export type ConfettiShape = "square" | "strip" | "circle";

export interface ConfettiOptions {
  /** Number of pieces. Default 80. */
  count?: number;
  /** Launch direction in degrees: 90 is straight up, 0 right, 180 left, 270 down. Default 90. */
  angle?: number;
  /** How wide the burst fans out, in degrees. Default 60. */
  spread?: number;
  /** Launch speed in px per tick (each piece gets 50% to 150% of it). Default 34. */
  velocity?: number;
  /** Fall speed added per tick, in px. 1 is a normal fall, 0 floats. Default 1. */
  gravity?: number;
  /** Share of the speed kept per tick, 0..1. Lower stops sooner. Default 0.9. */
  decay?: number;
  /** Sideways drift per tick in px; negative drifts left. Default 0. */
  drift?: number;
  /** Lifetime in ticks (60 per second). Default 200. */
  ticks?: number;
  /** Where the burst starts, as fractions of the canvas: { x: 0.5, y: 0.5 } is the centre. Default the centre. */
  origin?: { x: number; y: number };
  /** Burst from the centre of this element instead of `origin`. */
  from?: Element | null;
  /** Piece colours. Default CONFETTI_COLORS. */
  colors?: string[];
  /** Piece shapes, picked at random. Default ["square", "strip"]. */
  shapes?: ConfettiShape[];
  /** Size of the pieces. Default 1. */
  scalar?: number;
}

/** Our accent, four agent colours and amber: they read on light and dark surfaces alike. */
export const CONFETTI_COLORS = ["#6366f1", "#0ea5e9", "#14b8a6", "#ec4899", "#8b5cf6", "#f59e0b"];
/** The most pieces one canvas keeps; the oldest go first when a burst would pass it. */
export const CONFETTI_MAX = 700;

/* ── Pure helpers (exported for tests) ── */

export interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  decay: number;
  gravity: number;
  drift: number;
  /** Ticks lived and the lifetime. */
  age: number;
  life: number;
  rot: number;
  spin: number;
  /** The 3D flip: its phase and speed. */
  tilt: number;
  tiltSpeed: number;
  wobble: number;
  wobbleSpeed: number;
  w: number;
  h: number;
  shape: ConfettiShape;
  color: string;
}

const pick = <T,>(list: T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))] as T;

/** One piece of a burst at (x, y) in canvas px. `rand` is injectable for tests. */
export function makePiece(x: number, y: number, o: ConfettiOptions, rand: () => number = Math.random): Piece {
  const angle = ((o.angle ?? 90) * Math.PI) / 180;
  const spread = ((o.spread ?? 60) * Math.PI) / 180;
  const a = angle + (rand() - 0.5) * spread;
  const v = (o.velocity ?? 34) * (0.5 + rand());
  const s = Math.max(0.2, o.scalar ?? 1);
  const shape = pick<ConfettiShape>(o.shapes?.length ? o.shapes : ["square", "strip"], rand());
  const w = (shape === "strip" ? 4 : 8) * s;
  const h = (shape === "strip" ? 13 : 8) * s;
  return {
    x,
    y,
    // Canvas y grows downward, so "up" is a negative vy.
    vx: Math.cos(a) * v,
    vy: -Math.sin(a) * v,
    decay: Math.min(1, Math.max(0, o.decay ?? 0.9)),
    gravity: (o.gravity ?? 1) * 3,
    drift: o.drift ?? 0,
    age: 0,
    life: Math.max(10, (o.ticks ?? 200) * (0.85 + rand() * 0.3)),
    rot: rand() * Math.PI * 2,
    spin: (rand() - 0.5) * 0.3,
    tilt: rand() * Math.PI * 2,
    tiltSpeed: 0.08 + rand() * 0.12,
    wobble: rand() * Math.PI * 2,
    wobbleSpeed: 0.05 + rand() * 0.06,
    w,
    h,
    shape,
    color: pick(o.colors?.length ? o.colors : CONFETTI_COLORS, rand()),
  };
}

/**
 * Advance a piece by `n` ticks (n = elapsed ms / 16.67). The speed decays and gravity pulls down at a constant
 * rate, so it climbs, slows and falls like paper. Returns false once its life is over.
 */
export function stepPiece(p: Piece, n: number): boolean {
  const k = Math.pow(p.decay, n);
  p.vx *= k;
  p.vy *= k;
  p.x += (p.vx + p.drift + Math.cos(p.wobble) * 0.6) * n;
  p.y += (p.vy + p.gravity) * n;
  p.rot += p.spin * n;
  p.tilt += p.tiltSpeed * n;
  p.wobble += p.wobbleSpeed * n;
  p.age += n;
  return p.age < p.life;
}

/** Opacity of a piece: full until the last 30% of its life, then fading to 0. */
export const pieceAlpha = (p: Piece) => Math.max(0, Math.min(1, (1 - p.age / p.life) / 0.3));

const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── Canvas engine ── */

export interface ConfettiEngine {
  fire: (options?: ConfettiOptions) => Promise<void>;
  reset: () => void;
  /** Hold the loop (offscreen) without dropping pieces. */
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

/**
 * Draws bursts on `canvas`, sized to its CSS box (`fixed` sizes it to the viewport). `onIdle` runs when the last
 * piece is gone.
 */
export function createConfettiEngine(canvas: HTMLCanvasElement, { fixed = false, onIdle }: { fixed?: boolean; onIdle?: () => void } = {}): ConfettiEngine {
  const ctx = canvas.getContext("2d");
  let pieces: Piece[] = [];
  let waiters: (() => void)[] = [];
  let raf = 0;
  let last = 0;
  let paused = false;
  let dpr = 1;
  let cw = 0;
  let ch = 0;

  const size = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cw = fixed ? window.innerWidth : canvas.clientWidth;
    ch = fixed ? window.innerHeight : canvas.clientHeight;
    const w = Math.max(1, Math.round(cw * dpr));
    const h = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
  };
  const ro = !fixed && typeof ResizeObserver !== "undefined" ? new ResizeObserver(size) : null;
  ro?.observe(canvas);
  if (fixed) window.addEventListener("resize", size);
  size();

  const done = () => {
    const w = waiters;
    waiters = [];
    for (const r of w) r();
    onIdle?.();
  };
  const draw = () => {
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pieces) {
      // Rotate, then flatten along y by the flip, so the piece seems to tumble in 3D.
      const flip = Math.cos(p.tilt);
      const c = Math.cos(p.rot);
      const s = Math.sin(p.rot);
      ctx.setTransform(dpr * c, dpr * s, -dpr * s * flip, dpr * c * flip, dpr * p.x, dpr * p.y);
      ctx.globalAlpha = pieceAlpha(p);
      ctx.fillStyle = p.color;
      if (p.shape === "circle") {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    ctx.globalAlpha = 1;
  };
  const tick = (t: number) => {
    raf = 0;
    if (paused) return;
    // Ticks since the last frame; capped so a stalled tab does not teleport the pieces.
    const n = last ? Math.min(3, (t - last) / (1000 / 60)) : 1;
    last = t;
    pieces = pieces.filter((p) => stepPiece(p, n) && p.y < ch + 40 && p.x > -60 && p.x < cw + 60);
    draw();
    if (pieces.length) raf = requestAnimationFrame(tick);
    else {
      last = 0;
      done();
    }
  };
  const run = () => {
    if (!raf && !paused) raf = requestAnimationFrame(tick);
  };

  return {
    fire(options = {}) {
      if (reducedMotion() || !ctx) return Promise.resolve();
      size();
      let x = (options.origin?.x ?? 0.5) * cw;
      let y = (options.origin?.y ?? 0.5) * ch;
      if (options.from) {
        const r = options.from.getBoundingClientRect();
        const box = fixed ? { left: 0, top: 0 } : canvas.getBoundingClientRect();
        x = r.left + r.width / 2 - box.left;
        y = r.top + r.height / 2 - box.top;
      }
      const count = Math.max(0, Math.min(CONFETTI_MAX, Math.round(options.count ?? 80)));
      for (let i = 0; i < count; i++) pieces.push(makePiece(x, y, options));
      if (pieces.length > CONFETTI_MAX) pieces = pieces.slice(pieces.length - CONFETTI_MAX);
      const finished = new Promise<void>((resolve) => waiters.push(resolve));
      run();
      return finished;
    },
    reset() {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
      pieces = [];
      if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      done();
    },
    setPaused(next) {
      paused = next;
      last = 0;
      if (!paused && pieces.length) run();
    },
    destroy() {
      this.reset();
      ro?.disconnect();
      if (fixed) window.removeEventListener("resize", size);
    },
  };
}

/* ── Page-wide burst ── */

let page: { canvas: HTMLCanvasElement; engine: ConfettiEngine } | null = null;

/**
 * Burst confetti over the whole page. Resolves when the burst has fallen (at once with reduced motion). The fixed
 * canvas is added on the first call and removed when idle.
 */
export function fireConfetti(options: ConfettiOptions = {}): Promise<void> {
  if (typeof document === "undefined" || reducedMotion()) return Promise.resolve();
  if (!page) {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.dataset.slot = "confetti";
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000";
    document.body.appendChild(canvas);
    const engine = createConfettiEngine(canvas, {
      fixed: true,
      onIdle: () => {
        if (page?.canvas !== canvas) return;
        page = null;
        engine.destroy();
        canvas.remove();
      },
    });
    page = { canvas, engine };
  }
  return page.engine.fire(options);
}

/* ── Box canvas ── */

export interface ConfettiHandle {
  /** Burst with these options on top of the component's `options`. */
  fire: (options?: ConfettiOptions) => Promise<void>;
  /** Clear every piece at once. */
  reset: () => void;
}

export interface ConfettiProps {
  ref?: Ref<ConfettiHandle>;
  /** Defaults for every burst from this canvas. */
  options?: ConfettiOptions;
  /** Burst once on mount. Default false. */
  autoFire?: boolean;
  /** Classes for the canvas. Default: fills its `relative` parent. */
  className?: string;
  style?: CSSProperties;
}

export function Confetti({ ref, options, autoFire = false, className, style }: ConfettiProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ConfettiEngine | null>(null);
  const defaults = useRef(options);
  useEffect(() => {
    defaults.current = options;
  });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const e = createConfettiEngine(el);
    engine.current = e;
    // Pause offscreen; pieces wait where they are.
    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((entries) => e.setPaused(!entries.some((x) => x.isIntersecting)));
    io?.observe(el);
    if (autoFire) void e.fire(defaults.current);
    return () => {
      io?.disconnect();
      e.destroy();
      engine.current = null;
    };
    // autoFire only matters on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      fire: (o) => engine.current?.fire({ ...defaults.current, ...o }) ?? Promise.resolve(),
      reset: () => engine.current?.reset(),
    }),
    [],
  );

  return <canvas ref={canvas} aria-hidden="true" data-slot="confetti" className={cn("pointer-events-none absolute inset-0 size-full", className)} style={style} />;
}

/* ── Button ── */

export interface ConfettiButtonProps extends ButtonProps {
  /** Burst options; the burst starts at the button's centre. */
  options?: ConfettiOptions;
}

/** A Button that bursts confetti over the page from itself on click (unless onClick calls preventDefault). */
export function ConfettiButton({ options, onClick, ...props }: ConfettiButtonProps) {
  return (
    <Button
      {...props}
      onClick={(e: MouseEvent<HTMLButtonElement>) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        void fireConfetti({ ...options, from: e.currentTarget });
      }}
    />
  );
}

export default Confetti;
