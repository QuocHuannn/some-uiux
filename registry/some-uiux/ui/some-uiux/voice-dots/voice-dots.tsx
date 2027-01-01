"use client";
/* Voice Dots: a strip of tiny dots on a canvas that shows what a voice agent is doing. Drift while idle, a wave while it
   listens, a scanning band while it thinks, a pulse while it speaks and a ripple when it is done. The canvas is decorative
   (aria-hidden, no pointer events): say the state in text next to it. */

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";
import { cn, onPaper } from "@/lib/some-uiux/utils";

export type VoiceDotsState = "idle" | "listening" | "thinking" | "speaking" | "done";

export interface VoiceDotsHandle {
  /** A quick spike and ripple from this x (a click's clientX), or from the centre. */
  pulse: (clientX?: number) => void;
}

export interface VoiceDotsProps {
  state?: VoiceDotsState;
  /** Voice loudness 0 to 1 from your app. */
  level?: number;
  rows?: number;
  dotSize?: number;
  gap?: number;
  /** "accent", "gradient" (blue to rose to amber) or your own colours left to right. */
  colors?: "accent" | "gradient" | string[];
  /** With several colours, a soft wash rising this many px above the strip. 0 turns it off. */
  tint?: number;
  /** Fades both ends over this many px. */
  fade?: number;
  /** Colours the whole strip moves through, one at a time. Replaces colors while set. */
  cycle?: string[];
  cycleMs?: number;
  pointer?: boolean;
  /** Columns each side the pointer reaches. */
  pointerReach?: number;
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
}

export const VOICE_DOTS_GRADIENT = ["#5b8def", "#8f6cf0", "#e2609c", "#f29a4a"];
export const VOICE_DOTS_SEA = ["#2f6fe0", "#1fa9c9", "#35c79a"];

type RGB = [number, number, number];
const BLEND_MS = 420;
const DONE_MS = 2000;
const PULSE_MS = 1100;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const gauss = (x: number, w: number) => Math.exp(-(x * x) / (w * w));

/** Any CSS colour (tokens included) to rgb, read through a probe element inside `host`. */
function resolveColors(host: HTMLElement, list: string[]): RGB[] {
  const probe = document.createElement("span");
  probe.style.display = "none";
  host.appendChild(probe);
  const out = list.map((c) => {
    probe.style.color = "";
    probe.style.color = c;
    const m = getComputedStyle(probe).color.match(/[\d.]+/g);
    return (m ? [Number(m[0]), Number(m[1]), Number(m[2])] : [120, 120, 130]) as RGB;
  });
  probe.remove();
  return out;
}

const mixRGB = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function sample(cs: RGB[], u: number): RGB {
  if (cs.length === 1) return cs[0];
  const p = clamp01(u) * (cs.length - 1);
  const i = Math.min(cs.length - 2, Math.floor(p));
  return mixRGB(cs[i], cs[i + 1], p - i);
}

/** How many rows a column lights (0 to 1) for a state at time t (s), u across the strip, level 0 to 1. */
function shape(state: VoiceDotsState, u: number, t: number, level: number, sinceDone: number): number {
  const base = 0.12;
  switch (state) {
    case "idle":
      return base + 0.05 * (0.5 + 0.5 * Math.sin(u * 9 + t * 0.8));
    case "listening": {
      const wave = 0.5 + 0.5 * Math.sin(u * 13 - t * 3.2) * (0.55 + 0.45 * Math.sin(u * 4.3 + t * 1.1));
      const rough = 0.5 + 0.5 * Math.sin(u * 37 + t * 5.1);
      return base + (0.22 + 0.66 * level) * (0.75 * wave + 0.25 * rough);
    }
    case "thinking": {
      const p = 0.5 + 0.5 * Math.sin(t * 1.5);
      return base + 0.82 * gauss(u - p, 0.055);
    }
    case "speaking": {
      const d = Math.abs(u - 0.5);
      const breath = 0.62 + 0.38 * Math.sin(t * 4.2);
      return base + (0.3 + 0.6 * level) * breath * gauss(d, 0.34) * (0.85 + 0.15 * Math.sin(u * 22 - t * 2));
    }
    case "done": {
      const e = Math.min(1, sinceDone / DONE_MS);
      const d = Math.abs(u - 0.5);
      return base + 0.8 * (1 - e) * gauss(d - e * 0.55, 0.06);
    }
  }
}

