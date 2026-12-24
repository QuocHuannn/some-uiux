"use client";
/** @registry name="grain-gradient" type="block" title="Grain Gradient" description="A grainy, print-like gradient in seven animated forms (wave, dots, truchet, corners, ripple, blob, sphere), drawn on the GPU in your theme's colours. A CSS fallback, still under reduced motion." */

// Adapted from paper-design/shaders (Apache-2.0, © Paper Shaders) packages/shaders/src/shaders/grain-gradient.ts @0b37965.
// Modified by some-uiux.

/**
 * GrainGradient: one of seven shapes produces a 0..1 field; grainy noise (simplex plus a few octaves of value noise
 * read from a seeded texture) is added on top and the field is cut into colour bands, softened or hard. Pattern
 * shapes (wave, dots, truchet) keep their size in CSS px as the box grows; object shapes (corners, ripple, blob,
 * sphere) are fitted to the box. Colours are theme tokens mixed into the page background by `strength`.
 */

import type { CSSProperties, ReactNode, Ref } from "react";
import { BackgroundFrame } from "@/components/ui/some-uiux/blocks/backgrounds/background-frame";
import type { BgFocus, BgMask } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import {
  GLSL_HASH11,
  GLSL_PI,
  GLSL_ROTATE,
  GLSL_SIMPLEX,
  ShaderCanvas,
  cssColor,
  noiseTexture,
  overBackground,
  sizingUniforms,
  type ShaderCanvasHandle,
  type ShaderFit,
} from "@/components/ui/some-uiux/shader-canvas/shader-canvas";

export const GRAIN_MAX_COLORS = 7;

export type GrainShape = "wave" | "dots" | "truchet" | "corners" | "ripple" | "blob" | "sphere";

export const GRAIN_SHAPES: GrainShape[] = ["wave", "dots", "truchet", "corners", "ripple", "blob", "sphere"];

const SHAPE_ID: Record<GrainShape, number> = { wave: 1, dots: 2, truchet: 3, corners: 4, ripple: 5, blob: 6, sphere: 7 };

/** Per-shape placement that reads well at hero size. Pattern shapes keep CSS-px scale; object shapes fit the box. */
const SHAPE_SIZING: Record<GrainShape, { fit: ShaderFit; scale: number }> = {
  wave: { fit: "none", scale: 1 },
  dots: { fit: "none", scale: 0.6 },
  truchet: { fit: "none", scale: 1 },
  corners: { fit: "cover", scale: 1 },
  ripple: { fit: "cover", scale: 0.5 },
  blob: { fit: "contain", scale: 1.3 },
  sphere: { fit: "contain", scale: 0.85 },
};

export const GRAIN_DEFAULT_COLORS = ["var(--su-brand, var(--chart-1))", "chart-5", "chart-4"];

