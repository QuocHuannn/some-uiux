"use client";
/** @registry name="particle-hero" type="ui" title="Particle Hero" description="A canvas hero scene of drifting particles: tokens gather into a line of text and loosen again, or a network of agents with orbiting particles and call streams. The pointer parts the particles and a click sends a pulse." */

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { cn, onPaper } from "@/lib/some-uiux/utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export type ParticleScene = "answer" | "network";
export type ParticleStage = "dark" | "light" | "auto";

export interface ParticleHeroProps {
  /** Answer: tokens gather into a line of text and loosen again. Network: agents as glowing cores with orbiting particles. Default "answer". */
  scene?: ParticleScene;
  /** The line the tokens gather into (answer scene). Default "Three agents found the cause." */
  text?: string;
  /** Dark and light are fixed stages that ignore the page theme. Auto follows it. Default "dark". */
  stage?: ParticleStage;
  /** The colour of the formed text, the streaks and the pulse rings. A theme token, a CSS variable or any CSS colour. */
  accent?: string;
  /** Most particles to draw. It can only lower the built-in budget (area based, at most 1600; 700 under 720px wide). */
  count?: number;
  /** Playback speed. Default 1. */
  speed?: number;
  /** The pointer parts the particles and a click or tap sends a pulse. Default true. */
  interactive?: boolean;
  /** Stops the scene where it is. Controlled: pair with onPausedChange. Without it the pause button holds the state. */
  paused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  /** Show the pause button. Default true. */
  pauseButton?: boolean;
  /** How long one frame took to step and draw, in ms, for measuring. Nothing is timed when absent. */
  onFrameTime?: (ms: number) => void;
  /** A click or tap sent a pulse, at this point in the scene's own px. */
  onPulse?: (point: { x: number; y: number }) => void;
  /** The accessible description of the canvas. An empty string marks it decorative. */
  label?: string;
  className?: string;
}

const DEFAULT_TEXT = "Three agents found the cause.";
const DEFAULT_ACCENT = "var(--su-accent, var(--primary))";

const STAGES = {
  dark: { bg: "rgb(10, 11, 16)", fg: "rgb(226, 229, 238)", dark: true },
  light: { bg: "rgb(246, 246, 250)", fg: "rgb(26, 27, 35)", dark: false },
} as const;

type RGB = [number, number, number];

/** Network layout as fractions of the scene: the hub first. */
const NODES: [number, number][] = [
  [0.46, 0.5],
  [0.2, 0.3],
  [0.1, 0.62],
  [0.33, 0.77],
  [0.59, 0.84],
  [0.62, 0.12],
  [0.74, 0.27],
  [0.8, 0.66],
  [0.93, 0.42],
];

/* ── Helpers ── */

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Any CSS colour (tokens, variables, oklch...) as sRGB, resolved on `el` so var() works. */
function resolveColor(el: HTMLElement, css: string): RGB {
  const probe = document.createElement("span");
  probe.style.color = css;
  probe.style.display = "none";
  el.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  el.removeChild(probe);
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [99, 102, 241];
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "#6366f1";
  ctx.fillStyle = computed;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0] ?? 99, d[1] ?? 102, d[2] ?? 241];
}

const luma = ([r, g, b]: RGB) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/** Lifts the accent away from the stage until it reads (towards white on a dark stage, black on a light one). */
function lift(c: RGB, dark: boolean): RGB {
  let out: RGB = [...c];
  const target = dark ? [255, 255, 255] : [0, 0, 0];
  for (let i = 0; i < 12; i++) {
    const l = luma(out);
    if (dark ? l >= 0.55 : l <= 0.38) break;
    out = out.map((v, k) => Math.round(v + ((target[k] ?? 0) - v) * 0.12)) as RGB;
  }
  return out;
}

const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);

interface Dust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  s: number;
  a: number;
  ph: number;
  delay: number;
}

interface Target {
  x: number;
  y: number;
}

interface Pulse {
  x: number;
  y: number;
  t0: number;
}

interface Call {
  from: number;
  to: number;
  t0: number;
}

