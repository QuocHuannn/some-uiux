/** @registry part-of="depth-photo" */

/**
 * The drawing side of Depth Photo: a fragment shader that slides each part of a photo by how near it is, and the clean-up
 * a depth map gets before it is used. No React here.
 */

/** The largest slide at strength 1, as a share of the photo's height. */
export const MAX_SHIFT = 0.1;

// Adapted from made-in-common/img-auto-parallax (MIT, Copyright (c) 2025-PRESENT Anthony Fu) packages/img-auto-parallax/src/shaders/parallax.wgsl and sharpen-depth.wgsl at 8546ae7.

/**
 * How much of the photo shows, so that its shifted edges stay outside the box: the same number scales the plain <img>
 * and the shader, which is why nothing jumps when one replaces the other.
 */
export function overscan(strength: number, pivot: number): number {
  return Math.max(0.6, 1 - 3 * strength * MAX_SHIFT * Math.max(pivot, 1 - pivot));
}

/** The part of a photo a cover-fitted box shows, in photo coordinates (0 to 1): [x, y, width, height]. */
export function coverRect(photo: number, box: number, focal: readonly [number, number]): [number, number, number, number] {
  const w = Math.min(1, box / photo);
  const h = Math.min(1, photo / box);
  return [(1 - w) * focal[0], (1 - h) * focal[1], w, h];
}

/** How far a pixel looks for an edge, and how far the near side grows over it, in depth pixels. */
const REACH = 4;
const GROW = 4;
/** A jump in depth above this (of 255) is an edge between two things; below it, it is a slope. */
const EDGE = 38;

/**
 * Depth maps come with soft edges that lie a few pixels off the edges in the photo. Moved like that, a ramp stretches
 * like rubber, and the outline of an object stays behind as a thin line. So wherever two clearly different depths meet,
 * each pixel goes to one of the two, the near side then grows a little, so an object takes its whole outline along, and
 * the step is smoothed by a pixel. Slopes, like a table top, are left as they are, and calm areas are not even looked at.
 * `own` is the same without the growing: the object alone, for cutting it out.
 */
export function sharpenDepth(depth: Uint8Array, w: number, h: number): { near: Uint8Array; own: Uint8Array } {
  const T = 8;
  const cols = Math.ceil(w / T);
  const rows = Math.ceil(h / T);
  const lows = new Uint8Array(cols * rows).fill(255);
  const highs = new Uint8Array(cols * rows);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = depth[y * w + x] as number;
      const t = (y >> 3) * cols + (x >> 3);
      if (v < (lows[t] as number)) lows[t] = v;
      if (v > (highs[t] as number)) highs[t] = v;
    }
  }
  // Tiles that hold an edge, or have one next to them.
  const busy: number[] = [];
  for (let t = 0; t < cols * rows; t++) {
    let lo = 255;
    let hi = 0;
    for (let y = Math.max(0, ((t / cols) | 0) - 1); y <= Math.min(rows - 1, ((t / cols) | 0) + 1); y++) {
      for (let x = Math.max(0, (t % cols) - 1); x <= Math.min(cols - 1, (t % cols) + 1); x++) {
        lo = Math.min(lo, lows[y * cols + x] as number);
        hi = Math.max(hi, highs[y * cols + x] as number);
      }
    }
    if (hi - lo >= EDGE) busy.push(t);
  }
  const pass = (from: Uint8Array, at: (x: number, y: number, i: number) => number) => {
    const out = new Uint8Array(from);
    for (const t of busy) {
      const x0 = (t % cols) * T;
      const y0 = ((t / cols) | 0) * T;
      for (let y = y0; y < Math.min(h, y0 + T); y++) for (let x = x0; x < Math.min(w, x0 + T); x++) out[y * w + x] = at(x, y, y * w + x);
    }
    return out;
  };
  const px = (from: Uint8Array, x: number, y: number) => from[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))] as number;

  const tight = new Uint8Array(depth);
  const snapped = pass(depth, (x, y, i) => {
    const n = depth[i] as number;
    let lo = n;
    let hi = n;
    for (let k = -REACH; k <= REACH; k++) {
      const a = px(depth, x + k, y);
      const b = px(depth, x, y + k);
      lo = Math.min(lo, a, b);
      hi = Math.max(hi, a, b);
    }
    if (hi - lo < EDGE) return n;
    tight[i] = n >= lo + (hi - lo) * 0.4 ? hi : lo;
    return n >= lo + (hi - lo) * 0.3 ? hi : lo;
  });
  const grown = pass(snapped, (x, y, i) => {
    const n = snapped[i] as number;
    let hi = n;
    for (let dy = -GROW; dy <= GROW; dy++) for (let dx = -GROW; dx <= GROW; dx++) if (dx * dx + dy * dy <= GROW * GROW + 1) hi = Math.max(hi, px(snapped, x + dx, y + dy));
    return hi - n < EDGE ? n : hi;
  });
  const smooth = (from: Uint8Array) =>
    pass(from, (x, y) => {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += px(from, x + dx, y + dy);
      return Math.round(sum / 9);
    });
  return { near: smooth(grown), own: smooth(tight) };
}

