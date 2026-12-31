/** @registry part-of="surface-transition" */
/**
 * The materials of Surface Transition, one fragment shader each, drawn over the live views. Both read the same front
 * (surface-front.ts): `d` is the distance to it in CSS px, above 0 where the old view still stands and below 0 where the new one
 * shows. The cut between the views lies at 0, so a material has to be solid there.
 */

import { TUBE } from "./surface-front";

export type SurfaceVariant = "dither" | "ember" | "signal";

/** Sparks drawn at once. */
export const SPARKS = 22;

const PRELUDE = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform vec4 u_box;
uniform float u_radius;
uniform float u_clock;
uniform vec4 u_front[2];
uniform vec2 u_kind[2];
uniform vec4 u_jagA[16];
uniform vec4 u_jagB[16];
uniform vec4 u_color;
out vec4 fragColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float sdBox(vec2 p, vec2 half_, float r) {
  vec2 q = abs(p) - half_ + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}
float jagAt(int f, int i) {
  vec4 v = f == 0 ? u_jagA[i / 4] : u_jagB[i / 4];
  return v[i % 4];
}
float jag(int f, float x, bool loop) {
  x *= loop ? 64.0 : 63.0;
  int i = int(floor(x));
  int a = loop ? i % 64 : clamp(i, 0, 63);
  int b = loop ? (i + 1) % 64 : min(a + 1, 63);
  return mix(jagAt(f, a), jagAt(f, b), fract(x));
}
// How far p (CSS px in the box, y down) is ahead of front f.
float ahead(int f, vec2 p) {
  vec4 at = u_front[f];
  float kind = u_kind[f].x;
  vec2 size = u_box.zw;
  if (kind < 0.5) {
    vec2 v = p - at.xy;
    return length(v) - at.z - jag(f, fract(atan(v.y, v.x) / 6.28318530718 + 1.0), true);
  }
  bool across = kind < 2.5;
  float s = kind < 1.5 ? p.y : kind < 2.5 ? size.y - p.y : kind < 3.5 ? p.x : size.x - p.x;
  return s - at.z - jag(f, clamp(across ? p.x / size.x : p.y / size.y, 0.0, 1.0), false);
}
`;

// Adapted from 002love/dentry-lab (MIT, Copyright (c) 2026 dotwave contributors)
// packages/lab/src/effects/dither/shader.ts, effects/ember/shader.ts and effects/signal/shader.ts at c0df90a. Modified by
// some-uiux: the material lies between two live views instead of being a cover that closes, swaps and opens.

/** An electronic paper refresh: the old view fills with ink, the ink turns to paper, the paper thins out over the new view. */
const DITHER = `${PRELUDE}
uniform vec4 u_ground;
uniform float u_cell;
uniform float u_band;

const float BAYER[64] = float[64](
   0.0, 32.0,  8.0, 40.0,  2.0, 34.0, 10.0, 42.0,
  48.0, 16.0, 56.0, 24.0, 50.0, 18.0, 58.0, 26.0,
  12.0, 44.0,  4.0, 36.0, 14.0, 46.0,  6.0, 38.0,
  60.0, 28.0, 52.0, 20.0, 62.0, 30.0, 54.0, 22.0,
   3.0, 35.0, 11.0, 43.0,  1.0, 33.0,  9.0, 41.0,
  51.0, 19.0, 59.0, 27.0, 49.0, 17.0, 57.0, 25.0,
  15.0, 47.0,  7.0, 39.0, 13.0, 45.0,  5.0, 37.0,
  63.0, 31.0, 55.0, 23.0, 61.0, 29.0, 53.0, 21.0
);

float steps(float c) { return floor(clamp(c, 0.0, 1.0) * 16.0 + 0.5) / 16.0; }