export const VoiceDots = forwardRef<VoiceDotsHandle, VoiceDotsProps>(function VoiceDots(
  {
    state = "idle",
    level = 0,
    rows = 4,
    dotSize = 3,
    gap = 3,
    colors = "accent",
    tint = 24,
    fade = 0,
    cycle,
    cycleMs = 3000,
    pointer = true,
    pointerReach = 1.5,
    paused = false,
    className,
    style,
  },
  ref,
) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // Everything the frame loop reads lives in one ref, so props never restart it.
  const live = useRef({ state, level, rows, dotSize, gap, tint, fade, pointer, pointerReach, paused, cycleMs });
  useEffect(() => {
    live.current = { state, level, rows, dotSize, gap, tint, fade, pointer, pointerReach, paused, cycleMs };
  });
  const sim = useRef({
    from: [] as number[],
    amps: [] as number[],
    blendAt: -1e9,
    doneAt: 0,
    lastState: state,
    lvl: 0,
    px: -1,
    pull: 0,
    pullV: 0,
    over: false,
    pulses: [] as { x: number; at: number }[],
    palette: [] as RGB[],
    cyclePalette: [] as RGB[],
    width: 0,
    draw: () => {},
  });

  useImperativeHandle(ref, () => ({
    pulse(clientX?: number) {
      const el = canvas.current;
      const s = sim.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = clientX === undefined || r.width === 0 ? 0.5 : clamp01((clientX - r.left) / r.width);
      s.pulses.push({ x, at: performance.now() });
      s.draw();
    },
  }));

  // Resolve colours whenever they or the theme change.
  const key = JSON.stringify([colors, cycle]);
  useEffect(() => {
    const host = wrap.current;
    if (!host) return;
    const resolve = () => {
      const list = colors === "accent" ? ["var(--su-accent, var(--primary))"] : colors === "gradient" ? VOICE_DOTS_GRADIENT : colors;
      sim.current.palette = resolveColors(host, list.length ? list : ["currentColor"]);
      sim.current.cyclePalette = cycle?.length ? resolveColors(host, cycle) : [];
      sim.current.draw();
    };
    resolve();
    const mo = new MutationObserver(resolve);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    return () => mo.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // State changes: snapshot the current shape and blend from it.
  useEffect(() => {
    const s = sim.current;
    if (s.lastState === state) return;
    s.from = s.amps.slice();
    s.blendAt = performance.now();
    if (state === "done") s.doneAt = performance.now();
    s.lastState = state;
    s.draw();
  }, [state]);

  useEffect(() => {
    const el = canvas.current;
    const host = wrap.current;
    if (!el || !host) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const s = sim.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let visible = true;
    let last = performance.now();
    const start = last;

    const frame = (now: number) => {
      raf = 0;
      const L = live.current;
      const dt = Math.min(64, now - last);
      last = now;
      const reduced = reduce.matches;
      const w = el.clientWidth;
      const pitch = L.dotSize + L.gap;
      const stripH = L.rows * pitch - L.gap;
      const tintH = s.palette.length > 1 || s.cyclePalette.length > 1 ? L.tint : 0;
      const h = stripH + tintH;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
        el.style.height = `${h}px`;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const cols = Math.max(1, Math.floor((w + L.gap) / pitch));
      const offX = (w - (cols * pitch - L.gap)) / 2;
      const t = reduced ? 0 : (now - start) / 1000;

      // Level: fast up, slow down.
      const target = clamp01(L.level);
      const k = 1 - Math.exp(-dt / (target > s.lvl ? 40 : 220));
      s.lvl += (target - s.lvl) * k;

      // Pointer pull on a spring.
      const pullTarget = L.pointer && s.over && !reduced ? 1 : 0;
      const acc = (pullTarget - s.pull) * 0.012 - s.pullV * 0.18;
      s.pullV += acc * dt;
      s.pull = Math.max(0, s.pull + s.pullV * (dt / 16));

      const blend = reduced ? 1 : ease(clamp01((now - s.blendAt) / BLEND_MS));
      const sinceDone = reduced ? DONE_MS : now - s.doneAt;
      s.pulses = s.pulses.filter((p) => now - p.at < PULSE_MS);
      if (s.amps.length !== cols) s.amps = new Array(cols).fill(0.12);

      // Palette, cycling when asked.
      let pal = s.palette;
      if (s.cyclePalette.length) {
        if (reduced || s.cyclePalette.length === 1) pal = [s.cyclePalette[0]];
        else {
          const span = (now - start) / L.cycleMs;
          const i = Math.floor(span) % s.cyclePalette.length;
          const into = (span % 1) * L.cycleMs;
          const fadeIn = clamp01((into - (L.cycleMs - 600)) / 600);
          pal = [mixRGB(s.cyclePalette[i], s.cyclePalette[(i + 1) % s.cyclePalette.length], ease(fadeIn))];
        }
      }
      if (!pal.length) pal = [[120, 120, 130]];

      // Tint: a soft wash rising into the surface above.
      if (tintH > 0) {
        // One horizontal spread of the palette, then masked to fade out upward.
        const across = ctx.createLinearGradient(0, 0, w, 0);
        const steps = Math.max(2, pal.length);
        for (let i = 0; i < steps; i++) {
          const [r, g, b] = sample(pal, i / (steps - 1));
          across.addColorStop(i / (steps - 1), `rgba(${r | 0},${g | 0},${b | 0},${0.16 + 0.1 * s.lvl})`);
        }
        ctx.fillStyle = across;
        ctx.fillRect(0, 0, w, h);
        const up = ctx.createLinearGradient(0, h, 0, 0);
        up.addColorStop(0, "rgba(0,0,0,1)");
        up.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalCompositeOperation = "destination-in";
        ctx.fillStyle = up;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = "source-over";
      }

      const pc = s.px >= 0 ? (s.px - offX) / pitch : -99;
      const reach = Math.max(0.5, L.pointerReach);
      for (let c = 0; c < cols; c++) {
        const u = cols === 1 ? 0.5 : c / (cols - 1);
        let a = shape(L.state, u, t, s.lvl, sinceDone);
        if (blend < 1) a = (s.from[c] ?? 0.12) + (a - (s.from[c] ?? 0.12)) * blend;
        s.amps[c] = a;
        for (const p of s.pulses) {
          const e = (now - p.at) / PULSE_MS;
          a += 0.9 * (1 - e) * (gauss(u - p.x, 0.02 + 0.03 * (1 - e)) * (e < 0.2 ? 1 : 0.3) + gauss(Math.abs(u - p.x) - e * 0.45, 0.035));
        }
        if (s.pull > 0.001) a = Math.max(a, s.pull * gauss(c - pc, reach + 0.5));
        a = clamp01(a);
        if (reduced) a = Math.min(a, 0.12 + 0.5 * s.lvl);

        const [r, g, b] = sample(pal, u);
        const x = offX + c * pitch + L.dotSize / 2;
        let edge = 1;
        if (L.fade > 0) edge = clamp01(Math.min(x, w - x) / L.fade);
        const lit = a * L.rows;
        for (let row = 0; row < L.rows; row++) {
          const on = clamp01(lit - row);
          const alpha = (0.1 + 0.9 * on * (row === 0 ? 1 : 0.92)) * edge * (reduced ? 0.55 + 0.45 * s.lvl + 0.3 : 1);
          if (alpha < 0.01) continue;
          ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${Math.min(1, alpha)})`;
          const y = h - row * pitch - L.dotSize / 2;
          ctx.beginPath();
          ctx.arc(x, y, L.dotSize / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const still = reduced && s.pulses.length === 0 && Math.abs(target - s.lvl) < 0.002;
      if (!L.paused && visible && !still) raf = requestAnimationFrame(frame);
    };

    s.draw = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && document.visibilityState === "visible";
      if (visible) s.draw();
    });
    io.observe(host);
    const onVis = () => {
      visible = document.visibilityState === "visible";
      if (visible) s.draw();
    };
    document.addEventListener("visibilitychange", onVis);
    const ro = new ResizeObserver(() => s.draw());
    ro.observe(host);
    const offPaper = onPaper(
      () => {
        cancelAnimationFrame(raf);
        frame(performance.now());
      },
      () => el,
    );

    // The pointer is read on the nearest [data-voice-dots-host], else the parent.
    const target = (host.closest("[data-voice-dots-host]") as HTMLElement | null) ?? host.parentElement ?? host;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      s.px = e.clientX - el.getBoundingClientRect().left;
      s.over = true;
      s.draw();
    };
    const leave = () => {
      s.over = false;
      s.draw();
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerleave", leave);
    s.draw();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      offPaper();
      document.removeEventListener("visibilitychange", onVis);
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerleave", leave);
    };
  }, []);

  // A paused strip holds the frame; unpausing or a new level restarts the loop.
  useEffect(() => {
    if (!paused) sim.current.draw();
  }, [paused, level, rows, dotSize, gap, tint, fade, pointer]);

  return (
    <div ref={wrap} aria-hidden className={cn("pointer-events-none relative w-full", className)} style={style}>
      <canvas ref={canvas} className="block w-full" style={{ height: rows * (dotSize + gap) - gap }} />
    </div>
  );
});

export interface UseMicLevelOptions {
  floorDb?: number;
  ceilDb?: number;
  fps?: number;
}

/**
 * A smoothed level 0 to 1 (fast up, slower down) from a stream your app already has; 0 without one. Never asks for the
 * microphone. Input at floorDb reads 0 and at ceilDb 1; fps is how often a new level reaches React.
 */
export function useMicLevel(stream: MediaStream | null, { floorDb = -60, ceilDb = -12, fps = 30 }: UseMicLevelOptions = {}): number {
  const heard = stream && stream.getAudioTracks().length > 0 ? stream : null;
  const on = heard !== null;
  const [value, setValue] = useState(0);
  const [wasOn, setWasOn] = useState(on);
  if (on !== wasOn) {
    setWasOn(on);
    if (on) setValue(0);
  }
  useEffect(() => {
    if (!heard || typeof window.AudioContext !== "function") return;
    const ac = new AudioContext();
    const src = ac.createMediaStreamSource(heard);
    const an = ac.createAnalyser();
    an.fftSize = 1024;
    src.connect(an);
    void ac.resume().catch(() => undefined);
    const buf = new Float32Array(an.fftSize);
    let lvl = 0;
    let lastPush = 0;
    let lastT = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      an.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const db = 20 * Math.log10(Math.sqrt(sum / buf.length) || 1e-8);
      const target = clamp01((db - floorDb) / (ceilDb - floorDb));
      const dt = now - lastT;
      lastT = now;
      lvl += (target - lvl) * (1 - Math.exp(-dt / (target > lvl ? 40 : 220)));
      if (now - lastPush >= 1000 / fps) {
        lastPush = now;
        setValue(Math.round(lvl * 1000) / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      src.disconnect();
      void ac.close().catch(() => undefined);
    };
  }, [heard, floorDb, ceilDb, fps]);
  return on ? value : 0;
}
