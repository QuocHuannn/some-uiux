"use client";
/** @registry name="assistant-edge-glow" type="block" title="Assistant Edge Glow" description="The 'assistant is working' edge light: luminous colour trails that run around a prompt box, a panel or the whole screen. Idle, thinking (a slow pulse), speaking (faster and brighter) and done (a soft contour that fades), announced to screen readers." */

// Adapted from paper-design/shaders (Apache-2.0, © Paper Shaders) packages/shaders/src/shaders/pulsing-border.ts @0b37965.
// Modified by some-uiux.

/**
 * AssistantEdgeGlow: wraps any box and draws coloured light running along its rounded edge. The shader places a few
 * spots per colour on the contour, each sliding around it at its own speed and blending additively, with an
 * optional heartbeat pulse and a smoky halo. Each assistant state is a set of targets (speed, brightness, pulse,
 * colours); every frame eases the current values toward them, so states blend instead of jumping. The canvas exists
 * only while the glow shows, and a polite live region says what the assistant is doing.
 */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { watchTheme } from "@/components/ui/some-uiux/blocks/backgrounds/bg-canvas";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";
import { GLSL_DEBAND, GLSL_PI, ShaderCanvas, cssColor, noiseTexture, resolveShaderColor, type ShaderCanvasHandle, type ShaderFrame } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";

export type EdgeGlowState = "idle" | "thinking" | "speaking" | "done";
type ActiveState = Exclude<EdgeGlowState, "idle">;

export interface AssistantEdgeGlowProps {
  /** What the assistant is doing. idle hides the glow; done shows a soft contour, then fades. Default "idle". */
  state?: EdgeGlowState;
  /** "outside": the light spills around the box (a prompt box, a card). "inside": it stays within the edges (a panel, the whole screen). Default "outside". */
  placement?: "outside" | "inside";
  /** How far the light reaches from the edge, in px. Default 22. */
  spread?: number;
  /** Corner radius of the edge in px. Default: read from the first child's border radius. */
  radius?: number;
  /** Colours per state: theme tokens, CSS variables or CSS colours (up to 5). */
  colors?: Partial<Record<ActiveState, string[]>>;
  /** What screen readers hear for each state; "" says nothing. */
  labels?: Partial<Record<EdgeGlowState, string>>;
  /** Milliseconds the done contour stays before it fades. Default 1200. */
  doneHold?: number;
  className?: string;
  style?: CSSProperties;
  /** The box the light runs around. */
  children?: ReactNode;
}

export const EDGE_GLOW_COLORS: Record<ActiveState, string[]> = {
  thinking: ["var(--su-brand, var(--chart-1))", "chart-3", "var(--su-brand, var(--chart-1))"],
  speaking: ["var(--su-brand, var(--chart-1))", "chart-5", "chart-4"],
  done: ["chart-3"],
};

export const EDGE_GLOW_LABELS: Record<EdgeGlowState, string> = {
  idle: "",
  thinking: "Assistant is thinking",
  speaking: "Assistant is responding",
  done: "Response complete",
};

const MAX_COLORS = 5;

/** Per-state targets: time rate, spot brightness, additive glow, heartbeat, halo, spot length. */
const LOOK: Record<ActiveState, { speed: number; intensity: number; bloom: number; pulse: number; smoke: number; spotSize: number }> = {
  thinking: { speed: 0.55, intensity: 0.12, bloom: 0.3, pulse: 0.35, smoke: 0.25, spotSize: 0.35 },
  speaking: { speed: 1.5, intensity: 0.32, bloom: 0.5, pulse: 0, smoke: 0.45, spotSize: 0.55 },
  done: { speed: 0.4, intensity: 0.25, bloom: 0.35, pulse: 0, smoke: 0, spotSize: 1.2 },
};