interface Orbiter {
  node: number;
  r: number;
  w: number;
  ph: number;
  tilt: number;
  s: number;
  a: number;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  if (lines.length === 2) {
    // Two lines: break where the longer one is shortest, so the block reads balanced.
    let best = lines;
    let bestW = Infinity;
    for (let i = 1; i < words.length; i++) {
      const a = words.slice(0, i).join(" ");
      const b = words.slice(i).join(" ");
      const w = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
      if (w < bestW) {
        bestW = w;
        best = [a, b];
      }
    }
    return best;
  }
  return lines;
}

/** Points on a grid that fall on the glyphs of `text`, centred in W x H: the biggest type that fits the particle budget. */
function sampleText(text: string, W: number, H: number, budget: number): Target[] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(W));
  c.height = Math.max(1, Math.round(H));
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  const font = (s: number) => `800 ${s}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;
  const pitch = Math.max(3.4, W / 160);
  let size = Math.max(14, W * 0.092);
  let pts: Target[] = [];
  for (let tries = 0; tries < 24; tries++) {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.font = font(size);
    const lines = wrapLines(ctx, text, W * 0.8);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const lh = size * 1.28;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#000";
    const y0 = H / 2 - ((lines.length - 1) * lh) / 2;
    lines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + i * lh));
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    pts = [];
    for (let y = pitch / 2; y < c.height; y += pitch) for (let x = pitch / 2; x < c.width; x += pitch) if ((data[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3] ?? 0) > 120) pts.push({ x, y });
    if (pts.length <= budget * 0.95 && widest <= W * 0.84 && lines.length * lh <= H * 0.7) break;
    size *= 0.95;
  }
  return pts;
}

const subscribeTheme = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
};

export function ParticleHero({
  scene = "answer",
  text = DEFAULT_TEXT,
  stage = "dark",
  accent = DEFAULT_ACCENT,
  count,
  speed = 1,
  interactive = true,
  paused: pausedProp,
  onPausedChange,
  pauseButton = true,
  onFrameTime,
  onPulse,
  label,
  className,
}: ParticleHeroProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [inner, setInner] = useState(false);
  const paused = pausedProp ?? inner;
  const { live, reduced } = useLive(root, paused);
  const [size, setSize] = useState({ w: 0, h: 0, paper: false });
  // Stage: dark, light, or the page theme.
  const pageDark = useSyncExternalStore(
    subscribeTheme,
    () => document.documentElement.classList.contains("dark"),
    () => true,
  );
  const dark = stage === "auto" ? pageDark : stage === "dark";
  // What the running loop reads: new values reach it without a restart.
  const live2 = useRef({ speed, interactive, onFrameTime, onPulse });
  useEffect(() => {
    live2.current = { speed, interactive, onFrameTime, onPulse };
  });
  const pointer = useRef<{ x: number; y: number; on: boolean; sx: number; sy: number }>({ x: 0, y: 0, on: false, sx: 0, sy: 0 });
  const pulses = useRef<Pulse[]>([]);

  const togglePause = () => {
    const next = !paused;
    if (pausedProp === undefined) setInner(next);
    onPausedChange?.(next);
  };

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => setSize({ w: Math.round(el.clientWidth), h: Math.round(el.clientHeight), paper: window.matchMedia("print").matches });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const offPaper = onPaper(
      () => flushSync(measure),
      () => canvas.current,
    );
    return () => {
      ro.disconnect();
      offPaper();
    };
  }, []);

  const send = useCallback((x: number, y: number) => {
    pulses.current.push({ x, y, t0: performance.now() });
    if (pulses.current.length > 6) pulses.current.shift();
    live2.current.onPulse?.({ x, y });
  }, []);

  useEffect(() => {
    const cv = canvas.current;
    const host = root.current;
    const { w: W, h: H, paper } = size;
    if (!cv || !host || W < 40 || H < 40) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const pal = dark ? STAGES.dark : STAGES.light;
    const fg = resolveColor(host, pal.fg);
    const acc = lift(resolveColor(host, accent), dark);
    const accHot = dark ? ([Math.min(255, acc[0] + 30), Math.min(255, acc[1] + 30), Math.min(255, acc[2] + 30)] as RGB) : acc;
    const rnd = seeded(scene === "answer" ? 7 : 19);

    // Budget: area based, 1600 on desktop, 700 under 720px wide; `count` can only lower it.
    const budget = Math.max(60, Math.min(count ?? Infinity, Math.min(W < 720 ? 700 : 1600, Math.round((W * H) / 145))));

    // Dust (answer: every particle; network: a dim backdrop)
    const nDust = scene === "answer" ? budget : Math.round(budget * 0.3);
    const dust: Dust[] = Array.from({ length: nDust }, () => ({
      x: rnd() * W,
      y: rnd() * H,
      vx: (rnd() - 0.5) * 16,
      vy: (rnd() - 0.5) * 12,
      s: scene === "answer" ? 1.9 + rnd() * 1.5 : 1.3 + rnd() * 1.4,
      a: scene === "answer" ? 0.4 + rnd() * 0.6 : 0.25 + rnd() * 0.6,
      ph: rnd() * Math.PI * 2,
      delay: rnd(),
    }));
    const targets = scene === "answer" ? sampleText(text, W, H, budget) : [];
    // Shuffle which dust becomes which letter, so the swarm interleaves.
    const order = dust.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    const targetOf = new Map<number, Target>();
    targets.slice(0, nDust).forEach((t, i) => targetOf.set(order[i]!, t));

    const nodes = NODES.map(([fx, fy]) => ({ x: fx * W, y: fy * H }));
    const orbit: Orbiter[] = [];
    nodes.forEach((_, n) => {
      const k = n === 0 ? 24 : 12 + Math.floor(rnd() * 6);
      for (let i = 0; i < k; i++) orbit.push({ node: n, r: (n === 0 ? 14 : 9) + rnd() * (n === 0 ? 26 : 22), w: (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 1.1), ph: rnd() * Math.PI * 2, tilt: 0.55 + rnd() * 0.45, s: 1.2 + rnd() * 0.9, a: 0.45 + rnd() * 0.5 });
    });
    const calls: Call[] = [];
    let nextCall = 400;
    const callRnd = seeded(5);

    let raf = 0;
    let t = 0; // scene time in ms, advanced by dt * speed
    let last = performance.now();
    const CYCLE = 7600;

    const draw = (now: number, still: boolean) => {
      const sp = live2.current.speed;
      const interactiveNow = live2.current.interactive;
      const dt = Math.min(64, now - last) * sp;
      last = now;
      if (!still) t += dt;
      const clock = still ? (scene === "answer" ? 4700 : 1500) : t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, W, H);

      // pointer smoothing
      const ptr = pointer.current;
      ptr.sx += (ptr.x - ptr.sx) * 0.25;
      ptr.sy += (ptr.y - ptr.sy) * 0.25;
      const part = interactiveNow && ptr.on && !still;
      const live3 = pulses.current.filter((p) => now - p.t0 < 1500);
      pulses.current = live3;
      const push = (x: number, y: number): [number, number] => {
        let dx = 0;
        let dy = 0;
        if (part) {
          const ex = x - ptr.sx;
          const ey = y - ptr.sy;
          const d = Math.hypot(ex, ey);
          if (d < 90 && d > 0.01) {
            const k = (1 - d / 90) ** 2 * 38;
            dx += (ex / d) * k;
            dy += (ey / d) * k;
          }
        }
        for (const p of live3) {
          const r = (now - p.t0) * 0.32;
          const ex = x - p.x;
          const ey = y - p.y;
          const d = Math.hypot(ex, ey);
          const band = Math.abs(d - r);
          if (band < 40 && d > 0.01) {
            const k = (1 - band / 40) * 22 * (1 - (now - p.t0) / 1500);
            dx += (ex / d) * k;
            dy += (ey / d) * k;
          }
        }
        return [x + dx, y + dy];
      };

      if (scene === "answer") {
        const c = clock % CYCLE;
        // F: 0 scattered, 1 formed
        const gather = clamp01((c - 2200) / 1700);
        const loosen = clamp01((c - 5800) / 1500);
        const base = c < 5800 ? gather : 1 - loosen;
        const sec = clock / 1000;
        for (let i = 0; i < dust.length; i++) {
          const p = dust[i]!;
          const tg = targetOf.get(i);
          const dx = p.x + p.vx * sec + Math.sin(sec * 0.7 + p.ph) * 6;
          const dy = p.y + p.vy * sec + Math.cos(sec * 0.6 + p.ph) * 5;
          let x = ((dx % W) + W) % W;
          let y = ((dy % H) + H) % H;
          let a = p.a * 0.85;
          let col = fg;
          let sz = p.s;
          if (tg) {
            const f = ease(clamp01((base - p.delay * 0.45) / 0.55));
            const arc = Math.sin(f * Math.PI) * 26 * (p.ph > 3.1 ? 1 : -1);
            x = x + (tg.x - x) * f + arc * 0.4;
            y = y + (tg.y - y) * f + arc;
            a = p.a * 0.85 * (1 - f) + 0.95 * f;
            sz = p.s * (1 - f) + 2.7 * f;
            if (f > 0.02) col = [Math.round(fg[0] + (accHot[0] - fg[0]) * f), Math.round(fg[1] + (accHot[1] - fg[1]) * f), Math.round(fg[2] + (accHot[2] - fg[2]) * f)];
          } else if (base > 0) {
            // dust sits back while the text is up
            a *= 1 - 0.55 * base;
          }
          [x, y] = push(x, y);
          ctx.fillStyle = rgba(col, a);
          ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
        }
      } else {
        const sec = clock / 1000;
        for (const p of dust) {
          const dx = p.x + p.vx * 0.6 * sec + Math.sin(sec * 0.5 + p.ph) * 4;
          const dy = p.y + p.vy * 0.6 * sec;
          let [x, y] = [((dx % W) + W) % W, ((dy % H) + H) % H];
          [x, y] = push(x, y);
          ctx.fillStyle = rgba(fg, p.a * (dark ? 0.55 : 0.75));
          ctx.fillRect(x - p.s / 2, y - p.s / 2, p.s * 0.9, p.s * 0.9);
        }
        // calls: a stream of particles from caller to callee
        if (!still) {
          while (nextCall < clock) {
            const from = Math.floor(callRnd() * nodes.length);
            let to = Math.floor(callRnd() * nodes.length);
            if (to === from) to = (to + 1) % nodes.length;
            calls.push({ from, to, t0: nextCall });
            nextCall += 650 + callRnd() * 700;
          }
        }
        const glow = nodes.map(() => 0);
        const activeCalls = still ? [{ from: 0, to: 5, t0: clock - 500 }, { from: 7, to: 0, t0: clock - 300 }] : calls.filter((cl) => clock - cl.t0 < 1500);
        if (!still) {
          calls.length = 0;
          calls.push(...activeCalls);
        }
        for (const cl of activeCalls) {
          const a = nodes[cl.from]!;
          const b = nodes[cl.to]!;
          const prog = (clock - cl.t0) / 1100;
          for (let i = 0; i < 14; i++) {
            const q = prog - i * 0.035;
            if (q < 0 || q > 1) continue;
            const e = ease(q);
            let x = a.x + (b.x - a.x) * e;
            let y = a.y + (b.y - a.y) * e;
            [x, y] = push(x, y);
            ctx.fillStyle = rgba(accHot, (1 - i / 16) * 0.95);
            const s = 2.4 - i * 0.06;
            ctx.fillRect(x - s / 2, y - s / 2, s, s);
          }
          if (prog > 0.85 && prog < 1.4) glow[cl.to] = Math.max(glow[cl.to]!, 1 - (prog - 0.85) / 0.55);
        }
        // glows and cores
        nodes.forEach((n, i) => {
          const r = i === 0 ? 46 : 34;
          const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r + glow[i]! * 14);
          g.addColorStop(0, rgba(acc, (dark ? 0.36 : 0.22) + glow[i]! * 0.25));
          g.addColorStop(1, rgba(acc, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(n.x, n.y, r + glow[i]! * 14, 0, Math.PI * 2);
          ctx.fill();
        });
        for (const o of orbit) {
          const n = nodes[o.node]!;
          const ang = o.ph + sec * o.w;
          let x = n.x + Math.cos(ang) * o.r;
          let y = n.y + Math.sin(ang) * o.r * o.tilt;
          [x, y] = push(x, y);
          ctx.fillStyle = rgba(acc, o.a);
          ctx.fillRect(x - o.s / 2, y - o.s / 2, o.s, o.s);
        }
        nodes.forEach((n, i) => {
          const r = (i === 0 ? 8 : 6) + glow[i]! * 1.5;
          ctx.beginPath();
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
          ctx.fillStyle = rgba(accHot, 1);
          ctx.fill();
        });
      }

      // pulse rings
      for (const p of live3) {
        // A frame's time can be a little before the click it draws; a negative radius would throw and stop the loop.
        const age = Math.max(0, now - p.t0);
        const k = age / 1500;
        ctx.beginPath();
        ctx.arc(p.x, p.y, age * 0.32, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(acc, 0.5 * (1 - k));
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    };

    if (reduced || paper || !live) {
      // Reduced motion, paper or not live: one still frame (the composed scene); a live=false pause keeps the last time.
      if (reduced || paper) draw(performance.now(), true);
      else draw(performance.now(), false);
      return;
    }
    const loop = (now: number) => {
      const m = live2.current.onFrameTime;
      const s0 = m ? performance.now() : 0;
      draw(now, false);
      if (m) m(performance.now() - s0);
      raf = requestAnimationFrame(loop);
    };
    last = performance.now();
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [size, dark, scene, text, accent, count, live, reduced]);

  const decorative = label === "";
  const aria = label ?? (scene === "answer" ? `Particles drift, gather into the words "${text}", then loosen again.` : "A network of agents: glowing cores with orbiting particles, and streams of particles for each call between them.");
  const pal = dark ? STAGES.dark : STAGES.light;

  return (
    <div
      ref={root}
      data-su-ill=""
      data-live={live}
      data-stage={dark ? "dark" : "light"}
      className={cn("relative isolate aspect-[16/9] w-full touch-pan-y overflow-hidden rounded-2xl select-none", className)}
      style={{ background: pal.bg, color: pal.fg }}
      onPointerMove={(e) => {
        if (!interactive) return;
        const r = e.currentTarget.getBoundingClientRect();
        const p = pointer.current;
        p.x = e.clientX - r.left;
        p.y = e.clientY - r.top;
        if (!p.on) {
          p.sx = p.x;
          p.sy = p.y;
        }
        p.on = true;
      }}
      onPointerLeave={() => {
        pointer.current.on = false;
      }}
      onPointerDown={(e) => {
        if (!interactive || (e.target as HTMLElement).closest("button")) return;
        const r = e.currentTarget.getBoundingClientRect();
        send(e.clientX - r.left, e.clientY - r.top);
      }}
    >
      <canvas ref={canvas} role={decorative ? undefined : "img"} aria-label={decorative ? undefined : aria} aria-hidden={decorative ? true : undefined} className="absolute inset-0 block" style={{ width: size.w || "100%", height: size.h || "100%" }} />
      {pauseButton && (
        <button
          type="button"
          aria-pressed={paused}
          aria-label={paused ? "Play animation" : "Pause animation"}
          onClick={togglePause}
          className="absolute right-3 bottom-3 grid size-8 place-items-center rounded-[9px] bg-black/0 text-current opacity-70 shadow-[0_0_0_1px_color-mix(in_srgb,currentColor_22%,transparent)] transition-[opacity,background-color] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-[color-mix(in_srgb,currentColor_10%,transparent)] hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="currentColor">
            {paused ? <path d="M5 3l8 5-8 5z" /> : <path d="M4.5 3h2.4v10H4.5zM9.1 3h2.4v10H9.1z" />}
          </svg>
        </button>
      )}
    </div>
  );
}
