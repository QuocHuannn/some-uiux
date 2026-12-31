/** @registry part-of="page-portal" */
/**
 * What lies between two pages. A world is one GLSL function,
 *
 *   vec3 world(vec2 q, float time, float travel, float warp)
 *
 * where `q` is the point on screen, centred on the opening, y down, 1 being about the short side of the window; `time` is in seconds;
 * `travel` grows as you move forward, slowly at rest and fast in flight; `warp` goes from 0 to 1 at full speed. hash(vec2),
 * noise(vec2), fbm(vec2) and turn(angle) are there to use.
 */

export type PortalWorldName = "night" | "clouds" | "deep" | "hall";
export interface PortalWorldSource {
  /** GLSL with a function `vec3 world(vec2 q, float time, float travel, float warp)`. */
  glsl: string;
  /** A CSS background for browsers without WebGL2, and before the first frame. */
  fallback: string;
}
export type PortalWorld = PortalWorldName | PortalWorldSource;

// Adapted from koettehq/portico (MIT, Copyright (c) 2026 Koette) src/worlds.ts and src/renderer.ts at 90538ba.
// Modified by some-uiux.

const HEAD = `#version 300 es
precision highp float;
uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform vec2 u_center;
uniform float u_unit;
uniform float u_clock;
uniform float u_travel;
uniform float u_warp;
uniform vec4 u_box;
uniform vec4 u_corner;
uniform float u_rim;
out vec4 fragColor;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; } return v; }
mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
`;