// language=GLSL
const FRAGMENT = `#version 300 es
precision lowp float;

uniform float u_time;
uniform vec4 u_colors[${MAX_COLORS}];
uniform float u_colorsCount;
uniform float u_roundness;
uniform float u_thickness;
uniform float u_marginLeft;
uniform float u_marginRight;
uniform float u_marginTop;
uniform float u_marginBottom;
uniform float u_softness;
uniform float u_intensity;
uniform float u_bloom;
uniform float u_spotSize;
uniform float u_spots;
uniform float u_pulse;
uniform float u_smoke;
uniform float u_smokeSize;

uniform sampler2D u_noiseTexture;

in vec2 v_responsiveUV;
in vec2 v_responsiveBoxGivenSize;
in vec2 v_patternUV;

out vec4 fragColor;

${GLSL_PI}

// A double heartbeat: a strong beat, then a softer one.
float beat(float time) {
  float first = pow(abs(sin(time * TWO_PI)), 10.);
  float second = pow(abs(sin((time - .15) * TWO_PI)), 10.);
  return clamp(first + 0.6 * second, 0.0, 1.0);
}

float roundedBox(vec2 uv, vec2 halfSize, float distance, float cornerDistance, float thickness, float softness) {
  float borderDistance = abs(distance);
  float aa = 2. * fwidth(distance);
  float border = 1. - smoothstep(min(mix(thickness, -thickness, softness), thickness + aa), max(mix(thickness, -thickness, softness), thickness + aa), borderDistance);
  float cornerFadeCircles = 0.;
  cornerFadeCircles = mix(1., cornerFadeCircles, smoothstep(0., 1., length((uv + halfSize) / thickness)));
  cornerFadeCircles = mix(1., cornerFadeCircles, smoothstep(0., 1., length((uv - vec2(-halfSize.x, halfSize.y)) / thickness)));
  cornerFadeCircles = mix(1., cornerFadeCircles, smoothstep(0., 1., length((uv - vec2(halfSize.x, -halfSize.y)) / thickness)));
  cornerFadeCircles = mix(1., cornerFadeCircles, smoothstep(0., 1., length((uv - halfSize) / thickness)));
  aa = fwidth(cornerDistance);
  float cornerFade = smoothstep(0., mix(aa, thickness, softness), cornerDistance);
  cornerFade *= cornerFadeCircles;
  return border + cornerFade;
}

vec2 randomGB(vec2 p) {
  vec2 uv = floor(p) / 100. + .5;
  return texture(u_noiseTexture, fract(uv)).gb;
}
float randomG(vec2 p) {
  vec2 uv = floor(p) / 100. + .5;
  return texture(u_noiseTexture, fract(uv)).g;
}
float valueNoise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = randomG(i);
  float b = randomG(i + vec2(1.0, 0.0));
  float c = randomG(i + vec2(0.0, 1.0));
  float d = randomG(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void main() {
  float t = 1.2 * (u_time + 109.);

  vec2 borderUV = v_responsiveUV;
  float pulse = u_pulse * beat(.18 * u_time);

  float canvasRatio = v_responsiveBoxGivenSize.x / v_responsiveBoxGivenSize.y;
  vec2 halfSize = vec2(.5);
  borderUV.x *= max(canvasRatio, 1.);
  borderUV.y /= min(canvasRatio, 1.);
  halfSize.x *= max(canvasRatio, 1.);
  halfSize.y /= min(canvasRatio, 1.);

  float mL = u_marginLeft;
  float mR = u_marginRight;
  float mT = u_marginTop;
  float mB = u_marginBottom;
  float mX = mL + mR;
  float mY = mT + mB;

  float thickness = .5 * u_thickness * min(halfSize.x, halfSize.y);

  halfSize.x *= (1. - mX);
  halfSize.y *= (1. - mY);

  vec2 centerShift = vec2((mL - mR) * max(canvasRatio, 1.) * 0.5, (mB - mT) / min(canvasRatio, 1.) * 0.5);
  borderUV -= centerShift;
  halfSize -= mix(thickness, 0., u_softness);

  float radius = mix(0., min(halfSize.x, halfSize.y), u_roundness);
  vec2 d = abs(borderUV) - halfSize + radius;
  float outsideDistance = length(max(d, .0001)) - radius;
  float insideDistance = min(max(d.x, d.y), .0001);
  float cornerDistance = abs(min(max(d.x, d.y) - .45 * radius, .0));
  float distance = outsideDistance + insideDistance;

  float borderThickness = mix(thickness, 3. * thickness, u_softness);
  float border = roundedBox(borderUV, halfSize, distance, cornerDistance, borderThickness, u_softness);
  border = pow(border, 1. + u_softness);

  // Smoky halo hugging the contour.
  vec2 smokeUV = .3 * u_smokeSize * v_patternUV;
  float smoke = clamp(3. * valueNoise(2.7 * smokeUV + .5 * t), 0., 1.);
  smoke -= valueNoise(3.4 * smokeUV - .5 * t);
  float smokeThickness = min(.4, max(thickness + .2, .1));
  smoke *= roundedBox(borderUV, halfSize, distance, cornerDistance, smokeThickness, 1.);
  smoke = 30. * smoke * smoke;
  smoke *= mix(0., .5, pow(u_smoke, 2.));
  smoke *= mix(1., pulse, u_pulse);
  border += clamp(smoke, 0., 1.);
  border = clamp(border, 0., 1.);

  vec3 blendColor = vec3(0.);
  float blendAlpha = 0.;
  vec3 addColor = vec3(0.);
  float addAlpha = 0.;

  float bloom = 4. * u_bloom;
  float intensity = 1. + (1. + 4. * u_softness) * u_intensity;
  float angle = atan(borderUV.y, borderUV.x) / TWO_PI;
  float spotShrink = clamp(1. + u_spotSize, 0., 1.);
  float spotGrow = max(u_spotSize, 0.);
  spotGrow = .6 * spotGrow * spotGrow;

  // Each colour sends a few spots around the contour, each at its own speed and direction.
  for (int colorIdx = 0; colorIdx < ${MAX_COLORS}; colorIdx++) {
    if (colorIdx >= int(u_colorsCount)) break;
    float colorIdxF = float(colorIdx);
    vec3 c = u_colors[colorIdx].rgb * u_colors[colorIdx].a;
    float a = u_colors[colorIdx].a;
    for (int spotIdx = 0; spotIdx < 4; spotIdx++) {
      if (spotIdx >= int(u_spots)) break;
      float spotIdxF = float(spotIdx);
      vec2 randVal = randomGB(vec2(spotIdxF * 10. + 2., 40. + colorIdxF));
      float time = (.1 + .15 * abs(sin(spotIdxF * (2. + colorIdxF)) * cos(spotIdxF * (2. + 2.5 * colorIdxF)))) * t + randVal.x * 3.;
      time *= mix(1., -1., step(.5, randVal.y));
      float mask = .5 + .5 * mix(sin(t + spotIdxF * (5. - 1.5 * colorIdxF)), cos(t + spotIdxF * (3. + 1.3 * colorIdxF)), step(mod(colorIdxF, 2.), .5));
      float p = clamp(2. * u_pulse - randVal.x, 0., 1.);
      mask = mix(mask, pulse, p);
      float atg1 = fract(angle + time);
      float spotSize = (.05 + .05 * randVal.x) * spotShrink + spotGrow;
      spotSize = max(mix(spotSize, .1, p), 1e-3);
      float sector = smoothstep(.5 - spotSize, .5, atg1) * (1. - smoothstep(.5, .5 + spotSize, atg1));
      sector *= spotShrink * mask * border * intensity;
      sector = clamp(sector, 0., 1.);
      vec3 srcColor = c * sector;
      float srcAlpha = a * sector;
      blendColor += ((1. - blendAlpha) * srcColor);
      blendAlpha = blendAlpha + (1. - blendAlpha) * srcAlpha;
      addColor += srcColor;
      addAlpha += srcAlpha;
    }
  }

  vec3 color = mix(blendColor, addColor, bloom);
  float opacity = clamp(mix(blendAlpha, addAlpha, bloom), 0., 1.);
  ${GLSL_DEBAND}
  fragColor = vec4(color, opacity);
}
`;