// language=GLSL
const FRAGMENT = `#version 300 es
precision lowp float;

uniform mediump float u_time;
uniform mediump vec2 u_resolution;
uniform mediump float u_pixelRatio;

uniform sampler2D u_noiseTexture;

uniform vec4 u_colorBack;
uniform vec4 u_colors[${GRAIN_MAX_COLORS}];
uniform float u_colorsCount;
uniform float u_softness;
uniform float u_intensity;
uniform float u_noise;
uniform float u_shape;

uniform mediump float u_worldWidth;
uniform mediump float u_worldHeight;
uniform mediump float u_fit;
uniform mediump float u_scale;
uniform mediump float u_rotation;
uniform mediump float u_offsetX;
uniform mediump float u_offsetY;

in vec2 v_objectUV;
in vec2 v_patternUV;
in vec2 v_objectBoxSize;
in vec2 v_patternBoxSize;

out vec4 fragColor;

${GLSL_PI}
${GLSL_SIMPLEX}
${GLSL_ROTATE}
${GLSL_HASH11}

float randomR(vec2 p) {
  vec2 uv = floor(p) / 100. + .5;
  return texture(u_noiseTexture, fract(uv)).r;
}

float valueNoiseR(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = randomR(i);
  float b = randomR(i + vec2(1.0, 0.0));
  float c = randomR(i + vec2(0.0, 1.0));
  float d = randomR(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec4 fbmR(vec2 n0, vec2 n1, vec2 n2, vec2 n3) {
  float amplitude = 0.2;
  vec4 total = vec4(0.);
  for (int i = 0; i < 3; i++) {
    n0 = rotate(n0, 0.3);
    n1 = rotate(n1, 0.3);
    n2 = rotate(n2, 0.3);
    n3 = rotate(n3, 0.3);
    total.x += valueNoiseR(n0) * amplitude;
    total.y += valueNoiseR(n1) * amplitude;
    total.z += valueNoiseR(n2) * amplitude;
    total.z += valueNoiseR(n3) * amplitude;
    n0 *= 1.99;
    n1 *= 1.99;
    n2 *= 1.99;
    n3 *= 1.99;
    amplitude *= 0.6;
  }
  return total;
}

vec2 truchet(vec2 uv, float idx) {
  idx = fract(((idx - .5) * 2.));
  if (idx > 0.75) {
    uv = vec2(1.0) - uv;
  } else if (idx > 0.5) {
    uv = vec2(1.0 - uv.x, uv.y);
  } else if (idx > 0.25) {
    uv = 1.0 - vec2(1.0 - uv.x, uv.y);
  }
  return uv;
}

void main() {
  float t = .1 * (u_time + 7.);

  vec2 shape_uv = vec2(0.);
  vec2 grain_uv = vec2(0.);

  float r = u_rotation * PI / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);

  // Grain coordinates undo the placement, so grains stay the same size whatever the scale or rotation.
  if (u_shape > 3.5) {
    shape_uv = v_objectUV;
    grain_uv = transpose(graphicRotation) * shape_uv;
    grain_uv *= u_scale;
    grain_uv -= graphicOffset;
    grain_uv *= v_objectBoxSize;
    grain_uv *= .7;
  } else {
    shape_uv = .5 * v_patternUV;
    grain_uv = 100. * v_patternUV;
    grain_uv = transpose(graphicRotation) * grain_uv;
    grain_uv *= u_scale;
    if (u_fit > 0.) {
      vec2 givenBoxSize = max(vec2(u_worldWidth, u_worldHeight), vec2(1.)) * u_pixelRatio;
      vec2 patternBoxGivenSize = vec2(
        (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
        (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
      );
      float patternBoxRatio = patternBoxGivenSize.x / patternBoxGivenSize.y;
      float patternBoxNoFitBoxWidth = patternBoxRatio * min(patternBoxGivenSize.x / patternBoxRatio, patternBoxGivenSize.y);
      grain_uv /= (patternBoxNoFitBoxWidth / v_patternBoxSize.x);
    }
    vec2 patternBoxScale = u_resolution.xy / v_patternBoxSize;
    grain_uv -= graphicOffset / patternBoxScale;
    grain_uv *= 1.6;
  }

  float shape = 0.;

  if (u_shape < 1.5) {
    // Wave
    float wave = cos(.5 * shape_uv.x - 4. * t) * sin(1.5 * shape_uv.x + 2. * t) * (.75 + .25 * cos(6. * t));
    shape = 1. - smoothstep(-1., 1., shape_uv.y + wave);
  } else if (u_shape < 2.5) {
    // Dots on drifting columns
    float stripeIdx = floor(2. * shape_uv.x / TWO_PI);
    float rand = hash11(stripeIdx * 100.);
    rand = sign(rand - .5) * pow(4. * abs(rand), .3);
    shape = sin(shape_uv.x) * cos(shape_uv.y - 5. * rand * t);
    shape = pow(abs(shape), 4.);
  } else if (u_shape < 3.5) {
    // Truchet tiles
    float n2 = valueNoiseR(shape_uv * .4 - 3.75 * t);
    shape_uv.x += 10.;
    shape_uv *= .6;
    vec2 tile = truchet(fract(shape_uv), randomR(floor(shape_uv)));
    float distance1 = length(tile);
    float distance2 = length(tile - vec2(1.));
    n2 -= .5;
    n2 *= .1;
    shape = smoothstep(.2, .55, distance1 + n2) * (1. - smoothstep(.45, .8, distance1 - n2));
    shape += smoothstep(.2, .55, distance2 + n2) * (1. - smoothstep(.45, .8, distance2 - n2));
    shape = pow(shape, 1.5);
  } else if (u_shape < 4.5) {
    // Corners
    shape_uv *= .6;
    vec2 outer = vec2(.5);
    vec2 bl = smoothstep(vec2(0.), outer, shape_uv + vec2(.1 + .1 * sin(3. * t), .2 - .1 * sin(5.25 * t)));
    vec2 tr = smoothstep(vec2(0.), outer, 1. - shape_uv);
    shape = 1. - bl.x * bl.y * tr.x * tr.y;
    shape_uv = -shape_uv;
    bl = smoothstep(vec2(0.), outer, shape_uv + vec2(.1 + .1 * sin(3. * t), .2 - .1 * cos(5.25 * t)));
    tr = smoothstep(vec2(0.), outer, 1. - shape_uv);
    shape -= bl.x * bl.y * tr.x * tr.y;
    shape = 1. - smoothstep(0., 1., shape);
  } else if (u_shape < 5.5) {
    // Ripple
    shape_uv *= 2.;
    float dist = length(.4 * shape_uv);
    shape = sin(pow(dist, 1.2) * 5. - 3. * t) * .5 + .5;
  } else if (u_shape < 6.5) {
    // Blob: four metaball-like lobes
    t *= 2.;
    vec2 f1 = .25 * vec2(1.3 * sin(t), .2 + 1.3 * cos(.6 * t + 4.));
    vec2 f2 = .2 * vec2(1.2 * sin(-t), 1.3 * sin(1.6 * t));
    vec2 f3 = .25 * vec2(1.7 * cos(-.6 * t), cos(-1.6 * t));
    vec2 f4 = .3 * vec2(1.4 * cos(.8 * t), 1.2 * sin(-.6 * t - 3.));
    shape = .5 * pow(1. - clamp(0., 1., length(shape_uv + f1)), 5.);
    shape += .5 * pow(1. - clamp(0., 1., length(shape_uv + f2)), 5.);
    shape += .5 * pow(1. - clamp(0., 1., length(shape_uv + f3)), 5.);
    shape += .5 * pow(1. - clamp(0., 1., length(shape_uv + f4)), 5.);
    shape = smoothstep(.0, .9, shape);
    shape = mix(.0, shape, smoothstep(.25, .3, shape));
  } else {
    // Sphere lit by a moving light
    shape_uv *= 2.;
    float d = 1. - pow(length(shape_uv), 2.);
    vec3 pos = vec3(shape_uv, sqrt(max(d, 0.)));
    vec3 lightPos = normalize(vec3(cos(1.5 * t), .8, sin(1.25 * t)));
    shape = .5 + .5 * dot(lightPos, pos);
    shape *= step(0., d);
  }

  float baseNoise = snoise(grain_uv * .5);
  vec4 fbmVals = fbmR(.002 * grain_uv + 10., .003 * grain_uv, .001 * grain_uv, rotate(.4 * grain_uv, 2.));
  float grainDist = baseNoise * snoise(grain_uv * .2) - fbmVals.x - fbmVals.y;
  float noise = clamp(.75 * baseNoise - fbmVals.w - fbmVals.z, 0., 1.);

  shape += u_intensity * 2. / u_colorsCount * (grainDist + .5);
  shape += u_noise * 10. / u_colorsCount * noise;

  float aa = fwidth(shape);
  shape = clamp(shape - .5 / u_colorsCount, 0., 1.);
  float totalShape = smoothstep(0., u_softness + 2. * aa, clamp(shape * u_colorsCount, 0., 1.));
  float mixer = shape * (u_colorsCount - 1.);

  int cntStop = int(u_colorsCount) - 1;
  vec4 gradient = u_colors[0];
  gradient.rgb *= gradient.a;
  for (int i = 1; i < ${GRAIN_MAX_COLORS}; i++) {
    if (i > cntStop) break;
    float localT = clamp(mixer - float(i - 1), 0., 1.);
    localT = smoothstep(.5 - .5 * u_softness - aa, .5 + .5 * u_softness + aa, localT);
    vec4 c = u_colors[i];
    c.rgb *= c.a;
    gradient = mix(gradient, c, localT);
  }

  vec3 color = gradient.rgb * totalShape;
  float opacity = gradient.a * totalShape;
  vec3 bgColor = u_colorBack.rgb * u_colorBack.a;
  color = color + bgColor * (1.0 - opacity);
  opacity = opacity + u_colorBack.a * (1.0 - opacity);

  fragColor = vec4(color, opacity);
}
`;

