"use client";
/** @registry name="mesh-gradient" type="block" title="Mesh Gradient" description="A flowing GPU mesh of up to ten colour spots with organic distortion and swirl, in your theme's colours, behind your content. Optional grain, a CSS fallback, still under reduced motion." */

/**
 * MeshGradient: colour spots drift on their own looping paths; every pixel is an inverse-distance blend of all of
 * them, after a soft wave distortion and a swirl around the centre, so the field never shows hard edges. Colours
 * are theme tokens by default and are re-read when the theme changes. It sits in the background frame shared by
 * every background (fade mask, quiet zone behind your copy) and draws only when on screen.
 */

import type { CSSProperties, ReactNode, Ref } from "react";
// Adapted from paper-design/shaders (Apache-2.0, © Paper Shaders) packages/shaders/src/shaders/mesh-gradient.ts @0b37965.
// Modified by some-uiux.

import { BackgroundFrame } from "@/components/ui/some-uiux/blocks/backgrounds/background-frame";
import type { BgFocus, BgMask } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { GLSL_HASH21, GLSL_PI, GLSL_ROTATE, ShaderCanvas, cssColor, overBackground, sizingUniforms, type ShaderCanvasHandle, type ShaderSizing } from "@/components/ui/some-uiux/shader-canvas/shader-canvas";

export const MESH_MAX_COLORS = 10;

/** Default palette: theme tokens, so the field follows light and dark and any theme preset. */
export const MESH_DEFAULT_COLORS = ["var(--su-brand, var(--chart-1))", "background", "chart-5", "chart-4", "var(--su-brand, var(--chart-1))"];

// language=GLSL
const FRAGMENT = `#version 300 es
precision mediump float;

uniform float u_time;
uniform vec4 u_colors[${MESH_MAX_COLORS}];
uniform float u_colorsCount;
uniform float u_distortion;
uniform float u_swirl;
uniform float u_grainMixer;
uniform float u_grainOverlay;

in vec2 v_objectUV;
out vec4 fragColor;

${GLSL_PI}
${GLSL_ROTATE}
${GLSL_HASH21}

float valueNoise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Each spot loops on its own Lissajous-like path.
vec2 getPosition(int i, float t) {
  float a = float(i) * .37;
  float b = .6 + fract(float(i) / 3.) * .9;
  float c = .8 + fract(float(i + 1) / 4.);
  return .5 + .5 * vec2(sin(t * b + a), cos(t * c + a * 1.5));
}

void main() {
  vec2 uv = v_objectUV + .5;
  vec2 grainUV = uv * 1000.;

  float mixerGrain = 0.;
  if (u_grainMixer > 0.) {
    mixerGrain = .4 * u_grainMixer * (valueNoise(grainUV) - .5);
  }

  float t = .5 * (u_time + 41.5);

  // Soft waves, strongest in the middle.
  float radius = smoothstep(0., 1., length(uv - .5));
  float center = 1. - radius;
  for (float i = 1.; i <= 2.; i++) {
    uv.x += u_distortion * center / i * sin(t + i * .4 * smoothstep(.0, 1., uv.y)) * cos(.2 * t + i * 2.4 * smoothstep(.0, 1., uv.y));
    uv.y += u_distortion * center / i * cos(t + i * 2. * smoothstep(.0, 1., uv.x));
  }

  // Swirl: rotate more the further from the centre.
  vec2 uvRotated = rotate(uv - .5, -3. * u_swirl * radius) + .5;

  vec3 color = vec3(0.);
  float opacity = 0.;
  float totalWeight = 0.;
  for (int i = 0; i < ${MESH_MAX_COLORS}; i++) {
    if (i >= int(u_colorsCount)) break;
    vec2 pos = getPosition(i, t) + mixerGrain;
    float dist = pow(length(uvRotated - pos), 3.5);
    float weight = 1. / (dist + 1e-3);
    color += u_colors[i].rgb * u_colors[i].a * weight;
    opacity += u_colors[i].a * weight;
    totalWeight += weight;
  }
  color /= max(1e-4, totalWeight);
  opacity /= max(1e-4, totalWeight);

  if (u_grainOverlay > 0.) {
    float g = valueNoise(rotate(grainUV, 1.) + vec2(3.));
    g = mix(g, valueNoise(rotate(grainUV, 2.) + vec2(-1.)), .5);
    g = pow(g, 1.3);
    float gv = g * 2. - 1.;
    float strength = pow((u_grainOverlay <= 1. ? u_grainOverlay : sqrt(u_grainOverlay)) * abs(gv), .8);
    color = mix(color, vec3(step(0., gv)), min(1., .35 * strength));
    opacity += .5 * strength;
  }

  fragColor = vec4(color, clamp(opacity, 0., 1.));
}
`;