const FOOT = `
float bend(vec2 c, float r) { return c.x > 0.0 && c.y > 0.0 ? length(c) - r : -1e4; }
void main() {
  vec2 p = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_pixelRatio;
  vec3 color = world((p - u_center) / u_unit, u_clock, u_travel, u_warp);
  if (u_rim > 0.0) {
    // On the way out, the edge of the opening catches the light of the page behind it.
    vec2 a = p - u_box.xy, e = u_box.zw - a;
    float d = max(max(-a.x, -e.x), max(-a.y, -e.y));
    d = max(d, max(bend(u_corner.x - a, u_corner.x), bend(u_corner.y - vec2(e.x, a.y), u_corner.y)));
    d = max(d, max(bend(u_corner.z - e, u_corner.z), bend(u_corner.w - vec2(a.x, e.y), u_corner.w)));
    color += (vec3(0.4) + color) * exp(-max(d, 0.0) / (4.0 + 0.045 * u_unit)) * 0.75 * u_rim;
  }
  fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;

/** Gas folds slowly; stars come forward and stretch into lines. */
const night = `
vec3 world(vec2 q, float time, float travel, float warp) {
  vec2 r = turn(time * 0.02) * q;
  vec2 g = r * (1.0 - 0.7 * warp);
  vec2 fold = vec2(fbm(g * 2.4 + time * 0.05), fbm(g * 2.4 + 9.0 - time * 0.04));
  float gas = fbm(g * 3.0 + fold * 2.6 - time * 0.03);
  float veil = fbm(g * 5.5 - fold * 2.0 + time * 0.05 + 4.0);
  vec3 color = mix(vec3(0.02, 0.035, 0.15), vec3(0.09, 0.17, 0.55), smoothstep(0.28, 0.62, gas));
  color += vec3(0.62, 0.22, 0.78) * smoothstep(0.46, 0.74, gas) * (0.35 + 0.65 * veil) * (1.0 - 0.6 * warp);
  color += vec3(0.1, 0.55, 0.8) * smoothstep(0.46, 0.75, veil) * smoothstep(0.3, 0.55, fold.y) * 0.5;
  for (int i = 0; i < 7; i++) {
    float layer = float(i), age = fract(layer / 7.0 + travel), lap = floor(layer / 7.0 + travel);
    float scale = 34.0 * pow(0.07, age);
    vec2 shift = vec2(layer * 17.3 + lap * 5.1);
    vec2 s = r * scale + shift, cell = floor(s);
    float seed = hash(cell + layer * 3.7);
    if (seed < 0.45) continue;
    vec2 at = 0.5 + (vec2(hash(cell + 1.3), hash(cell + 7.9)) - 0.5) * 0.6;
    vec2 off = fract(s) - at, away = normalize(cell + at - shift + 0.001);
    float far = length(vec2(dot(off, away) / (1.0 + warp * 14.0), dot(off, vec2(away.y, -away.x)))) / scale;
    float size = (0.0011 + 0.0034 * age) * (0.35 + 1.1 * hash(cell + 4.4));
    float seen = smoothstep(0.0, 0.2, age) * (1.0 - smoothstep(0.85, 1.0, age));
    float shine = smoothstep(size, size * 0.35, far) + 0.28 * exp(-far / (size * 1.8));
    color += mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.86, 0.7), step(0.86, seed)) * shine * seen * (0.75 + 0.25 * sin(time * (1.5 + 3.0 * seed) + seed * 40.0));
  }
  return color;
}`;

/** Banks of cloud at sunrise part and pass on both sides. */
const clouds = `
vec3 world(vec2 q, float time, float travel, float warp) {
  vec3 color = mix(vec3(0.99, 0.74, 0.58), vec3(0.2, 0.47, 0.8), smoothstep(0.5, -0.42, q.y));
  color += vec3(0.5, 0.32, 0.14) * exp(-dot(q, q) * 9.0) * (0.5 + 0.7 * warp);
  for (int i = 0; i < 7; i++) {
    float layer = float(i), age = fract(layer / 7.0 + travel * 0.8), lap = floor(layer / 7.0 + travel * 0.8);
    float scale = 7.0 * pow(0.12, age);
    vec2 s = q * scale * vec2(1.0, 1.35) + vec2(layer * 9.1 + lap * 3.7 + time * 0.03, layer * 4.3 + lap * 7.9);
    float body = fbm(s) + 0.13 * smoothstep(0.05, 0.75, length(q)) - 0.05;
    float cover = smoothstep(0.52, 0.66, body) * smoothstep(0.0, 0.25, age) * (1.0 - smoothstep(0.7, 1.0, age));
    float lit = smoothstep(-0.12, 0.2, body - fbm(s + vec2(-0.12, -0.3)));
    vec3 tint = mix(vec3(0.55, 0.45, 0.66), mix(vec3(1.0, 0.78, 0.66), vec3(1.0, 0.97, 0.92), smoothstep(0.3, -0.4, q.y)), lit);
    color = mix(color, tint, cover * 0.9);
  }
  return color;
}`;

/** Deep water: shafts of light above, bubbles rushing past. */
const deep = `
vec3 world(vec2 q, float time, float travel, float warp) {
  vec3 color = mix(vec3(0.0, 0.05, 0.12), vec3(0.03, 0.42, 0.5), smoothstep(0.65, -0.6, q.y));
  vec2 s = q * (3.2 - 1.5 * warp);
  float web = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    s += vec2(sin(s.y * 1.7 + time * 0.7 + k), cos(s.x * 1.5 - time * 0.6 + k * 2.0)) * 0.55;
    web += pow(1.0 - abs(sin(s.x + k) * cos(s.y - k)), 9.0);
  }
  color += vec3(0.25, 0.85, 0.8) * web * 0.16 * smoothstep(0.75, -0.7, q.y);
  float beam = fbm(vec2((q.x + q.y * 0.35) * 5.0, time * 0.12));
  color += vec3(0.5, 0.95, 0.88) * smoothstep(0.42, 0.75, beam) * smoothstep(0.5, -0.7, q.y) * 0.42;
  for (int i = 0; i < 6; i++) {
    float layer = float(i), age = fract(layer / 6.0 + travel), lap = floor(layer / 6.0 + travel);
    float scale = 16.0 * pow(0.09, age);
    vec2 at = q * scale + vec2(layer * 13.7 + lap * 3.3, layer * 5.9 + time * 0.3);
    vec2 cell = floor(at);
    float seed = hash(cell + layer);
    if (seed < 0.72) continue;
    vec2 off = fract(at) - 0.5 - (vec2(hash(cell + 2.0), hash(cell + 5.0)) - 0.5) * 0.4;
    float size = 0.05 + 0.13 * hash(cell + 9.0), ring = length(off) / size;
    float seen = smoothstep(0.0, 0.25, age) * (1.0 - smoothstep(0.8, 1.0, age));
    color += vec3(0.6, 1.0, 0.95) * seen * (smoothstep(1.0, 0.8, ring) * (0.08 + 0.75 * smoothstep(0.55, 1.0, ring)) + smoothstep(0.3, 0.0, length(off / size + 0.38)) * 0.9);
  }
  return color;
}`;

/** A row of doorways without end, each opening on the next. */
const hall = `
vec3 world(vec2 q, float time, float travel, float warp) {
  vec2 a = abs(q) * vec2(1.0, 0.78);
  float side = step(a.y, a.x), reach = max(a.x, a.y) + 0.0001;
  float depth = -log(reach) * 1.25 + travel * 7.0;
  float room = floor(depth), into = fract(depth);
  float tone = hash(vec2(room, 3.0));
  vec3 wall = mix(vec3(0.93, 0.72, 0.52), vec3(0.72, 0.36, 0.3), tone);
  wall = mix(wall, vec3(0.32, 0.4, 0.6), step(0.86, hash(vec2(room, 8.0))));
  float shade = mix(mix(0.62, 1.0, step(0.0, q.x)), mix(0.45, 1.12, step(q.y, 0.0)), 1.0 - side);
  float grain = 0.93 + 0.14 * noise(vec2(depth * 7.0, (side > 0.5 ? a.y : a.x) / reach * 9.0) + room * 5.0);
  vec3 color = wall * shade * grain;
  color *= 0.55 + 0.45 * smoothstep(0.0, 0.5, into);
  color = mix(color, vec3(1.0, 0.94, 0.84), smoothstep(0.86, 0.9, into) * 0.85);
  color *= 1.0 - smoothstep(0.9, 0.93, into) * 0.25;
  return mix(color, vec3(1.0, 0.95, 0.86), clamp(exp(-reach * 13.0) * 1.7 + warp * 0.18, 0.0, 1.0));
}`;

const WORLDS: Record<PortalWorldName, PortalWorldSource> = {
  night: { glsl: night, fallback: "radial-gradient(circle at 60% 35%, #5b3b9c, #1b2a7a 45%, #070b2a)" },
  clouds: { glsl: clouds, fallback: "linear-gradient(#3f7ec4, #a9b7d6 45%, #fbc39c)" },
  deep: { glsl: deep, fallback: "linear-gradient(#1a8791, #0b4a5a 45%, #021520)" },
  hall: { glsl: hall, fallback: "radial-gradient(circle, #fff3df, #e2a67c 30%, #93503f)" },
};

export const worldOf = (w: PortalWorld): PortalWorldSource => (typeof w === "string" ? WORLDS[w] : w);
export const worldFragment = (w: PortalWorld) => `${HEAD}${worldOf(w).glsl}${FOOT}`;
/** How far you drift in a second at rest, and how much faster in full flight. */
export const DRIFT = 0.04;
export const RUSH = 0.86;