void main() {
  // Square cells of whole device pixels, counted from the corner of the box like the page's own pixels.
  vec2 dev = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) - floor(u_box.xy * u_pixelRatio + 0.5);
  vec2 cell = floor(dev / u_cell);
  vec2 p = (cell + 0.5) * u_cell / u_pixelRatio;
  ivec2 m = ivec2(mod(cell, 8.0));
  float t = (BAYER[m.y * 8 + m.x] + 0.5) / 64.0;
  float inside = 1.0 - smoothstep(-0.5, 0.5, sdBox(dev / u_pixelRatio - u_box.zw * 0.5, u_box.zw * 0.5, u_radius));

  vec4 color = vec4(0.0);
  for (int f = 0; f < 2; f++) {
    if (u_front[f].w < 0.5) continue;
    float v = ahead(f, p) / u_band;
    // Where the later front has passed, nothing of the earlier one is left.
    if (f == 1 && v < 0.0) color = vec4(0.0);
    vec3 ink = u_color.rgb;
    vec3 paper = u_ground.rgb;
    if (v > 1.0) continue;
    if (v > 0.52) {
      if (t < steps((1.0 - v) / 0.46)) color = vec4(ink, 1.0);
    } else if (v > 0.1) {
      color = vec4(t < steps((0.5 - v) / 0.38) ? paper : ink, 1.0);
    } else if (v > -0.04) {
      color = vec4(paper, 1.0);
    } else {
      float left = steps(1.0 + (v + 0.04) / 0.62);
      float ghost = hash21(cell * 0.73 + u_kind[f].y);
      if (t < left) color = vec4(paper, 1.0);
      // A thin line of late ink where the paper lets go, then a few cells that click off one by one.
      else if (t < left + 0.07 && left > 0.0) color = vec4(mix(paper, ink, 0.75), 1.0);
      else if (ghost < 0.014 && -v < 0.7 + ghost * 64.0) color = vec4(mix(paper, ink, ghost < 0.006 ? 0.9 : 0.45), 1.0);
    }
  }
  fragColor = color * inside;
}`;

/** Paper on fire: it browns, chars and falls away behind a thin bright line that throws sparks. */
const EMBER = `${PRELUDE}
uniform vec4 u_spark[${SPARKS}];
uniform float u_size;

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  const mat2 turn = mat2(0.8, -0.6, 0.6, 0.8);
  float v = 0.55 * noise(p);
  p = turn * p * 2.04 + vec2(5.7, 9.2);
  v += 0.3 * noise(p);
  p = turn * p * 2.11 + vec2(13.1, 4.3);
  return v + 0.15 * noise(p);
}
vec3 heat(float h) {
  vec3 c = u_color.rgb;
  vec3 deep = c * c * vec3(0.55, 0.3, 0.3);
  vec3 col = mix(vec3(0.0), deep, smoothstep(0.0, 0.3, h));
  col = mix(col, c, smoothstep(0.25, 0.62, h));
  return mix(col, mix(c, vec3(1.0, 0.95, 0.82), 0.86), smoothstep(0.6, 1.0, h));
}