/** Where each spot starts (the shader's first frame), as CSS percentages for the fallback. */
function startPositions(n: number): [number, number][] {
  const t = 0.5 * 41.5;
  return Array.from({ length: n }, (_, i) => {
    const a = i * 0.37;
    const b = 0.6 + ((i / 3) % 1) * 0.9;
    const c = 0.8 + (((i + 1) / 4) % 1);
    const x = 0.5 + 0.5 * Math.sin(t * b + a);
    const y = 0.5 + 0.5 * Math.cos(t * c + a * 1.5);
    return [Math.round(x * 100), Math.round((1 - y) * 100)];
  });
}

/** A CSS approximation of the first frame: one soft radial blob per colour over the first colour. */
export function meshFallback(colors: string[]): string {
  const list = colors.length ? colors : MESH_DEFAULT_COLORS;
  const pos = startPositions(list.length);
  const blobs = list.map((c, i) => `radial-gradient(circle at ${pos[i]?.[0] ?? 50}% ${pos[i]?.[1] ?? 50}%, ${cssColor(c)} 0%, transparent 60%)`);
  return `${blobs.join(", ")}, ${cssColor(list[0] ?? "background")}`;
}

export interface MeshGradientProps extends Pick<ShaderSizing, "fit" | "scale" | "rotation" | "offsetX" | "offsetY"> {
  /** 1 to 10 colours: theme tokens ("chart-1", "background"), CSS variables or CSS colours. */
  colors?: string[];
  /** How much of each colour shows, 0 to 1: below 1 it is mixed into the page background (pastel in light, deep in dark), which keeps copy readable. Default 0.65. */
  strength?: number;
  /** Organic wave distortion, 0 to 1. Default 0.8. */
  distortion?: number;
  /** Vortex around the centre, 0 to 1. Default 0.1. */
  swirl?: number;
  /** Grain on the edges between colours, 0 to 1. Default 0. */
  grain?: number;
  /** Black and white film grain over the whole field, 0 to 1. Default 0. */
  grainOverlay?: number;
  /** Time multiplier; 0 holds a still frame. Default 0.6. */
  speed?: number;
  /** Time in ms: a different still frame, or where the motion starts. Default 0. */
  frame?: number;
  /** Holds the motion (it also holds offscreen, in hidden tabs and with prefers-reduced-motion). */
  paused?: boolean;
  /** Fade mask, as on every background. Default "none". */
  mask?: BgMask;
  /** Quiet zone behind your copy. Default "none". */
  focus?: BgFocus;
  /** Pixel budget per frame. Default 1,500,000 (a smooth field scales up invisibly). */
  maxPixelCount?: number;
  className?: string;
  style?: CSSProperties;
  /** Content drawn above the gradient. */
  children?: ReactNode;
  ref?: Ref<ShaderCanvasHandle>;
}

export function MeshGradient({
  colors = MESH_DEFAULT_COLORS,
  strength = 0.65,
  distortion = 0.8,
  swirl = 0.1,
  grain = 0,
  grainOverlay = 0,
  speed = 0.6,
  frame = 0,
  paused,
  fit = "cover",
  scale,
  rotation,
  offsetX,
  offsetY,
  mask = "none",
  focus = "none",
  maxPixelCount = 1_500_000,
  className,
  style,
  children,
  ref,
}: MeshGradientProps) {
  const list = (colors.length ? colors : MESH_DEFAULT_COLORS).slice(0, MESH_MAX_COLORS).map((c) => overBackground(c, strength));
  const fallback = meshFallback(list);
  return (
    <BackgroundFrame
      name="mesh-gradient"
      live={!paused}
      mask={mask}
      focus={focus}
      className={className}
      style={style}
      layer={
        <ShaderCanvas
          ref={ref}
          fragment={FRAGMENT}
          className="absolute inset-0"
          speed={speed}
          frame={frame}
          paused={paused}
          // A smooth field needs no more than one pixel per CSS px; grain does.
          maxDpr={grain > 0 || grainOverlay > 0 ? 2 : 1}
          maxPixelCount={maxPixelCount}
          fallback={fallback}
          uniforms={{
            ...sizingUniforms({ fit, scale, rotation, offsetX, offsetY }),
            u_colors: list,
            u_colorsCount: list.length,
            u_distortion: distortion,
            u_swirl: swirl,
            u_grainMixer: grain,
            u_grainOverlay: grainOverlay,
          }}
        />
      }
    >
      {children}
    </BackgroundFrame>
  );
}
