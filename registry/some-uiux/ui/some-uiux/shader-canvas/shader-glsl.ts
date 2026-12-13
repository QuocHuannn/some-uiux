/** @registry part-of="shader-canvas" */
// Adapted from paper-design/shaders (Apache-2.0, © Paper Shaders) packages/shaders/src/vertex-shader.ts,
// packages/shaders/src/shader-sizing.ts and packages/shaders/src/shader-utils.ts @0b37965. Modified by some-uiux.

/**
 * The GLSL side of ShaderCanvas: the shared vertex shader (one full-canvas quad that hands the fragment shader
 * several ready-made coordinate systems), the sizing uniforms that drive it, reusable GLSL snippets, and a seeded
 * noise texture. No React and no DOM work at import time.
 */

/**
 * Vertex shader shared by every ShaderCanvas. Outputs, all in the fragment shader as `in vec2 …`:
 * - v_uv: 0..1 across the canvas, (0, 0) bottom left. The simplest choice for a custom shader.
 * - v_objectUV: a square object box centred on the origin (-0.5..0.5 when it fits), after fit, scale, rotation and offset.
 * - v_responsiveUV / v_responsiveBoxGivenSize: a box with the canvas's own aspect ratio, and its size in device px.
 * - v_patternUV / v_patternBoxSize: a tiling space in CSS px / 100, so a pattern keeps its size when the canvas grows.
 * - v_imageUV: where to sample an image uniform `u_image`, honouring `u_imageAspectRatio` and the fit.
 */
// language=GLSL
export const SHADER_VERTEX = `#version 300 es
precision mediump float;

layout(location = 0) in vec4 a_position;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_imageAspectRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

out vec2 v_uv;
out vec2 v_objectUV;
out vec2 v_objectBoxSize;
out vec2 v_responsiveUV;
out vec2 v_responsiveBoxGivenSize;
out vec2 v_patternUV;
out vec2 v_patternBoxSize;
out vec2 v_imageUV;

vec3 getBoxSize(float boxRatio, vec2 givenBoxSize) {
  vec2 box = vec2(0.);
  box.x = boxRatio * min(givenBoxSize.x / boxRatio, givenBoxSize.y);
  float noFitBoxWidth = box.x;
  if (u_fit == 1.) {
    box.x = boxRatio * min(u_resolution.x / boxRatio, u_resolution.y);
  } else if (u_fit == 2.) {
    box.x = boxRatio * max(u_resolution.x / boxRatio, u_resolution.y);
  }
  box.y = box.x / boxRatio;
  return vec3(box, noFitBoxWidth);
}

void main() {
  gl_Position = a_position;
  v_uv = a_position.xy * .5 + .5;

  vec2 uv = gl_Position.xy * .5;
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * 3.14159265358979323846 / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);

  vec2 sizedBox = vec2(
    (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
    (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );

  // Object box: square, fitted into the canvas.
  v_objectBoxSize = getBoxSize(1., sizedBox).xy;
  vec2 objectWorldScale = u_resolution.xy / v_objectBoxSize;
  v_objectUV = uv;
  v_objectUV *= objectWorldScale;
  v_objectUV += boxOrigin * (objectWorldScale - 1.);
  v_objectUV += graphicOffset;
  v_objectUV /= u_scale;
  v_objectUV = graphicRotation * v_objectUV;

  // Responsive box: the canvas's own aspect ratio.
  v_responsiveBoxGivenSize = sizedBox;
  float responsiveRatio = v_responsiveBoxGivenSize.x / v_responsiveBoxGivenSize.y;
  vec2 responsiveBoxSize = getBoxSize(responsiveRatio, v_responsiveBoxGivenSize).xy;
  vec2 responsiveBoxScale = u_resolution.xy / responsiveBoxSize;
  v_responsiveUV = uv;
  v_responsiveUV *= responsiveBoxScale;
  v_responsiveUV += boxOrigin * (responsiveBoxScale - 1.);
  v_responsiveUV += graphicOffset;
  v_responsiveUV /= u_scale;
  v_responsiveUV.x *= responsiveRatio;
  v_responsiveUV = graphicRotation * v_responsiveUV;
  v_responsiveUV.x /= responsiveRatio;

  // Pattern space: CSS px / 100, so a pattern keeps its scale as the canvas grows.
  float patternBoxRatio = sizedBox.x / sizedBox.y;
  vec3 boxSizeData = getBoxSize(patternBoxRatio, sizedBox);
  v_patternBoxSize = boxSizeData.xy;
  float patternBoxNoFitBoxWidth = boxSizeData.z;
  vec2 patternBoxScale = u_resolution.xy / v_patternBoxSize;
  v_patternUV = uv;
  v_patternUV += graphicOffset / patternBoxScale;
  v_patternUV += boxOrigin;
  v_patternUV -= boxOrigin / patternBoxScale;
  v_patternUV *= u_resolution.xy;
  v_patternUV /= u_pixelRatio;
  if (u_fit > 0.) {
    v_patternUV *= (patternBoxNoFitBoxWidth / v_patternBoxSize.x);
  }
  v_patternUV /= u_scale;
  v_patternUV = graphicRotation * v_patternUV;
  v_patternUV += boxOrigin / patternBoxScale;
  v_patternUV -= boxOrigin;
  v_patternUV *= .01;

  // Image space for a texture uniform called u_image.
  vec2 imageBoxSize;
  if (u_fit == 1.) {
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) {
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;
  v_imageUV = uv;
  v_imageUV *= imageBoxScale;
  v_imageUV += boxOrigin * (imageBoxScale - 1.);
  v_imageUV += graphicOffset;
  v_imageUV /= u_scale;
  v_imageUV.x *= u_imageAspectRatio;
  v_imageUV = graphicRotation * v_imageUV;
  v_imageUV.x /= u_imageAspectRatio;
  v_imageUV += .5;
  v_imageUV.y = 1. - v_imageUV.y;
}`;