/** CSS stand-in: the colours as soft bands over the back colour, angled like the wave. */
export function grainFallback(colors: string[], back: string): string {
  const stops = colors.map((c, i) => `${cssColor(c)} ${Math.round(40 + (i / Math.max(1, colors.length - 1)) * 55)}%`);
  return `linear-gradient(170deg, transparent 30%, ${stops.join(", ")}), ${cssColor(back)}`;
}

export interface GrainGradientProps {
  /** Form of the gradient. Default "wave". */
  shape?: GrainShape;
  /** 1 to 7 colours, banded in order: theme tokens, CSS variables or CSS colours. */
  colors?: string[];
  /** Colour behind the shape. Default "background". "transparent" lets the page show through. */
  colorBack?: string;
  /** How much of each colour shows, 0 to 1; below 1 it is mixed into the page background. Default 0.85. */
  strength?: number;
  /** Colour transitions: 0 hard bands, 1 smooth. Default 0.5. */
  softness?: number;
  /** Grainy distortion between bands, 0 to 1. Default 0.5. */
  intensity?: number;
  /** Speckled noise over the shape, 0 to 1. Default 0.25. */
  noise?: number;
  /** Time multiplier; 0 holds a still frame. Default 1. */
  speed?: number;
  /** Time in ms: a different still frame, or where the motion starts. */
  frame?: number;
  /** Holds the motion (it also holds offscreen, in hidden tabs and with prefers-reduced-motion). */
  paused?: boolean;
  /** Zoom; each shape has its own default. */
  scale?: number;
  /** Degrees. Default 0. */
  rotation?: number;
  offsetX?: number;
  offsetY?: number;
  /** Fade mask, as on every background. Default "none". */
  mask?: BgMask;
  /** Quiet zone behind your copy. Default "none". */
  focus?: BgFocus;
  className?: string;
  style?: CSSProperties;
  /** Content drawn above the gradient. */
  children?: ReactNode;
  ref?: Ref<ShaderCanvasHandle>;
}

