"use client";
/** @registry name="wave-reveal" type="ui" title="Wave Reveal" description="Carries one view of a card into the next on a wave of colour. The card draws in toward the press and gathers light, then a soft front rolls across it, swelling the content under it, throwing sparks and leaving a glow on the edges. The front rises as an arc, sweeps sideways or opens as a ring. The new view is live from the first frame; reduced motion crossfades." */
/* Adapted from starc007/ui-components (MIT, © 2026 Saurabh Chauhan) components/motion/wave-reveal.tsx @3dab42e. */

import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION, SPRING, prefersReducedMotion, stepSpring, type SpringState } from "@/lib/some-uiux/motion";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export type WaveFront = "rise" | "sweep" | "ring";

export interface WaveRevealProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** The key of the view on show. A new key plays the wave from the old view to `children`. */
  view: string;
  /** The current view. */
  children?: ReactNode;
  /** The front: "rise" is a wide arc travelling up (default), "sweep" a tall arc travelling sideways, "ring" an ellipse opening outward. */
  front?: WaveFront;
  /** Where the wave starts: the last press inside (default; a focused control on Enter or Space counts), the centre, or a point in the box's px. Without a press, "rise" starts at the bottom edge, "sweep" at the left edge and "ring" in the centre. */
  origin?: "press" | "center" | { x: number; y: number };
  /** Ms the front takes to cross the card. A gather of 420ms comes before it and the edge glow fades for 900ms after. Default 1600. */
  duration?: number;
  /** Colours of the wave and its edge glow, any CSS colours. Default amber, blue, pink, peach and cyan. */
  colors?: string[];
  /** How far in px the front swells the content under it. 0 turns the swell off. Default 26. */
  distortion?: number;
  /** Swap views at once, with no wave and no crossfade. */
  disabled?: boolean;
  /** Keep the box at the taller of the two views once the wave settles, so both states share one frame. Default false. */
  holdSize?: boolean;
  /** Called when the old view is gone. */
  onSettled?: (view: string) => void;
}

/** The default wave: our own warm-to-cool set. */
export const WAVE_COLORS = ["#fbbf24", "#60a5fa", "#f472b6", "#fdba74", "#67e8f9"];
/** Tints laid over the palette just ahead of the front and deep in its tail. */
const AHEAD = "rgb(255 122 182 / 0.55)";
const BEHIND = "rgb(90 190 255 / 0.5)";

