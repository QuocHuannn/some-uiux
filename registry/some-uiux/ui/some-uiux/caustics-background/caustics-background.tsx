"use client";
/** @registry name="caustics-background" type="block" title="Caustics Background" description="A hero on the floor of a pool: a web of caustic light drifts across the water, clicks and quick pointer passes drop rings that bend the light, and the headline and buttons cast soft shadows on the floor that wobble with the water. WebGL2 on the shared shader canvas, theme colours, paused offscreen, a still floor under reduced motion and a CSS fallback without WebGL2." */

// Adapted from kokonut-labs/kokonutui (MIT, © 2025 kokonutUI) components/kokonutui/caustics-background.tsx @04a93c6.

import { createElement, useEffect, useRef, type ReactNode } from "react";
import { BackgroundFrame } from "@/components/ui/some-uiux/blocks/backgrounds/background-frame";
import { densityScale, intensityScale, speedScale, tokenColor, type BackgroundProps } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { drawScale, watchContent } from "@/components/ui/some-uiux/blocks/backgrounds/bg-canvas";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { ShaderCanvas, type ShaderCanvasHandle } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";
import { onPaper } from "@/lib/some-uiux/utils";

export interface CausticsBackgroundProps extends Omit<BackgroundProps, "color"> {
  /** The pool floor: a theme token, a CSS variable or any CSS colour. Default a pale mint in light mode, a deep teal in dark. */
  color?: string;
  /** The caustic light. Default the page background in light mode (white light), a bright teal in dark. */
  light?: string;
  /** Clicks and taps drop a ring; a quick pointer pass leaves a wake of small rings. Default true. */
  interactive?: boolean;
  /** Content marked `data-shadow` casts a soft shadow on the floor. Default true. */
  shadows?: boolean;
}

/** Rings alive at once; a new one replaces the oldest. */
const RIPPLES = 12;
/** Width of one caustic cell at medium density, in CSS px. */
const CELL = 150;
/** Where the floor shadow lands from what casts it, and how soft it is, in CSS px. */
const SHADOW_X = 16;
const SHADOW_Y = 30;
const SHADOW_BLUR = 7;
/** A pointer moving faster than this (px per ms) leaves a wake, one small ring every WAKE_EVERY ms. */
const WAKE_SPEED = 0.25;
const WAKE_EVERY = 70;

const FRAGMENT = `#version 300 es
precision highp float;

uniform float u_time;
// Shared with the vertex stage, which declares them mediump: a uniform's precision must match in both stages.
uniform mediump vec2 u_resolution;
uniform mediump float u_pixelRatio;
uniform vec4 u_ripples[${RIPPLES}];
uniform sampler2D u_mask;
uniform float u_shadows;
uniform vec4 u_water;
uniform vec4 u_light;
uniform float u_cell;
uniform float u_intensity;

in vec2 v_uv;
out vec4 fragColor;

const float TAU = 6.28318530718;

vec2 hash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

// The bright web of light on a pool floor: the edges between drifting cells, where the waves focus the sun.
float caustic(vec2 p, float t) {
  vec2 q = p;
  p += 0.34 * vec2(sin(p.y * 1.3 + t * 0.9), cos(p.x * 1.1 - t * 0.7));
  p += 0.12 * vec2(sin(p.y * 3.1 - t), cos(p.x * 2.7 + t * 1.2));
  vec2 n = floor(p);
  vec2 f = fract(p);
  float f1 = 8.0;
  float f2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = 0.5 + 0.42 * sin(t + TAU * hash(n + g));
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < f1) {
        f2 = f1;
        f1 = d;
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  float edge = sqrt(f2) - sqrt(f1);
  // A sharp core and a soft halo, brighter in some patches than others.
  float line = pow(1.0 - smoothstep(0.0, 0.14, edge), 2.0);
  float halo = 1.0 - smoothstep(0.0, 0.32, edge);
  float glint = 0.6 + 0.4 * sin(q.x * 0.55 + t * 0.6) * cos(q.y * 0.45 - t * 0.5);
  return (line * 0.85 + halo * 0.18) * glint;
}

void main() {
  vec2 res = u_resolution / u_pixelRatio;
  // CSS px from the top left, the same space as the rings and the shadow mask.
  vec2 px = vec2(v_uv.x, 1.0 - v_uv.y) * res;
  vec2 bend = vec2(0.0);
  float focus = 0.0;
  for (int k = 0; k < ${RIPPLES}; k++) {
    vec4 r = u_ripples[k];
    float age = u_time - r.z;
    if (r.w <= 0.0 || age < 0.0 || age > 4.0) continue;
    vec2 d = px - r.xy;
    float dist = length(d);
    float x = dist - age * 240.0;
    float env = r.w * exp(-age * 0.8) * exp(-x * x / 2600.0) / (1.0 + dist * 0.002);
    bend += (d / max(dist, 1.0)) * sin(x * 0.085) * env * 26.0;
    focus += cos(x * 0.085) * env;
  }
  vec2 uv = (px + bend) / u_cell;
  float t = u_time * 0.5;
  float c = caustic(uv, t);
  // A fainter, finer web drifting under the first gives the floor depth.
  c = max(c, caustic(uv * 1.9 + 7.3, t * 0.8 + 3.0) * 0.22);
  // A ring's crest focuses light like a lens and its trough spreads it: a bright band with a dim one beside it.
  c = clamp((c * (1.0 + focus * 1.2) + focus * 0.4) * u_intensity, 0.0, 1.0);

  // Whatever floats on the surface blocks the light under it; the water bends the shadow the same way.
  float shade = 0.0;
  if (u_shadows > 0.5) {
    vec2 sway = vec2(sin(u_time * 0.7), cos(u_time * 0.55)) * 2.5;
    vec2 s = (px - vec2(${SHADOW_X}.0, ${SHADOW_Y}.0) - bend * 1.4 - sway) / res;
    shade = texture(u_mask, s).r;
  }
  vec3 floorColor = u_water.rgb * (1.0 - shade * 0.08);
  vec3 col = mix(floorColor, u_light.rgb, c * (1.0 - shade * 0.9));
  fragColor = vec4(col, 1.0);
}
`;

