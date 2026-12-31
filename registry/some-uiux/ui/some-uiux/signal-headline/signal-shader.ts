/** @registry part-of="signal-headline" */

export const WAVES = 3;

// Adapted from spimi1/spimi-ui (MIT, Copyright (c) 2026 Spimi) registry/signal-type/signal-type.tsx at e058f7b.

/**
 * An ordered-dither picture of the headline that sharpens until it is the headline. Each pixel has a `lock` from 0 (only
 * a few coarse blocks) to 1 (the real letter). The lock sets the cell size, always a power of two so cells split cleanly
 * into smaller ones, and how much of the drifting noise is mixed in. The pointer lowers the lock around it. All of it is
 * ink on nothing: the page shows through.
 */
export const SIGNAL_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform sampler2D u_text;
uniform float u_clock;
uniform float u_progress;
uniform float u_levels;
uniform float u_size;
uniform vec2 u_span;
uniform float u_side;
uniform vec4 u_pointer;
uniform vec4 u_waves[${WAVES}];
uniform vec4 u_ink;
uniform vec4 u_accent;

out vec4 fragColor;

float hash(vec2 p) {
  uvec2 q = uvec2(ivec2(p) + 4096) * uvec2(1664525u, 22695477u);
  uint h = (q.x ^ (q.y >> 3u)) * 1103515245u;
  return float((h ^ (h >> 16u)) >> 8u) / 16777216.0;
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
int pair(ivec2 p) { return (((p.x ^ p.y) & 1) << 1) | (p.y & 1); }
float bayer(vec2 cell) {
  ivec2 p = ivec2(cell) & 7;
  return (float(16 * pair(p) + 4 * pair(p >> 1) + pair(p >> 2)) + 0.5) / 64.0;
}

// How far the signal is knocked out here: under the pointer, and in the ring a press sends out.
float knocked(vec2 q) {
  vec2 d = (q - u_pointer.xy) / u_pointer.w;
  float k = u_pointer.z * exp(-dot(d, d) * 1.3);
  for (int i = 0; i < ${WAVES}; i++) {
    vec4 w = u_waves[i];
    if (w.w <= 0.0) continue;
    float x = (length(q - w.xy) - w.z) / (u_pointer.w * 0.4);
    k = max(k, w.w * exp(-x * x));
  }
  return clamp(k, 0.0, 1.0);
}

// Letters lock from the reading side on, each block a little earlier or later than its neighbours.
float lockAt(vec2 q) {
  float along = (q.x - u_span.x) / max(1.0, u_span.y - u_span.x);
  along = clamp(mix(along, 1.0 - along, u_side), 0.0, 1.0);
  float jitter = noise(q / (u_size * 0.22)) * 0.22;
  float lock = smoothstep(0.0, 0.42, u_progress * 1.64 - along - jitter);
  return lock * (1.0 - knocked(q));
}

void main() {
  // CSS px, y down; cells are whole canvas px so their edges stay sharp.
  vec2 px = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y);
  float unit = max(1.0, floor(u_pixelRatio + 0.5));
  vec2 g = floor(px / unit);

  float big = exp2(u_levels);
  vec2 block = floor(g / big);
  float rough = pow(1.0 - lockAt((block + 0.5) * big * unit / u_pixelRatio), 1.15) * u_levels;
  float level = clamp(floor(rough + bayer(block)), 0.0, u_levels);
  float size = exp2(level);
  vec2 cell = floor(g / size);
  vec2 mid = (cell + 0.5) * size * unit;
  vec2 q = mid / u_pixelRatio;

  float lock = lockAt(q);
  vec4 letter = textureLod(u_text, mid / u_resolution, level + log2(unit));
  float ink = letter.a;
  // Near a letter there is a carrier signal: slow noise, brighter close to the text and gone once it locks.
  float around = textureLod(u_text, mid / u_resolution, log2(u_size * u_pixelRatio * 0.4)).a;
  float carrier = smoothstep(0.32, 0.8, noise(q * 0.022 + vec2(u_clock * 0.5, 0.0)) * 0.6 + noise(q * 0.05 - vec2(0.0, u_clock * 0.7)) * 0.4);
  carrier += 0.3 * (hash(cell + floor(u_clock * 11.0) * 17.0) - 0.5);
  float appear = smoothstep(0.0, 0.08, u_progress);
  float haze = carrier * smoothstep(0.07, 0.32, around) * 0.75 * appear * u_ink.a;
  float signal = mix(haze, ink * 1.05, smoothstep(0.05, 0.75, lock));
  signal = max(signal, ink * 0.55 * appear * (1.0 - smoothstep(0.05, 0.75, lock)));
  float dots = step(bayer(cell), signal);

  float solid = smoothstep(0.86, 0.99, lockAt(px / u_pixelRatio));
  vec4 sharp = texture(u_text, px / u_resolution);
  float a = mix(dots, sharp.a, solid);
  // The painted letters carry their own colours, times their opacity; the haze between them is in the text colour.
  vec3 own = mix(letter.a > 0.02 ? letter.rgb / letter.a : u_ink.rgb, sharp.rgb / max(sharp.a, 0.004), solid * step(0.004, sharp.a));
  // The front that is locking right now carries the accent.
  float front = smoothstep(0.25, 0.6, lock) * (1.0 - smoothstep(0.8, 0.97, lock));
  vec3 color = mix(own, u_accent.rgb, step(bayer(cell + 3.0), front * u_accent.a * 0.9));
  fragColor = vec4(color * a, a);
}`;