export function GrainGradient({
  shape = "wave",
  colors = GRAIN_DEFAULT_COLORS,
  colorBack = "background",
  strength = 0.85,
  softness = 0.5,
  intensity = 0.5,
  noise = 0.25,
  speed = 1,
  frame = 0,
  paused,
  scale,
  rotation = 0,
  offsetX = 0,
  offsetY = 0,
  mask = "none",
  focus = "none",
  className,
  style,
  children,
  ref,
}: GrainGradientProps) {
  const list = (colors.length ? colors : GRAIN_DEFAULT_COLORS).slice(0, GRAIN_MAX_COLORS).map((c) => overBackground(c, strength));
  const sizing = SHAPE_SIZING[shape] ?? SHAPE_SIZING.wave;
  return (
    <BackgroundFrame
      name="grain-gradient"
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
          fallback={grainFallback(list, colorBack)}
          uniforms={{
            ...sizingUniforms({ fit: sizing.fit, scale: scale ?? sizing.scale, rotation, offsetX, offsetY }),
            u_noiseTexture: noiseTexture(),
            u_colorBack: colorBack,
            u_colors: list,
            u_colorsCount: list.length,
            u_softness: softness,
            u_intensity: intensity,
            u_noise: noise,
            u_shape: SHAPE_ID[shape] ?? 1,
          }}
        />
      }
    >
      {children}
    </BackgroundFrame>
  );
}
