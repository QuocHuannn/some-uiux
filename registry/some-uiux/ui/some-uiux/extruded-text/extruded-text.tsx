"use client";
/** @registry name="extruded-text" type="ui" title="Extruded Text" description="Solid 3D type with no WebGL: each letter is a short stack of layers in theme tones, lit from where the pointer is. The extrusion swings away from the light on a spring, and letters sink like keycaps under the pointer and press in on click or tap. Real text for screen readers; a still 45° extrusion offscreen and with reduced motion, where a press still sinks the key." */

// Adapted from kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/kokonutui/extruded-text.tsx @04a93c6.

import { useEffect, useRef, type CSSProperties, type HTMLAttributes, type RefObject } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useInView, usePageVisible, useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface ExtrudedTextProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** The words. Screen readers get them as plain text; the layered letters are hidden from them. */
  text: string;
  /** Element to render: "h1" for a page title, "span" inside running text. Default "div". */
  as?: "div" | "span" | "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  /** Layers behind each letter, 6 to 16. More layers make a smoother side at more DOM cost. Default 12. */
  depth?: number;
  /** How far the extrusion reaches at rest, in em. Default 0.2. */
  length?: number;
  /** Colour of the letter faces: a theme token, a CSS variable or any CSS colour. Default the foreground. */
  color?: string;
  /** A colour for the deepest layer only, like a coloured base under grey keys. */
  accent?: string;
  /** The light follows the pointer and letters sink under it and press in on click. false: a still 45° extrusion. Default true. */
  interactive?: boolean;
  /** Holds the light at rest. It also rests offscreen, in hidden tabs and with prefers-reduced-motion. */
  paused?: boolean;
}

/** Light direction spring: under-damped on purpose, so a fast flick swings the extrusion past its target and back. */
const LIGHT_STIFFNESS = 170;
const LIGHT_DAMPING = 13;
/** How much of the pointer's sweep is carried into the light's velocity, and its caps. */
const LIGHT_KICK = 9;
const LIGHT_MAX_SPEED = 30;
const LIGHT_MAX_LENGTH = 1.35;
/** Keycap spring, close to critical so letters sink without wobble. */
const KEY_STIFFNESS = 420;
const KEY_DAMPING = 34;
/** How far a fully pressed key sinks into its own extrusion (share of the depth). */
const MAX_SINK = 0.72;
/** Reach of the hover dip around the pointer, in font sizes. */
const PRESS_RADIUS = 0.75;
/** Rest: light from the top left, so the extrusion runs to the bottom right at 45°. */
const REST = Math.SQRT1_2;
const EPSILON = 0.0008;
const WHITESPACE = /\s+/;

const TOKENS = new Set(["foreground", "primary", "muted-foreground", "accent-foreground", "ring", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5"]);
const tokenColor = (c: string) => (c.startsWith("--") ? `var(${c})` : TOKENS.has(c) ? `var(--${c})` : c);

/** Layer tones: near the face light, toward the back darker in light mode; the reverse in dark, so the side always reads as depth. */
const CSS = `
[data-su-extruded] { --su-ex-near: color-mix(in oklab, var(--su-ex-face) 30%, var(--background)); --su-ex-far: color-mix(in oklab, var(--su-ex-face) 66%, var(--background)); }
.dark [data-su-extruded] { --su-ex-near: color-mix(in oklab, var(--su-ex-face) 58%, var(--background)); --su-ex-far: color-mix(in oklab, var(--su-ex-face) 22%, var(--background)); }
@media (forced-colors: active) { [data-su-extruded] [data-layer] { display: none; } }
`;

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;

/** User-perceived characters, so accents and emoji stay whole. */
function graphemes(value: string): string[] {
  return segmenter ? Array.from(segmenter.segment(value), (s) => s.segment) : Array.from(value);
}

interface Key {
  x: number;
  y: number;
  /** Sink, 0 (up) to MAX_SINK, and its velocity. */
  p: number;
  v: number;
  /** Deepest layer first, the face last. */
  layers: HTMLSpanElement[];
  /** The last transform signature written, so unchanged keys are skipped. */
  drawn: string;
}

interface Sim {
  lx: number;
  ly: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  /** Pointer in client coordinates, or null when it is away. */
  px: number | null;
  py: number | null;
  pressed: number;
  fontSize: number;
  depth: number;
  step: number;
  keys: Key[];
}

const round = (v: number) => Math.round(v * 10_000) / 10_000;
const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));

/** Where the extrusion points: away from the pointer. Close to the centre the light is overhead, so it shortens instead of flipping. */
function lightTarget(sim: Sim, rect: DOMRect): [number, number] {
  if (sim.px === null || sim.py === null) return [REST, REST];
  const dx = rect.left + rect.width / 2 - sim.px;
  const dy = rect.top + rect.height / 2 - sim.py;
  const reach = Math.max(Math.hypot(dx, dy), sim.fontSize * 0.9);
  return [dx / reach, dy / reach];
}