void main() {
  vec2 canvas = u_resolution / u_pixelRatio;
  vec2 q = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_pixelRatio;
  vec2 p = q - u_box.xy;
  float card = sdBox(p - u_box.zw * 0.5, u_box.zw * 0.5, u_radius);
  float inside = 1.0 - smoothstep(-0.6, 0.6, card);

  // Premultiplied: no channel may be above the alpha, or browsers differ in what they show.
  vec4 sum = vec4(0.0);
  if (inside > 0.0) {
    for (int f = 0; f < 2; f++) {
      if (u_front[f].w < 0.5) continue;
      float d = ahead(f, p);
      float seed = u_kind[f].y * 7.31;
      if (f == 1) sum *= smoothstep(-2.0, 2.0, d);
      if (d > 130.0 * u_size || d < -90.0 * u_size) continue;
      float broad = fbm(p / (46.0 * u_size) + seed);
      float fine = fbm(p / (11.0 * u_size) + seed * 1.7);

      // Ahead of the fire the paper browns in blotches, then blackens.
      float s = d - (broad - 0.5) * 80.0 * u_size;
      float brown = smoothstep(96.0 * u_size, 6.0 * u_size, s);
      // The black only ever reaches further out than the cut, never less far.
      float black = smoothstep(30.0 * u_size, 12.0 * u_size, d - max(broad - 0.4, 0.0) * 78.0 * u_size + (fine - 0.5) * 18.0 * u_size);
      float cover = max(brown * brown * 0.6, black * 0.985);
      cover = max(cover, smoothstep(5.0, 3.0, d));
      vec3 coal = vec3(0.052, 0.042, 0.04) + vec3(0.05, 0.045, 0.042) * fine;
      vec3 col = mix(vec3(0.44, 0.22, 0.07), coal, black);

      // Where the char lets go: a ragged lip a little behind the cut, with bits that hang on for a moment.
      float lip = d + 5.0 + (22.0 * smoothstep(0.25, 0.75, broad) + 15.0 * fine) * u_size;
      cover *= smoothstep(-0.6, 0.6, lip);

      float flicker = 0.55 + 0.75 * fbm(p / (20.0 * u_size) + vec2(seed, -u_clock * 1.6));
      float line = exp(-pow(lip / 1.9, 2.0)) * flicker;
      float glowIn = exp(-max(lip, 0.0) / (8.0 * u_size)) * step(0.0, lip);
      float crack = pow(1.0 - abs(2.0 * fbm(p / (15.0 * u_size) + seed * 2.3) - 1.0), 14.0) * exp(-max(lip, 0.0) / (22.0 * u_size)) * step(0.0, lip);
      float h = clamp(line * 1.05 + glowIn * 0.42 * flicker + crack * 0.6 * flicker, 0.0, 1.0);
      col = mix(col, heat(h), smoothstep(0.03, 0.32, h));
      cover = max(cover, line);
      vec4 here = vec4(col * cover, cover);
      sum = here + sum * (1.0 - here.a);

      // Its light on the new view, close behind the lip.
      float light = exp(min(lip, 0.0) / (13.0 * u_size)) * step(lip, 0.0) * 0.4 * flicker * (1.0 - cover);
      sum += vec4(u_color.rgb * light, light);
    }
    sum *= inside;
  }

  float side = smoothstep(0.0, 8.0, min(q.x, canvas.x - q.x)) * smoothstep(0.0, 14.0, q.y);
  for (int i = 0; i < ${SPARKS}; i++) {
    vec4 k = u_spark[i];
    if (k.w <= 0.0) continue;
    vec2 v = (q - k.xy) * vec2(1.0, 0.62);
    float r2 = dot(v, v);
    if (r2 > 220.0) continue;
    float core = exp(-r2 / (k.z * k.z * 0.5));
    float halo = exp(-r2 / (k.z * k.z * 7.0)) * 0.2;
    float a = (core + halo) * min(1.0, k.w * 1.6) * side;
    // Solid enough to read on a white card, bright enough to glow on a dark one.
    vec3 hot = mix(u_color.rgb * vec3(1.0, 0.72, 0.6), mix(u_color.rgb, vec3(1.0, 0.95, 0.82), 0.6), smoothstep(0.55, 1.0, core * k.w));
    sum = vec4(hot * a, a) + sum * (1.0 - a);
  }
  sum.a = clamp(sum.a, 0.0, 1.0);
  fragColor = vec4(min(sum.rgb, vec3(sum.a)), sum.a);
}`;

/**
 * A picture tube that loses its signal: scan lines, a picture that falls into a bright line, the dot that is left, and the next
 * one opening out of it. front.x is the progress and front.z half the height of the picture that shows.
 */
const SIGNAL = `${PRELUDE}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_pixelRatio - u_box.xy;
  vec2 mid = u_box.zw * 0.5;
  vec2 v = p - mid;
  float inside = 1.0 - smoothstep(-0.6, 0.6, sdBox(v, mid, u_radius));
  vec3 white = mix(u_color.rgb, vec3(1.0), 0.75);
  vec4 sum = vec4(0.0);
  for (int f = 0; f < 2; f++) {
    if (u_front[f].w < 0.5) continue;
    float t = u_front[f].x, tall = u_front[f].z, seed = u_kind[f].y;
    if (f == 1 && t > ${TUBE.shut.toFixed(3)}) sum = vec4(0.0);
    float y = abs(v.y);
    float rough = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(0.66, 0.98, t));

    // What is left of the picture: rows of lines, a slow bar, and now and then a torn row.
    float row = floor(gl_FragCoord.y / max(2.0, floor(1.5 * u_pixelRatio + 0.5)));
    float line = 0.2 * mod(row, 2.0) * rough;
    float bar = 0.16 * exp(-pow((fract(p.y / u_box.w - u_clock * 1.3 + seed * 0.37) - 0.5) / 0.13, 2.0)) * rough;
    vec4 here = vec4(vec3(0.0), min(0.5, line + bar));
    float frame = floor(u_clock * 26.0);
    float torn = hash21(vec2(floor(p.y / 2.0) * 0.73 + seed, frame * 1.37));
    if (torn > 1.0 - 0.035 * rough) {
      float len = mix(24.0, 170.0, hash21(vec2(floor(p.y / 2.0), frame)));
      float sx = (p.x - hash21(vec2(frame, floor(p.y / 2.0) * 1.7)) * u_box.z) / len;
      float a = smoothstep(0.0, 0.1, sx) * (1.0 - smoothstep(0.5, 1.0, sx)) * 0.55 * (0.5 + 0.5 * hash21(vec2(floor(p.x / 3.0), frame)));
      here = vec4(white * a, a) + here * (1.0 - a);
    }
    // The picture gets brighter as it is pressed together.
    float press = (1.0 - clamp(tall / mid.y, 0.0, 1.0)) * smoothstep(0.0, 0.1, t);
    float wash = press * press * 0.5;
    here = vec4(u_color.rgb * wash, wash) + here * (1.0 - wash);

    // The empty tube round it, a little lighter in the middle.
    vec3 glass = vec3(0.028, 0.031, 0.038) + 0.022 * exp(-dot(v / mid, v / mid) * 1.6) + 0.012 * (vnoise(p * 0.8 + frame) - 0.5);
    float empty = smoothstep(tall - 0.7, tall + 0.7, y);
    here = mix(here, vec4(glass, 1.0), empty);

    // The beam: as wide as the picture, then a dot, then wide again.
    float beam = smoothstep(0.2, 0.38, t) * (1.0 - smoothstep(${TUBE.open.toFixed(3)}, 0.68, t));
    if (beam > 0.0) {
      float narrow = smoothstep(0.37, 0.47, t) * (1.0 - smoothstep(0.52, 0.575, t));
      float wide = mix(mid.x * 1.02, 3.5, pow(narrow, 0.55));
      float x = max(abs(v.x) - wide * 0.86, 0.0) / (wide * 0.14 + 1.0);
      float along = exp(-x * x * 2.5);
      float live = 0.78 + 0.22 * vnoise(vec2(p.x / 26.0, u_clock * 30.0));
      float yy = max(y - tall, 0.0);
      float core = exp(-pow(yy / mix(1.3, 2.6, narrow), 2.0)) * along;
      float halo = exp(-yy / 9.0) * along * 0.5 + exp(-length(vec2(max(abs(v.x) - wide, 0.0), yy)) / 34.0) * 0.26;
      // It fills the picture only once that is a line; before, it lights its edges.
      float fill = mix(smoothstep(20.0, 4.0, tall), 1.0, smoothstep(tall - 2.0, tall, y));
      float a = clamp((core + halo) * beam * live * fill, 0.0, 1.0);
      here = vec4(mix(u_color.rgb, white, core) * a, a) + here * (1.0 - a);
    }
    sum = here + sum * (1.0 - here.a);
  }
  sum *= inside;
  fragColor = vec4(min(sum.rgb, vec3(sum.a)), sum.a);
}`;

export const MATERIALS: Record<SurfaceVariant, string> = { dither: DITHER, ember: EMBER, signal: SIGNAL };