/** Light and dark defaults: a pale mint floor under white light, and a deep teal floor under teal light. */
const CSS = `
[data-su-bg="caustics-background"] { --su-caustics-water: color-mix(in oklab, var(--chart-3) 20%, var(--background)); --su-caustics-light: var(--background); }
.dark [data-su-bg="caustics-background"] { --su-caustics-water: color-mix(in oklab, var(--chart-3) 14%, var(--background)); --su-caustics-light: color-mix(in oklab, var(--chart-3) 62%, var(--background)); }
`;

/**
 * Paints everything that floats (`data-shadow` elements) into a soft white-on-black mask in the field's CSS px: text
 * with `data-shadow="text"` as its glyphs, anything else as its rounded box.
 */
function drawMask(canvas: HTMLCanvasElement, root: HTMLElement) {
  const rect = root.getBoundingClientRect();
  // Screen px to the field's own CSS px, so the shadow lines up under CSS zoom too.
  const k = 1 / drawScale(root);
  canvas.width = Math.max(1, Math.round(rect.width * k));
  canvas.height = Math.max(1, Math.round(rect.height * k));
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "black";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.filter = `blur(${SHADOW_BLUR}px)`;
  ctx.fillStyle = "white";
  for (const el of root.querySelectorAll<HTMLElement>("[data-shadow]")) {
    const box = el.getBoundingClientRect();
    const x = (box.left - rect.left) * k;
    const y = (box.top - rect.top) * k;
    if (el.dataset.shadow === "text") {
      const style = getComputedStyle(el);
      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ctx.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
      ctx.textBaseline = "alphabetic";
      const m = ctx.measureText(el.textContent ?? "");
      ctx.fillText(el.textContent ?? "", x, y + (box.height * k + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
    } else {
      ctx.beginPath();
      ctx.roundRect(x, y, box.width * k, box.height * k, Number.parseFloat(getComputedStyle(el).borderRadius) || 0);
      ctx.fill();
    }
  }
}

const EMPTY_RIPPLES = Array.from({ length: RIPPLES }, () => [0, 0, 0, 0]);

/**
 * The floor of a pool behind your content: a web of caustic light (two layers of drifting cells) in theme colours.
 * Clicks and taps drop rings that bend the light as they spread, and a quick pointer pass leaves a wake. Elements
 * marked `data-shadow="text"` (one word or line each; ShadowText splits a heading for you) or `data-shadow="box"`
 * cast soft shadows on the floor that sway and bend with the water. Built on ShaderCanvas: it stops offscreen and in
 * hidden tabs, holds a still floor under reduced motion (no rings), survives a lost GPU context and shows a CSS
 * fallback without WebGL2.
 */
export function CausticsBackground({
  density,
  speed,
  color,
  light,
  mask = "none",
  focus = "none",
  intensity,
  paused,
  interactive = true,
  shadows = true,
  className,
  style,
  children,
}: CausticsBackgroundProps) {
  const root = useRef<HTMLDivElement>(null);
  const shader = useRef<ShaderCanvasHandle>(null);
  const reduced = useReducedMotion();
  const water = color ? tokenColor(color) : "var(--su-caustics-water)";
  const glow = light ? tokenColor(light) : "var(--su-caustics-light)";
  const s = speedScale(speed);
  const touchable = interactive && !reduced && !paused && s > 0;

  // The shadow mask: drawn from the content, re-uploaded on resize, content changes and when web fonts land.
  useEffect(() => {
    const el = root.current;
    if (!el || !shadows) return;
    const canvas = document.createElement("canvas");
    let raf = 0;
    const cast = () => {
      drawMask(canvas, el);
      shader.current?.setUniforms({ u_mask: canvas });
    };
    const redraw = () => {
      cancelAnimationFrame(raf);
      // One redraw per frame at most, after layout settles.
      raf = requestAnimationFrame(cast);
    };
    redraw();
    const ro = new ResizeObserver(redraw);
    ro.observe(el);
    const offPaper = onPaper(cast);
    const unwatch = watchContent(el, redraw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      offPaper();
      unwatch();
    };
  }, [shadows, children]);

  // Rings: written straight to the shader, never through React.
  useEffect(() => {
    const el = root.current;
    if (!el || !touchable) return;
    const ripples = EMPTY_RIPPLES.map((r) => [...r]);
    let next = 0;
    const hand = { x: 0, y: 0, t: 0, wake: 0 };
    const drop = (x: number, y: number, strength: number) => {
      const h = shader.current;
      if (!h) return;
      ripples[next] = [x, y, h.getFrame() / 1000, strength];
      next = (next + 1) % RIPPLES;
      h.setUniforms({ u_ripples: ripples.map((r) => [...r]) });
    };
    const local = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const k = 1 / drawScale(el);
      return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
    };
    const onMove = (e: PointerEvent) => {
      const p = local(e);
      const dt = Math.max(1, e.timeStamp - hand.t);
      const fast = Math.hypot(p.x - hand.x, p.y - hand.y) / dt;
      // A quick pass over the water leaves a trail of small rings.
      if (hand.t && fast > WAKE_SPEED && e.timeStamp - hand.wake > WAKE_EVERY) {
        drop(p.x, p.y, Math.min(0.45, fast * 0.25));
        hand.wake = e.timeStamp;
      }
      hand.x = p.x;
      hand.y = p.y;
      hand.t = e.timeStamp;
    };
    const onLeave = () => {
      hand.t = 0;
    };
    const onDown = (e: PointerEvent) => {
      // Clicks on the content (links, buttons, fields) are not meant for the water.
      if ((e.target as Element | null)?.closest?.("a, button, input, textarea, select, label, [role=button]")) return;
      const p = local(e);
      drop(p.x, p.y, 1.4);
    };
    // One ring when it first shows, so the water says it can be touched.
    const first = window.setTimeout(() => {
      const r = el.getBoundingClientRect();
      const k = 1 / drawScale(el);
      drop(r.width * k * 0.68, r.height * k * 0.3, 1.1);
    }, 600);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerdown", onDown);
    return () => {
      window.clearTimeout(first);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", onDown);
    };
  }, [touchable]);

  const fallback = `radial-gradient(38% 30% at 28% 32%, color-mix(in oklab, ${glow} 38%, transparent), transparent 70%), radial-gradient(34% 28% at 74% 62%, color-mix(in oklab, ${glow} 30%, transparent), transparent 70%), radial-gradient(30% 24% at 58% 18%, color-mix(in oklab, ${glow} 24%, transparent), transparent 70%), ${water}`;

  return (
    <BackgroundFrame
      ref={root}
      name="caustics-background"
      live={!paused}
      mask={mask}
      focus={focus}
      css={CSS}
      className={className}
      // The floor colour on the root too: it is the surface the copy is read against (and what contrast checks see).
      style={{ background: water, ...style }}
      layer={
        <ShaderCanvas
          ref={shader}
          fragment={FRAGMENT}
          className="absolute inset-0"
          speed={s}
          paused={paused}
          // A still frame (reduced motion, speed 0) that shows a well-formed web, not the first instant.
          frame={8000}
          maxDpr={1.5}
          fallback={fallback}
          uniforms={{
            u_water: water,
            u_light: glow,
            u_cell: CELL / densityScale(density),
            u_intensity: intensityScale(intensity),
            u_shadows: shadows ? 1 : 0,
            u_ripples: EMPTY_RIPPLES,
          }}
        />
      }
    >
      {children}
    </BackgroundFrame>
  );
}

export interface ShadowTextProps {
  /** The words. Each word becomes its own shadow caster, so the shadow follows the text wherever it wraps. */
  children: string;
  /** Element to render. Default "h2". */
  as?: "h1" | "h2" | "h3" | "p" | "span" | "div";
  className?: string;
}

/** A heading whose words cast shadows on a CausticsBackground floor (each word marked data-shadow="text"). */
export function ShadowText({ children, as = "h2", className }: ShadowTextProps): ReactNode {
  const words = children.split(/\s+/).filter(Boolean);
  return createElement(
    as,
    { className },
    words.map((word, i) => (
      <span key={`${i}-${word}`}>
        <span data-shadow="text">{word}</span>
        {i < words.length - 1 ? " " : null}
      </span>
    )),
  );
}