function stepLight(sim: Sim, dt: number): boolean {
  sim.vx += ((sim.tx - sim.lx) * LIGHT_STIFFNESS - sim.vx * LIGHT_DAMPING) * dt;
  sim.vy += ((sim.ty - sim.ly) * LIGHT_STIFFNESS - sim.vy * LIGHT_DAMPING) * dt;
  sim.lx += sim.vx * dt;
  sim.ly += sim.vy * dt;
  // A wild flick must not stretch the extrusion too far.
  const len = Math.hypot(sim.lx, sim.ly);
  if (len > LIGHT_MAX_LENGTH) {
    sim.lx = (sim.lx / len) * LIGHT_MAX_LENGTH;
    sim.ly = (sim.ly / len) * LIGHT_MAX_LENGTH;
  }
  const moving = Math.abs(sim.tx - sim.lx) > EPSILON || Math.abs(sim.ty - sim.ly) > EPSILON || Math.hypot(sim.vx, sim.vy) > EPSILON;
  if (!moving) {
    sim.lx = sim.tx;
    sim.ly = sim.ty;
    sim.vx = 0;
    sim.vy = 0;
  }
  return moving;
}

/** How far a key wants to sink: all the way when pressed, a soft dip near the pointer, nothing otherwise. */
function keyTarget(sim: Sim, index: number, dx: number, dy: number): number {
  if (index === sim.pressed) return 1;
  if (sim.px === null) return 0;
  const d = Math.hypot(dx, dy) / (sim.fontSize * PRESS_RADIUS);
  return d > 2.5 ? 0 : Math.exp(-d * d);
}

function stepKeys(sim: Sim, dt: number, rect: DOMRect): boolean {
  let moving = false;
  const x = (sim.px ?? 0) - rect.left;
  const y = (sim.py ?? 0) - rect.top;
  sim.keys.forEach((key, i) => {
    const target = keyTarget(sim, i, x - key.x, y - key.y) * MAX_SINK;
    key.v += ((target - key.p) * KEY_STIFFNESS - key.v * KEY_DAMPING) * dt;
    key.p += key.v * dt;
    if (Math.abs(target - key.p) < EPSILON && Math.abs(key.v) < EPSILON) {
      key.p = target;
      key.v = 0;
    } else moving = true;
  });
  return moving;
}

/** Layer `index` sits `index` steps deep. As the key sinks (p toward 1) the column folds into the deepest layer, which never moves. */
function layerTransform(index: number, depth: number, step: number, light: [number, number], p: number): string {
  const offset = (index + (depth - index) * p) * step;
  return `translate3d(${round(light[0] * offset)}em, ${round(light[1] * offset)}em, 0)`;
}

/** Writes transforms straight onto each layer: a custom property on the root would restyle every letter each frame. */
function drawKeys(sim: Sim) {
  const light: [number, number] = [round(sim.lx), round(sim.ly)];
  for (const key of sim.keys) {
    const p = round(Math.max(0, key.p));
    const sig = `${light[0]},${light[1]},${p}`;
    if (sig === key.drawn) continue;
    key.drawn = sig;
    const n = key.layers.length;
    key.layers.forEach((layer, j) => {
      layer.style.transform = layerTransform(n - 1 - j, sim.depth, sim.step, light, p);
    });
  }
}

const REST_LIGHT: [number, number] = [REST, REST];

function layerColor(index: number, depth: number, accent?: string): string {
  if (index === depth && accent) return accent;
  const t = Math.round(((index - 1) / Math.max(1, depth - 1)) * 100);
  return `color-mix(in oklab, var(--su-ex-far) ${t}%, var(--su-ex-near))`;
}

function Letter({ char, depth, step, accent }: { char: string; depth: number; step: number; accent?: string }) {
  // Deepest layer first so the face paints on top.
  const layers = Array.from({ length: depth }, (_, i) => depth - i);
  return (
    <span className="relative inline-block" data-key="">
      {layers.map((i) => (
        <span key={i} data-layer="" className="absolute inset-0" style={{ color: layerColor(i, depth, accent), transform: layerTransform(i, depth, step, REST_LIGHT, 0) }}>
          {char}
        </span>
      ))}
      <span className="relative inline-block text-(--su-ex-face)" style={{ transform: layerTransform(0, depth, step, REST_LIGHT, 0) }}>
        {char}
      </span>
    </span>
  );
}

function measure(root: HTMLElement, sim: Sim) {
  const rect = root.getBoundingClientRect();
  sim.fontSize = Number.parseFloat(getComputedStyle(root).fontSize) || 16;
  const els = root.querySelectorAll<HTMLSpanElement>("[data-key]");
  sim.keys = Array.from(els, (el, i) => {
    const r = el.getBoundingClientRect();
    const prev = sim.keys[i];
    return { layers: Array.from(el.children) as HTMLSpanElement[], drawn: "", x: r.left - rect.left + r.width / 2, y: r.top - rect.top + r.height / 2, p: prev?.p ?? 0, v: prev?.v ?? 0 };
  });
}