/** Anticipation: the card pulls toward the source and gathers light there (s). */
const GATHER = 0.42;
/** How long the edge glow stays after the front has gone (s). */
const LINGER = 0.9;
/** How far the card pulls in while it gathers. */
const PULL = 0.962;
/** Soft seam between the two views (px), colour ahead of the front, colour behind it. */
const SEAM = 24;
const LEAD = 110;
const TAIL = 280;
/** Extra travel past the farthest corner so the colour fully leaves. */
const OVERSHOOT = 140;
/** Width of the edge glow (px). */
const RIM = 18;
/** How much wider (rise) or taller (sweep) the arc is than it is deep. */
const ARC = 1.45;
/** Backdrop blur under the front (px). */
const BLUR = 8;
/** Where the front sits in the lens map, as a share of its radius. */
const LENS_FRONT = 0.8;
const DOTS = 26;
const SPARKS = 44;
const SPARK_LIFE = 0.9;
/** How far the front ripples either way (px). */
const RIPPLE = 18;
/** The colour layers reach this far past the card, so the ripple never pulls in a bare edge. */
const PAD = 24;
const NOISE_PERIOD = 1024;
const NOISE_SPAN = 2048;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => {
  const x = clamp01((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const ink = (alpha: number) => `rgb(0 0 0 / ${alpha})`;

/** The front's ease: it leaves briskly and slows toward the far edge, like a wave spreading from a touch. cubic-bezier(0.3, 0.1, 0.3, 1). */
export function waveEase(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const [x1, y1, x2, y2] = [0.3, 0.1, 0.3, 1];
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  let t = x;
  for (let i = 0; i < 8; i++) {
    const err = ((ax * t + bx) * t + cx) * t - x;
    const slope = (3 * ax * t + 2 * bx) * t + cx;
    if (Math.abs(err) < 1e-5 || Math.abs(slope) < 1e-6) break;
    t -= err / slope;
  }
  t = clamp01(t);
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  return ((ay * t + by) * t + cy) * t;
}

/**
 * The swell as a displacement map: red and green carry the inward direction, scaled by a bump centred on the front
 * (LENS_FRONT of the radius), narrow ahead of it and wider behind. The filter stretches it over the front's ellipse.
 */
let lensMap: string | null = null;
function getLensMap() {
  if (lensMap || typeof document === "undefined") return lensMap;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = ((y + 0.5) / size) * 2 - 1;
      const d = Math.hypot(nx, ny);
      const u = (d - LENS_FRONT) / (d > LENS_FRONT ? 0.07 : 0.17);
      const lift = d < 1 ? Math.exp(-u * u) : 0;
      const i = (y * size + x) * 4;
      image.data[i] = 128 - 127 * (d > 0 ? nx / d : 0) * lift;
      image.data[i + 1] = 128 - 127 * (d > 0 ? ny / d : 0) * lift;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  lensMap = canvas.toDataURL();
  return lensMap;
}

/** Slow, smooth noise that tiles every NOISE_PERIOD px. Sliding it under the colour makes the crest ripple like water. */
let noiseMap: string | null = null;
function getNoiseMap() {
  if (noiseMap || typeof document === "undefined") return noiseMap;
  const size = NOISE_SPAN / 8;
  const period = NOISE_PERIOD / 8;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(size, size);
  const turn = (Math.PI * 2) / period;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const r = 0.6 * Math.sin(turn * (x + y) + 1.3) + 0.4 * Math.sin(turn * (2 * x - y) + 4.1);
      const g = 0.6 * Math.sin(turn * (x - y) + 2.2) + 0.4 * Math.sin(turn * (x + 2 * y) + 0.7);
      const i = (y * size + x) * 4;
      image.data[i] = 128 + 127 * r;
      image.data[i + 1] = 128 + 127 * g;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  noiseMap = canvas.toDataURL();
  return noiseMap;
}

/** The palette as gradient stops that wrap seamlessly, repeated `times` over. */
function wrapStops(colors: string[], times = 1) {
  return [...Array.from({ length: times }, () => colors).flat(), colors[0]].join(", ");
}

interface Leaving {
  view: string;
  node: ReactNode;
  n: number;
}
interface Spark {
  at: number;
  angle: number;
  drift: number;
  size: number;
  color: string;
}
interface Dot {
  angle: number;
  reach: number;
  delay: number;
  size: number;
  color: string;
}

/**
 * WaveReveal: wrap a card and give it a `view` key. When the key changes, the old view stays on screen over the new
 * one and a wave of colour carries it away from the press. The new view renders from the props under its key at full
 * size and interactive from the first frame; the leaving copy above it is inert, aria-hidden and pointer-transparent,
 * and focus that was inside it moves to the new view (an element with data-autofocus, else the view itself). Both
 * views are masked by the same moving ellipse, so their backgrounds never show through each other.
 *
 * One frame loop drives everything from a single clock: the gather (the card pulls toward the source while light
 * collects there), the travel (the front, its colour band, a white core, a backdrop blur, sparks on a canvas and an SVG
 * lens that swells the content under the front), then the linger (an uneven glow on the edges fades). The clock
 * advances by capped frame steps, so a hidden tab picks up where it left off. The box holds the taller of the two
 * views while it plays. Reduced motion: a plain crossfade (MOTION.base), no colour.
 */
export function WaveReveal({ view, children, front = "rise", origin = "press", duration = 1600, colors = WAVE_COLORS, distortion = 26, disabled, holdSize, onSettled, className, style, onPointerDownCapture, onKeyDownCapture, onFocus, onBlur, ...rest }: WaveRevealProps) {
  const filterId = `su-wave-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [handled, setHandled] = useState(view);
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  const last = useRef<ReactNode>(children);
  if (view !== handled) {
    const from = handled;
    setHandled(view);
    if (disabled || leaving?.view === view) setLeaving(null);
    else setLeaving((l) => ({ view: from, node: last.current, n: (l?.n ?? 0) + 1 }));
  } else if (disabled && leaving) {
    setLeaving(null);
  }
  useLayoutEffect(() => {
    last.current = children;
  });

  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const oldEl = useRef<HTMLDivElement>(null);
  const newEl = useRef<HTMLDivElement>(null);
  const fx = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number; at: number } | null>(null);
  const focusInside = useRef(false);
  const settled = useRef(onSettled);
  const cfg = useRef({ front, origin, duration, colors, distortion, holdSize });
  useLayoutEffect(() => {
    settled.current = onSettled;
    cfg.current = { front, origin, duration, colors: colors.length ? colors : WAVE_COLORS, distortion, holdSize };
  });
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const host = box.current;
    if (!holdSize && host) host.style.minHeight = "";
  }, [holdSize]);

  useLayoutEffect(() => {
    const host = box.current;
    const a = oldEl.current;
    const b = newEl.current;
    const layer = fx.current;
    if (!leaving || !host || !a || !b) return;
    const leavingView = leaving.view;
    const c = cfg.current;
    const finish = () => {
      setLeaving((l) => (l && l.n === leaving.n ? null : l));
      settled.current?.(leavingView);
    };

    // Focus that was in the old view moves to the new one before the old copy goes inert.
    if (a.contains(document.activeElement) || (focusInside.current && !b.contains(document.activeElement))) {
      (b.querySelector<HTMLElement>("[data-autofocus], [autofocus]") ?? b).focus({ preventScroll: true });
    }

    host.style.minHeight = "";
    const grow = Math.max(a.offsetHeight, b.offsetHeight);
    if (grow > 0) host.style.minHeight = `${grow}px`;
    const clean = () => {
      if (!cfg.current.holdSize) host.style.minHeight = "";
      for (const el of [a, b]) {
        el.style.maskImage = el.style.webkitMaskImage = "";
        el.style.opacity = "";
      }
      host.style.transform = host.style.transformOrigin = "";
      if (stage.current) stage.current.style.filter = "";
    };

    if (prefersReducedMotion()) {
      const fade = a.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: MOTION.base, easing: EASE.out, fill: "both" });
      fade?.finished?.catch(() => {});
      if (!fade) {
        clean();
        finish();
        return;
      }
      fade.onfinish = () => {
        clean();
        finish();
      };
      return () => {
        fade.cancel();
        clean();
      };
    }

    const rect = host.getBoundingClientRect();
    const w = host.offsetWidth;
    const h = host.offsetHeight;
    if (!w || !h || !layer) {
      clean();
      finish();
      return;
    }
    // A scaled ancestor (a zoomed preview) makes the rect and the layout box disagree; work in layout px.
    const zoom = rect.width > 0 ? w / rect.width : 1;

    // Where the wave starts.
    let ox = c.front === "sweep" ? 0 : w / 2;
    let oy = c.front === "rise" ? h : h / 2;
    const p = press.current;
    if (c.origin === "center") {
      ox = w / 2;
      oy = h / 2;
    } else if (typeof c.origin === "object") {
      ox = Math.min(w, Math.max(0, c.origin.x));
      oy = Math.min(h, Math.max(0, c.origin.y));
    } else if (p && performance.now() - p.at < 1500) {
      ox = Math.min(w, Math.max(0, (p.x - rect.left) * zoom));
      oy = Math.min(h, Math.max(0, (p.y - rect.top) * zoom));
    }
    press.current = null;
    const ax = c.front === "rise" ? ARC : 1;
    const ay = c.front === "sweep" ? ARC : 1;
    let far = 0;
    for (const [cx, cy] of [
      [0, 0],
      [w, 0],
      [0, h],
      [w, h],
    ] as const) {
      far = Math.max(far, Math.hypot((cx - ox) / ax, (cy - oy) / ay));
    }
    const reach = far + OVERSHOOT;
    const travel = Math.max(0.2, c.duration / 1000);
    const total = GATHER + travel + LINGER;
    const palette = c.colors;
    const flat = wrapStops(palette);
    const doubled = wrapStops(palette, 2);

    // Scatter for this run only (dots that gather, sparks the front throws).
    const dots: Dot[] = Array.from({ length: DOTS }, (_, i) => ({
      angle: (i / DOTS) * Math.PI * 2 + Math.random() * 0.4,
      reach: 46 + Math.random() * 90,
      delay: Math.random() * GATHER * 0.45,
      size: 1 + Math.random(),
      color: palette[i % palette.length] ?? "#fff",
    }));
    const sparks: Spark[] = Array.from({ length: SPARKS }, (_, i) => ({
      at: GATHER + Math.random() * travel * 0.7,
      angle: Math.random() * Math.PI * 2,
      drift: 14 + Math.random() * 30,
      size: 0.7 + Math.random() * 1.1,
      color: i % 3 === 0 ? "#ffffff" : (palette[i % palette.length] ?? "#fff"),
    }));

    const q = <T extends Element>(sel: string) => layer.querySelector<T>(sel);
    const blurEl = q<HTMLDivElement>("[data-su-wave=blur]");
    const bandEl = q<HTMLDivElement>("[data-su-wave=band]");
    const coreEl = q<HTMLDivElement>("[data-su-wave=core]");
    const rimEl = q<HTMLDivElement>("[data-su-wave=rim]");
    const hairEl = q<HTMLDivElement>("[data-su-wave=hair]");
    const gatherEl = q<HTMLDivElement>("[data-su-wave=gather]");
    const canvas = q<HTMLCanvasElement>("canvas");
    const svg = host.querySelector<SVGSVGElement>("[data-su-wave=filters]");
    // The maps are drawn once per page, on the first wave, and handed to the filters here.
    const lensHref = getLensMap();
    const noiseHref = getNoiseMap();
    const lensImg = lensHref ? (svg?.querySelector<SVGFEImageElement>("[data-su-wave=lens]") ?? null) : null;
    const noiseImg = noiseHref ? (svg?.querySelector<SVGFEImageElement>("[data-su-wave=noise]") ?? null) : null;
    if (lensHref) lensImg?.setAttribute("href", lensHref);
    if (noiseHref) noiseImg?.setAttribute("href", noiseHref);
    const shifts = Array.from(svg?.querySelectorAll<SVGFEDisplacementMapElement>("[data-su-wave=shift]") ?? []);
    const ctx = canvas?.getContext("2d") ?? null;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const distort = c.distortion > 0 && lensImg !== null;
    if (distort && stage.current) stage.current.style.filter = `url(#${filterId})`;
    if (gatherEl) gatherEl.style.background = `radial-gradient(circle, rgb(255 255 255 / 0.9) 0%, ${palette[0]} 22%, ${palette[2] ?? palette[0]} 42%, transparent 70%)`;
    host.style.transformOrigin = `${ox}px ${oy}px`;
    const setMask = (el: HTMLElement | null, mask: string) => {
      if (!el) return;
      el.style.maskImage = mask;
      el.style.webkitMaskImage = mask;
    };

    let t = 0;
    let lastNow = 0;
    let raf = 0;
    let pull: SpringState = { x: 1, v: 0 };

    const frame = (now: number) => {
      const dt = Math.min(64, now - (lastNow || now));
      lastNow = now;
      t = Math.min(total, t + dt / 1000);
      const progress = clamp01((t - GATHER) / travel);
      const radius = Math.max(0.5, waveEase(progress) * reach);
      const rx = radius * ax;
      const ry = radius * ay;
      const gate = smooth(GATHER, GATHER + 0.14, t);
      const bandOpacity = gate * (1 - smooth(0.62, 1, progress));
      const coreOpacity = bandOpacity * smooth(24, 110, radius);
      const energy = gate * (1 - smooth(0.45, 1, progress));
      const rimOpacity = gate * (1 - smooth(0, LINGER, t - GATHER - travel));
      // A radial gradient on the front's ellipse; stops are px from the front, positive ahead of it.
      const shape = (stops: [number, string][], pad = 0) =>
        `radial-gradient(${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${(ox + pad).toFixed(1)}px ${(oy + pad).toFixed(1)}px, ${stops.map(([o, col]) => `${col} ${(rx + o * ax).toFixed(1)}px`).join(", ")})`;

      // The card pulls in toward the source while it gathers, then springs back.
      if (t < GATHER) pull = { x: 1 - (1 - PULL) * (1 - (1 - t / GATHER) ** 3), v: 0 };
      else pull = stepSpring(pull, 1, dt, SPRING.pop);
      host.style.transform = Math.abs(pull.x - 1) < 0.0005 ? "" : `scale(${pull.x.toFixed(4)})`;

      // The two views: the new one inside the front, the old one outside it, a soft seam between.
      setMask(b, shape([[-SEAM, "#000"], [0, "transparent"]]));
      setMask(a, shape([[-SEAM, "transparent"], [0, "#000"]]));

      if (blurEl) {
        setMask(blurEl, shape([[-320, ink(0)], [-230, ink(0.2)], [-110, ink(0.7)], [0, ink(1)], [40, ink(0.55)], [95, ink(0)]]));
        blurEl.style.opacity = bandOpacity.toFixed(3);
      }
      if (bandEl) {
        const tints = shape([[-160, "transparent"], [-84, BEHIND], [-24, "transparent"], [8, "transparent"], [32, AHEAD], [84, "transparent"]], PAD);
        const flow = ((t * 9) % 100).toFixed(2);
        bandEl.style.background =
          c.front === "ring"
            ? `${tints}, conic-gradient(from ${(t * 40).toFixed(1)}deg at ${(ox + PAD).toFixed(1)}px ${(oy + PAD).toFixed(1)}px, ${flat})`
            : `${tints}, linear-gradient(${c.front === "rise" ? "90deg" : "180deg"}, ${doubled}) ${c.front === "rise" ? `${flow}% 0 / 200% 100%` : `0 ${flow}% / 100% 200%`}`;
        // Strongest toward the card's edges and lighter over its middle, so the content stays readable through it.
        setMask(
          bandEl,
          `${shape([[-TAIL, ink(0)], [-TAIL * 0.72, ink(0.14)], [-TAIL * 0.42, ink(0.45)], [-TAIL * 0.14, ink(0.84)], [0, ink(0.97)], [LEAD * 0.22, ink(0.6)], [LEAD * 0.58, ink(0.2)], [LEAD, ink(0)]], PAD)}, radial-gradient(closest-side at 50% 50%, ${ink(0.62)} 35%, #000 100%)`,
        );
        bandEl.style.opacity = bandOpacity.toFixed(3);
      }
      if (coreEl) {
        setMask(coreEl, shape([[-36, ink(0)], [-10, ink(0.55)], [2, ink(0.8)], [14, ink(0)]], PAD));
        coreEl.style.opacity = coreOpacity.toFixed(3);
      }
      const reached = shape([[LEAD * 0.25, "#000"], [LEAD * 0.7, "transparent"]]);
      const rimFill = `conic-gradient(from ${(t * 55).toFixed(1)}deg at 50% 50%, ${flat})`;
      if (rimEl) {
        rimEl.style.background = rimFill;
        // An uneven rim: lumps of thickness drift around the edge.
        const lumps = `conic-gradient(from ${(-t * 25).toFixed(1)}deg at 50% 50%, ${ink(0.35)}, #000 10%, ${ink(0.5)} 24%, #000 41%, ${ink(0.3)} 57%, #000 73%, ${ink(0.55)} 86%, ${ink(0.35)})`;
        const edgeX = `linear-gradient(to right, #000, ${ink(0.45)} ${RIM * 0.45}px, transparent ${RIM}px, transparent calc(100% - ${RIM}px), ${ink(0.45)} calc(100% - ${RIM * 0.45}px), #000)`;
        const edgeY = `linear-gradient(to bottom, #000, ${ink(0.45)} ${RIM * 0.45}px, transparent ${RIM}px, transparent calc(100% - ${RIM}px), ${ink(0.45)} calc(100% - ${RIM * 0.45}px), #000)`;
        setMask(rimEl, `${reached}, ${lumps}, ${edgeX}, ${edgeY}`);
        rimEl.style.opacity = rimOpacity.toFixed(3);
      }
      if (hairEl) {
        hairEl.style.background = `linear-gradient(rgb(255 255 255 / 0.6), rgb(255 255 255 / 0.6)), ${rimFill}`;
        setMask(hairEl, `${reached}, linear-gradient(#000, #000), linear-gradient(#000, #000)`);
        hairEl.style.opacity = rimOpacity.toFixed(3);
      }
      if (gatherEl) {
        gatherEl.style.left = `${ox}px`;
        gatherEl.style.top = `${oy}px`;
        gatherEl.style.opacity = (0.55 * smooth(0, GATHER, t) * (1 - smooth(GATHER, GATHER + 0.3, t))).toFixed(3);
        gatherEl.style.transform = `translate(-50%, -50%) scale(${(0.55 + 0.45 * smooth(0, GATHER, t)).toFixed(3)})`;
      }

      // The lens follows the front; its strength fades as the front slows.
      if (distort && lensImg) {
        const lw = Math.max(1, (rx * 2) / LENS_FRONT);
        const lh = Math.max(1, (ry * 2) / LENS_FRONT);
        lensImg.setAttribute("x", String(ox - lw / 2));
        lensImg.setAttribute("y", String(oy - lh / 2));
        lensImg.setAttribute("width", String(lw));
        lensImg.setAttribute("height", String(lh));
        const strength = energy * c.distortion * 2;
        shifts.forEach((node, i) => node.setAttribute("scale", String(strength * (0.72 + i * 0.28))));
      }
      noiseImg?.setAttribute("x", String(-((t * 70) % NOISE_PERIOD)));
      noiseImg?.setAttribute("y", String(-((t * 40) % NOISE_PERIOD)));

      if (ctx && canvas) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Sparks thrown off the front: each leaves the crest where it is at its birth, drifts out and fades.
        for (const s of sparks) {
          const age = t - s.at;
          if (age <= 0 || age >= SPARK_LIFE) continue;
          const born = waveEase(clamp01((s.at - GATHER) / travel)) * reach;
          const out = born + s.drift * (1 - Math.exp(-age * 3));
          ctx.globalAlpha = Math.sin(Math.PI * (age / SPARK_LIFE)) * 0.9;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc((ox + Math.cos(s.angle) * out * ax) * dpr, (oy + Math.sin(s.angle) * out * ay) * dpr, s.size * dpr * (1 - (age / SPARK_LIFE) * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
        // Light gathering at the source before the wave leaves.
        if (t <= GATHER + 0.1) {
          for (const d of dots) {
            const k = clamp01((t - d.delay) / (GATHER - d.delay));
            if (k <= 0) continue;
            const dist = d.reach * (1 - (1 - (1 - k) ** 3));
            ctx.globalAlpha = Math.sin(Math.PI * k) * (1 - smooth(GATHER, GATHER + 0.1, t));
            ctx.fillStyle = d.color;
            ctx.beginPath();
            ctx.arc((ox + Math.cos(d.angle) * dist * ax) * dpr, (oy + Math.sin(d.angle) * dist * ay) * dpr, d.size * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }

      if (t >= total) {
        clean();
        finish();
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    frame(performance.now());
    return () => {
      cancelAnimationFrame(raf);
      clean();
    };
    // The wave runs once per change (leaving.n); later prop changes do not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving?.n]);

  const wave = leaving !== null && !reduced;

  return (
    <div
      ref={box}
      className={cn("relative isolate overflow-hidden", className)}
      style={style}
      onPointerDownCapture={(e) => {
        press.current = { x: e.clientX, y: e.clientY, at: performance.now() };
        onPointerDownCapture?.(e);
      }}
      onKeyDownCapture={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          const r = (e.target as HTMLElement).getBoundingClientRect?.();
          if (r) press.current = { x: r.left + r.width / 2, y: r.top + r.height / 2, at: performance.now() };
        }
        onKeyDownCapture?.(e);
      }}
      onFocus={(e) => {
        focusInside.current = true;
        onFocus?.(e);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focusInside.current = false;
        onBlur?.(e);
      }}
      {...rest}
    >
      <div ref={stage} className="relative h-full">
        <div key={`v:${view}`} ref={newEl} tabIndex={-1} data-wave-reveal-view={view} className="relative z-0 h-full outline-none">
          {children}
        </div>
        {leaving && (
          // Same key as the layer that held this view: React moves the very same subtree here, state and all.
          <div key={`v:${leaving.view}`} ref={oldEl} inert aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-10">
            {leaving.node}
          </div>
        )}
      </div>

      {wave && (
        <div ref={fx} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] print:hidden">
          <div data-su-wave="blur" className="absolute inset-0 opacity-0" style={{ backdropFilter: `blur(${BLUR}px)`, WebkitBackdropFilter: `blur(${BLUR}px)` }} />
          {/* The colour, rippled by slow noise. Its own layer, so the ripple filter never becomes the backdrop root of the blur. */}
          <div className="absolute" style={{ inset: -PAD, filter: `url(#${filterId}-ripple)` }}>
            <div data-su-wave="band" className="absolute inset-0 opacity-0" style={{ maskComposite: "intersect" } as CSSProperties} />
            <div data-su-wave="core" className="absolute inset-0 bg-white opacity-0" />
          </div>
          <div data-su-wave="rim" className="absolute inset-0 rounded-[inherit] opacity-0" style={{ maskComposite: "intersect, intersect, add" } as CSSProperties} />
          <div data-su-wave="hair" className="absolute inset-0 rounded-[inherit] p-[1.5px] opacity-0" style={{ maskClip: "border-box, content-box, border-box", maskComposite: "intersect, exclude" } as CSSProperties} />
          <div data-su-wave="gather" className="absolute size-28 rounded-full opacity-0 blur-[10px]" />
          <canvas className="absolute inset-0 size-full" />
        </div>
      )}

      <svg data-su-wave="filters" aria-hidden="true" focusable="false" className="pointer-events-none absolute size-0">
        <filter id={`${filterId}-ripple`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage data-su-wave="noise" width={NOISE_SPAN} height={NOISE_SPAN} preserveAspectRatio="none" result="noise" />
          {/* Past the noise image, a still surface rather than a shift. */}
          <feFlood floodColor="rgb(128, 128, 128)" result="still" />
          <feComposite in="noise" in2="still" operator="over" result="ripple" />
          <feDisplacementMap in="SourceGraphic" in2="ripple" scale={RIPPLE * 2} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        {/* The swell: the lens map shifts red, green and blue by slightly different amounts, a faint chromatic split at the front. */}
        <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feFlood floodColor="rgb(128, 128, 128)" result="flat" />
          <feImage data-su-wave="lens" preserveAspectRatio="none" result="lens" />
          <feComposite in="lens" in2="flat" operator="over" result="map" />
          {(["r", "g", "b"] as const).map((ch) => (
            <feDisplacementMap key={ch} data-su-wave="shift" in="SourceGraphic" in2="map" scale={0} xChannelSelector="R" yChannelSelector="G" result={`shift-${ch}`} />
          ))}
          <feColorMatrix in="shift-r" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="only-r" />
          <feColorMatrix in="shift-g" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="only-g" />
          <feColorMatrix in="shift-b" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="only-b" />
          <feBlend in="only-r" in2="only-g" mode="screen" result="rg" />
          <feBlend in="rg" in2="only-b" mode="screen" />
        </filter>
      </svg>
    </div>
  );
}

export default WaveReveal;