type Vec4 = [number, number, number, number];

/** A palette as exactly MAX_COLORS slots: the colours, then transparent, so two palettes always line up for blending. */
function slots(el: HTMLElement, colors: string[]): Vec4[] {
  const out: Vec4[] = colors.slice(0, MAX_COLORS).map((c) => resolveShaderColor(el, c));
  while (out.length < MAX_COLORS) out.push([0, 0, 0, 0]);
  return out;
}

export function AssistantEdgeGlow({ state = "idle", placement = "outside", spread = 22, radius, colors, labels, doneHold = 1200, className, style, children }: AssistantEdgeGlowProps) {
  const root = useRef<HTMLDivElement>(null);
  const shader = useRef<ShaderCanvasHandle>(null);
  const reduced = useReducedMotion();
  // The done contour fades after doneHold; any new state clears that (adjusted during render, not in an effect).
  const [faded, setFaded] = useState(false);
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    setFaded(false);
  }
  const shown = state !== "idle" && !(state === "done" && faded);
  // The canvas mounts with the first visible state and unmounts after the fade-out, freeing the WebGL context.
  const [mounted, setMounted] = useState(shown);
  if (shown && !mounted) setMounted(true);
  const [measured, setMeasured] = useState(12);
  const edgeRadius = radius ?? measured;
  const look = state === "idle" ? "done" : state;
  const paletteKey = (colors?.[look] ?? EDGE_GLOW_COLORS[look]).slice(0, MAX_COLORS).join("|");

  // Targets and the values eased toward them, read by the per-frame hook.
  const target = useRef({ ...LOOK[look], colors: [] as Vec4[] });
  const current = useRef<{ intensity: number; bloom: number; pulse: number; smoke: number; spotSize: number; colors: Vec4[] } | null>(null);

  useEffect(() => {
    if (state !== "done") return;
    const id = window.setTimeout(() => setFaded(true), doneHold);
    return () => window.clearTimeout(id);
  }, [state, doneHold]);

  useEffect(() => {
    if (shown) return;
    const id = window.setTimeout(() => setMounted(false), 700);
    return () => window.clearTimeout(id);
  }, [shown]);

  // Resolve the palette before the canvas draws (layout effects run before the child's mount effect), and again on theme change.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const resolve = () => {
      target.current = { ...LOOK[look], colors: slots(el, paletteKey.split("|")) };
      if (reduced) {
        // Reduced motion: a still, full soft contour in the state's colours, no pulse or halo.
        target.current = { ...target.current, pulse: 0, smoke: 0, spotSize: 1.2, intensity: 0.05, bloom: 0.15 };
        current.current = null;
      }
      shader.current?.render();
    };
    resolve();
    return watchTheme(resolve);
  }, [paletteKey, look, reduced, mounted]);

  // A still canvas (reduced motion, offscreen) redraws when the geometry changes.
  useEffect(() => shader.current?.render(), [edgeRadius, spread, placement]);

  // Corner radius from the wrapped box unless given (the observer also reports once on start).
  useEffect(() => {
    const child = root.current?.firstElementChild;
    if (radius !== undefined || !(child instanceof HTMLElement)) return;
    const ro = new ResizeObserver(() => setMeasured(parseFloat(getComputedStyle(child).borderTopLeftRadius) || 0));
    ro.observe(child);
    return () => ro.disconnect();
  }, [radius]);

  const outside = placement === "outside";
  const thicknessPx = Math.max(2, spread / 3);
  const softness = 0.75;

  const onFrame = (f: ShaderFrame) => {
    const tg = target.current;
    const k = f.dt === 0 || !current.current ? 1 : 1 - Math.exp(-f.dt / 320);
    const prev = current.current ?? { intensity: tg.intensity, bloom: tg.bloom, pulse: tg.pulse, smoke: tg.smoke, spotSize: tg.spotSize, colors: tg.colors.map((c) => [...c] as Vec4) };
    const mix = (a: number, b: number) => a + (b - a) * k;
    const next = {
      intensity: mix(prev.intensity, tg.intensity),
      bloom: mix(prev.bloom, tg.bloom),
      pulse: mix(prev.pulse, tg.pulse),
      smoke: mix(prev.smoke, tg.smoke),
      spotSize: mix(prev.spotSize, tg.spotSize),
      colors: tg.colors.map((c, i) => c.map((v, j) => mix(prev.colors[i]?.[j] ?? v, v)) as Vec4),
    };
    current.current = next;
    // Geometry in CSS px: put the middle of the light on the box's edge, whatever the canvas size.
    const w = f.width / f.pixelRatio;
    const h = f.height / f.pixelRatio;
    const unit = Math.max(1, Math.min(w, h));
    const inset = outside ? spread : 0;
    const shift = (1 - softness) * thicknessPx;
    const mx = Math.max(0, inset - shift) / w;
    const my = Math.max(0, inset - shift) / h;
    const half = Math.max(1e-3, Math.min((w - 2 * inset) / 2, (h - 2 * inset) / 2) / unit);
    f.setUniforms({
      u_colors: next.colors,
      u_colorsCount: MAX_COLORS,
      u_intensity: next.intensity,
      u_bloom: next.bloom,
      u_pulse: next.pulse,
      u_smoke: next.smoke,
      u_spotSize: next.spotSize,
      u_marginLeft: mx,
      u_marginRight: mx,
      u_marginTop: my,
      u_marginBottom: my,
      u_thickness: (4 * thicknessPx) / unit,
      u_roundness: Math.min(1, edgeRadius / unit / half),
    });
  };

  const say = (labels?.[state] ?? EDGE_GLOW_LABELS[state]) || "";
  const fallbackColor = cssColor(paletteKey.split("|")[0] || "chart-1");

  return (
    <div ref={root} data-state={state} className={cn("relative isolate", className)} style={style}>
      {children}
      <div
        aria-hidden="true"
        className={cn("pointer-events-none absolute motion-safe:transition-opacity motion-safe:duration-500", outside ? "-z-10" : "z-10", shown ? "opacity-100" : "opacity-0")}
        style={{ inset: outside ? -spread : 0, borderRadius: edgeRadius + (outside ? spread : 0) }}
      >
        {mounted && (
          <ShaderCanvas
            ref={shader}
            fragment={FRAGMENT}
            className="absolute inset-0"
            speed={LOOK[look].speed}
            maxDpr={1.5}
            onFrame={onFrame}
            fallback={
              <div
                className="absolute"
                style={{
                  inset: outside ? spread : 0,
                  borderRadius: edgeRadius,
                  boxShadow: `0 0 0 1.5px ${fallbackColor}, 0 0 ${spread}px ${Math.round(spread / 4)}px color-mix(in oklab, ${fallbackColor} 45%, transparent)${outside ? "" : `, inset 0 0 ${spread}px color-mix(in oklab, ${fallbackColor} 35%, transparent)`}`,
                }}
              />
            }
            uniforms={{
              u_noiseTexture: noiseTexture(),
              u_softness: softness,
              u_spots: 4,
              u_smokeSize: 0.6,
              u_colorsCount: MAX_COLORS,
            }}
          />
        )}
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {say}
      </span>
    </div>
  );
}