function nearestKey(sim: Sim, x: number, y: number): number {
  let best = -1;
  let bestD = sim.fontSize * 0.8;
  sim.keys.forEach((k, i) => {
    const d = Math.hypot(k.x - x, k.y - y);
    if (d < bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

/**
 * Runs the light and keycap springs. While `moving` (interactive, on screen, visible tab, not paused, no reduced motion)
 * the light follows the pointer anywhere on the page. With reduced motion or `paused`, the light stays at rest and a
 * press sinks the key at once (input feedback, no travel). Offscreen or in a hidden tab nothing listens to the pointer.
 */
function useExtrusion(rootRef: RefObject<HTMLElement | null>, text: string, depth: number, step: number, interactive: boolean, moving: boolean, onScreen: boolean) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !text || !interactive || !onScreen) return;
    const sim: Sim = { lx: REST, ly: REST, vx: 0, vy: 0, tx: REST, ty: REST, px: null, py: null, pressed: -1, fontSize: 16, depth, step, keys: [] };
    let frame = 0;
    let last = 0;

    const tick = (now: number) => {
      frame = 0;
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
      last = now;
      const rect = root.getBoundingClientRect();
      [sim.tx, sim.ty] = lightTarget(sim, rect);
      const a = stepLight(sim, dt);
      const b = stepKeys(sim, dt, rect);
      drawKeys(sim);
      // Sleep once everything has settled.
      if (a || b) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    /** Still mode: no springs, the pressed key is simply down. */
    const snap = () => {
      sim.keys.forEach((k, i) => {
        k.p = i === sim.pressed ? MAX_SINK : 0;
        k.v = 0;
      });
      drawKeys(sim);
    };

    const onMove = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      const [ax, ay] = lightTarget(sim, rect);
      sim.px = e.clientX;
      sim.py = e.clientY;
      const [bx, by] = lightTarget(sim, rect);
      // Carry the pointer's sweep into the spring so a flick swings it.
      sim.vx = clamp(sim.vx + (bx - ax) * LIGHT_KICK, LIGHT_MAX_SPEED);
      sim.vy = clamp(sim.vy + (by - ay) * LIGHT_KICK, LIGHT_MAX_SPEED);
      wake();
    };
    const onLeave = () => {
      sim.px = null;
      sim.py = null;
      sim.pressed = -1;
      wake();
    };
    const onDown = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      sim.pressed = nearestKey(sim, e.clientX - rect.left, e.clientY - rect.top);
      if (!moving) return snap();
      sim.px = e.clientX;
      sim.py = e.clientY;
      wake();
    };
    const onUp = (e: PointerEvent) => {
      if (sim.pressed < 0) return;
      sim.pressed = -1;
      if (!moving) return snap();
      // Touch has no hover: once the finger lifts, the light goes home.
      if (e.pointerType !== "mouse") {
        sim.px = null;
        sim.py = null;
      }
      wake();
    };

    const remeasure = () => measure(root, sim);
    remeasure();
    const ro = new ResizeObserver(remeasure);
    ro.observe(root);
    document.fonts?.ready.then(remeasure).catch(() => undefined);

    if (moving) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    root.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      // Leave the letters at rest: the next run (or a still one) starts from the composed 45° frame.
      sim.lx = REST;
      sim.ly = REST;
      for (const k of sim.keys) k.p = 0;
      drawKeys(sim);
    };
  }, [rootRef, text, depth, step, interactive, moving, onScreen]);
}

/**
 * Solid 3D type built from stacked text layers (no WebGL, no canvas). The light follows the pointer: the extrusion
 * swings away from it on a spring and shortens when the pointer is right over the word. Letters near the pointer dip
 * like keycaps and the one under a click or tap presses in. The words stay readable by screen readers as plain text.
 */
export function ExtrudedText({ text, as: Tag = "div", depth = 12, length = 0.2, color = "foreground", accent, interactive = true, paused = false, className, style, ...props }: ExtrudedTextProps) {
  const rootRef = useRef<HTMLElement | null>(null);
  const layers = Math.round(Math.min(16, Math.max(6, Number.isFinite(depth) ? depth : 12)));
  const step = (Number.isFinite(length) ? Math.max(0, length) : 0.2) / layers;
  const inView = useInView(rootRef);
  const visible = usePageVisible();
  const reduced = useReducedMotion();
  const onScreen = inView && visible;
  useExtrusion(rootRef, text, layers, step, interactive, onScreen && !paused && !reduced, onScreen);

  const words = text.split(WHITESPACE).filter(Boolean);

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        rootRef.current = node;
      }}
      data-su-extruded=""
      className={cn("relative touch-manipulation select-none text-5xl font-bold tracking-tight", className)}
      style={{ "--su-ex-face": tokenColor(color), ...style } as CSSProperties}
      {...props}
    >
      <style href="su-extruded-text" precedence="default">
        {CSS}
      </style>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, w) => (
          <span key={`${w}-${word}`}>
            {w > 0 ? " " : null}
            <span className="inline-block whitespace-nowrap">
              {graphemes(word).map((char, c) => (
                <Letter key={`${c}-${char}`} char={char} depth={layers} step={step} accent={accent} />
              ))}
            </span>
          </span>
        ))}
      </span>
    </Tag>
  );
}