/**
 * A surface point `s` with nearness `n` shows up at `u = s + o * (n - pivot)`. For each pixel the shader walks layers from
 * near to far and stops at the first one the photo reaches, so near things cover far ones. A hit on the
 * steep side of something near means the pixel was hidden in the photo: it is filled from the background beside it, never stretched.
 * The depth texture holds the nearness with grown edges in red, and without in green.
 * `u_layer` 0 draws the whole photo; 1 draws only what is nearer than `u_cut`, for content that sits between.
 */
export const DEPTH_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;

uniform vec2 u_resolution;
uniform sampler2D u_photo;
uniform sampler2D u_depth;
uniform vec2 u_depthSize;
uniform float u_ratio;
uniform vec2 u_focal;
uniform vec2 u_offset;
uniform float u_shift;
uniform float u_pivot;
uniform float u_zoom;
uniform float u_layer;
uniform float u_cut;
uniform float u_view;

in vec2 v_uv;
out vec4 fragColor;

const int STEPS = 48;
const float JUMP = 0.1;

// Past an edge the photo is mirrored, so a strong shift never shows a smeared border.
vec2 fold(vec2 p) { p = abs(p); return 1.0 - abs(1.0 - p); }
float near(vec2 p) { return textureLod(u_depth, fold(p), 0.0).r; }

void main() {
  float box = u_resolution.x / u_resolution.y;
  vec2 size = vec2(min(1.0, box / u_ratio), min(1.0, u_ratio / box));
  vec2 mid = (1.0 - size) * u_focal + size * 0.5;
  vec2 u = mid + (vec2(v_uv.x, 1.0 - v_uv.y) - 0.5) * size * u_zoom;
  vec2 gx = dFdx(u), gy = dFdy(u);
  vec2 o = -u_offset * u_shift * vec2(1.0 / u_ratio, 1.0);

  vec2 s = u;
  float n = near(u);
  float hole = 0.0;
  float span = length(o * u_depthSize);
  if (span > 0.01) {
    int count = clamp(int(ceil(span)), 4, STEPS);
    vec2 back = u - o * (1.0 - u_pivot);
    float backN = near(back);
    float backD = backN - 1.0;
    s = back; n = backN;
    for (int i = 1; i <= count; i++) {
      float layer = 1.0 - float(i) / float(count);
      vec2 p = u - o * (layer - u_pivot);
      float pn = near(p);
      float d = pn - layer;
      if (d >= 0.0) {
        float t = backD / (backD - d);
        s = mix(back, p, t);
        n = mix(backN, pn, t);
        // On the steep side of an object? Then this is not a surface but a gap the move has opened.
        vec2 texel = normalize((p - back) * u_depthSize) / u_depthSize;
        float lo = near(s - texel * 2.0);
        float hi = near(s + texel * 2.0);
        if (hi - lo > JUMP && n > mix(lo, hi, 0.08) && n < mix(lo, hi, 0.8)) {
          s -= texel * 3.0;
          n = near(s);
          hole = 1.0;
        }
        break;
      }
      back = p; backN = pn; backD = d;
      s = p; n = pn;
    }
  }

  float alpha = 1.0;
  if (u_layer > 0.5) {
    // A gap between two near things is filled from the one behind, which may itself be in front of the cut.
    alpha = smoothstep(u_cut - 0.05, u_cut + 0.05, textureLod(u_depth, fold(s), 0.0).g);
    if (alpha <= 0.0) { fragColor = vec4(0.0); return; }
  }
  vec3 color;
  if (u_view > 0.5) {
    color = vec3(0.04 + 0.92 * n);
  } else if (hole > 0.5) {
    // A short run of background beside the gap, across the movement: a soft continuation instead of one smeared pixel.
    vec2 dir = normalize(o * u_depthSize + vec2(1e-6, 0.0));
    vec2 across = vec2(-dir.y, dir.x) / u_depthSize;
    vec2 along = dir / u_depthSize;
    vec3 sum = vec3(0.0);
    float total = 0.0;
    for (int k = -4; k <= 4; k++) {
      for (int j = 0; j < 3; j++) {
        vec2 p = s + across * float(k) * 2.0 - along * float(j) * 3.0;
        if (near(p) > n + 0.08) continue;
        float w = 1.0 / (1.0 + abs(float(k)) * 0.35);
        sum += textureLod(u_photo, fold(p), 0.0).rgb * w;
        total += w;
      }
    }
    color = total > 0.0 ? sum / total : textureLod(u_photo, fold(s), 0.0).rgb;
  } else {
    color = textureGrad(u_photo, fold(s), gx, gy).rgb;
  }
  fragColor = vec4(color * alpha, alpha);
}`;