/** How the graphic fits the canvas: none (pattern scale follows CSS px), contain, or cover. */
export type ShaderFit = "none" | "contain" | "cover";

export const SHADER_FIT: Record<ShaderFit, number> = { none: 0, contain: 1, cover: 2 };

/** Placement of the graphic inside the canvas, read by the shared vertex shader. */
export interface ShaderSizing {
  /** Default "contain". */
  fit?: ShaderFit;
  /** Zoom. Default 1. */
  scale?: number;
  /** Degrees. Default 0. */
  rotation?: number;
  /** Shift of the graphic's centre, in object-box units (about -1 to 1). */
  offsetX?: number;
  offsetY?: number;
  /** The point (0 to 1) the box is anchored to when it does not fill the canvas. Default 0.5. */
  originX?: number;
  originY?: number;
  /** A fixed virtual size in CSS px before fitting; 0 follows the canvas. */
  worldWidth?: number;
  worldHeight?: number;
}

/** The vertex shader's uniforms for a sizing; anything left out takes its default. */
export function sizingUniforms(s: ShaderSizing = {}): Record<string, number> {
  return {
    u_fit: SHADER_FIT[s.fit ?? "contain"],
    u_scale: s.scale ?? 1,
    u_rotation: s.rotation ?? 0,
    u_offsetX: s.offsetX ?? 0,
    u_offsetY: s.offsetY ?? 0,
    u_originX: s.originX ?? 0.5,
    u_originY: s.originY ?? 0.5,
    u_worldWidth: s.worldWidth ?? 0,
    u_worldHeight: s.worldHeight ?? 0,
  };
}

const TOKENS: Record<string, true> = { background: true, foreground: true, primary: true, secondary: true, muted: true, accent: true, card: true, popover: true, border: true, input: true, ring: true, destructive: true };

/**
 * A colour value as CSS: "--brand" → var(--brand); a theme token ("chart-1", "primary", "muted-foreground": a known
 * shadcn name or any bare name with a hyphen) → var(--token); anything else is already a CSS colour. Shared by the
 * shader (resolved to vec4) and the CSS fallbacks, so both read the same colour.
 */
export function cssColor(value: string): string {
  const v = value.trim();
  if (v.startsWith("--")) return `var(${v})`;
  if (/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(v) && (TOKENS[v] || v.includes("-"))) return `var(--${v})`;
  return v;
}

/**
 * `color` at `strength` (0 to 1) over the page background, through color-mix, so a token keeps following the theme:
 * pastel on a light page, deep on a dark one. 1 (or the background itself) returns the colour as it is.
 */
export function overBackground(color: string, strength: number): string {
  const css = cssColor(color);
  const k = Math.min(1, Math.max(0, strength));
  if (k >= 1 || css === "var(--background)") return css;
  return `color-mix(in oklab, ${css} ${Math.round(k * 1000) / 10}%, var(--background))`;
}

/* ── GLSL snippets, pasted into fragment sources ── */

// language=GLSL
export const GLSL_PI = `
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`;

// language=GLSL
export const GLSL_ROTATE = `
vec2 rotate(vec2 uv, float th) {
  return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv;
}
`;

// language=GLSL
export const GLSL_HASH11 = `
float hash11(float p) {
  p = fract(p * 0.3183099) + 0.1;
  p *= p + 19.19;
  return fract(p * p);
}
`;

// language=GLSL
export const GLSL_HASH21 = `
float hash21(vec2 p) {
  p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
  p += dot(p, p + 19.19);
  return fract(p.x * p.y);
}
`;

/** randomR / randomGB: cheap per-cell randomness read from the `u_noiseTexture` sampler (see noiseTexture()). */
// language=GLSL
export const GLSL_NOISE_TEXTURE = `
float randomR(vec2 p) {
  vec2 uv = floor(p) / 100. + .5;
  return texture(u_noiseTexture, fract(uv)).r;
}
vec2 randomGB(vec2 p) {
  vec2 uv = floor(p) / 100. + .5;
  return texture(u_noiseTexture, fract(uv)).gb;
}
`;

/** 2D simplex noise, -1..1. */
// language=GLSL
export const GLSL_SIMPLEX = `
vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
`;

/** Breaks up 8-bit banding in smooth gradients: add one LSB of screen-space dither to `color`. */
// language=GLSL
export const GLSL_DEBAND = `
  color += 1. / 256. * (fract(sin(dot(.014 * gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453123) - .5);
`;

/** Raw RGBA pixels, usable as a texture uniform. */
export interface ShaderPixels {
  data: Uint8Array | Uint8ClampedArray;
  width: number;
  height: number;
}

let noise: ShaderPixels | null = null;

/**
 * A 128 px seeded RGBA noise tile (each channel independent and uniform), made once and shared. Pass it as
 * `u_noiseTexture` for GLSL_NOISE_TEXTURE. Deterministic, so server and client agree and every frame matches.
 */
export function noiseTexture(): ShaderPixels {
  if (noise) return noise;
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  let a = 0x2f6b9e1d;
  for (let i = 0; i < data.length; i++) {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    // Alpha stays opaque: textures are uploaded premultiplied, so a random alpha would darken the channels.
    data[i] = (i & 3) === 3 ? 255 : ((t ^ (t >>> 14)) >>> 0) >>> 24;
  }
  noise = { data, width: size, height: size };
  return noise;
}
