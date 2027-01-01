/** @registry part-of="pixel-shove" */
/**
 * The blocks of Pixel Shove: a grid that knows how far each block is pushed from home and how fast it is going, and the
 * shader that draws the picture through it. No React here. Lengths are CSS px.
 */

/** A push along a line, or outward from a point, in shares of the picture (0 to 1). */
export type Shove =
  | { from: readonly [x: number, y: number]; to: readonly [x: number, y: number] }
  | { at: readonly [x: number, y: number]; force?: number };

export interface ShoveLook {
  cell: number;
  /** How far around the pointer blocks are taken along, in blocks. */
  reach: number;
  strength: number;
  /** The farthest a block goes, px. */
  limit: number;
  pose: readonly Shove[];
}

// Adapted from spimi1/spimi-ui (MIT, Copyright (c) 2026 Spimi) registry/block-drag/block-drag.tsx at e058f7b.

/** A pushed block springs home; each at its own pace between these, so they do not arrive as one. */
const SOFT = 46;
const STIFF = 104;
const DAMP = 0.84;
/** The loosest block goes along this much. */
const SLACK = 0.62;
/** Speed a press gives to the blocks beside it, px/s. */
const THROW = 2600;

const noise = (x: number, y: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export class ShoveGrid {
  cols = 0;
  rows = 0;
  /** The grid sits in the middle, so blocks cut by the edge are alike on both sides. */
  left = 0;
  top = 0;
  w = 0;
  h = 0;
  private look: ShoveLook | null = null;
  private x = new Float32Array(0);
  private y = new Float32Array(0);
  private vx = new Float32Array(0);
  private vy = new Float32Array(0);
  private hx = new Float32Array(0);
  private hy = new Float32Array(0);
  private k = new Float32Array(0);
  /** How firmly each block is taken along, and its share of the farthest way. */
  private grip = new Float32Array(0);
  /** 12 bits for each direction in the three colour bytes; alpha stays full, because the upload multiplies by it. */
  pixels: { data: Uint8Array; width: number; height: number } = { data: new Uint8Array([128, 8, 0, 255]), width: 1, height: 1 };

  /** Lays the grid out for a box. Blocks go to their rest when the box, the blocks or the pose change. */
  fit(w: number, h: number, look: ShoveLook): void {
    const was = this.look;
    if (was && w === this.w && h === this.h && was.cell === look.cell && was.reach === look.reach && was.limit === look.limit && was.pose === look.pose) {
      this.look = look;
      return;
    }
    this.look = look;
    this.w = w;
    this.h = h;
    const { cell } = look;
    this.cols = Math.max(1, Math.ceil(w / cell));
    this.rows = Math.max(1, Math.ceil(h / cell));
    this.left = (w - this.cols * cell) / 2;
    this.top = (h - this.rows * cell) / 2;
    const n = this.cols * this.rows;
    for (const key of ["x", "y", "vx", "vy", "hx", "hy", "k", "grip"] as const) this[key] = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const own = noise(i % this.cols, Math.floor(i / this.cols));
      this.k[i] = SOFT + (STIFF - SOFT) * own;
      // Another order than the pace has: neighbours part into blocks and do not go as one strip.
      this.grip[i] = SLACK + (1 - SLACK) * ((own * 7.3) % 1);
    }
    this.pixels = { data: new Uint8Array(n * 4).fill(255), width: this.cols, height: this.rows };
    for (const s of look.pose) {
      if ("from" in s) this.stroke(s.from[0] * w, s.from[1] * h, s.to[0] * w, s.to[1] * h, 1);
      else this.around(s.at[0] * w, s.at[1] * h, 1.3, (i, dx, dy, near) => this.add(i, dx * near * 2.6 * cell * (s.force ?? 1), dy * near * 2.6 * cell * (s.force ?? 1)));
    }
    this.hx.set(this.x);
    this.hy.set(this.y);
    this.pack();
  }

  /** Every block within reach of a point, with the way out from it and how near it is, 0 to 1. */
  private around(px: number, py: number, wide: number, each: (i: number, dx: number, dy: number, near: number) => void) {
    const look = this.look;
    if (!look) return;
    const r = Math.max(0.6, look.reach * wide);
    const gx = (px - this.left) / look.cell - 0.5;
    const gy = (py - this.top) / look.cell - 0.5;
    for (let j = Math.max(0, Math.ceil(gy - r)); j <= Math.min(this.rows - 1, Math.floor(gy + r)); j++) {
      for (let i = Math.max(0, Math.ceil(gx - r)); i <= Math.min(this.cols - 1, Math.floor(gx + r)); i++) {
        const d = Math.hypot(i - gx, j - gy);
        if (d >= r) continue;
        each(j * this.cols + i, d ? (i - gx) / d : 0, d ? (j - gy) / d : 0, (1 - d / r) ** 2);
      }
    }
  }

  private add(i: number, dx: number, dy: number) {
    const grip = this.grip[i] ?? 1;
    const limit = (this.look?.limit ?? 0) * grip;
    const x = (this.x[i] ?? 0) + dx * grip;
    const y = (this.y[i] ?? 0) + dy * grip;
    const d = Math.hypot(x, y);
    const k = d > limit ? limit / d : 1;
    this.x[i] = x * k;
    this.y[i] = y * k;
  }

  /** Takes the blocks along a line with it. A quick stroke is walked in half blocks, so it leaves no gaps. */
  stroke(x0: number, y0: number, x1: number, y1: number, strength = this.look?.strength ?? 1): void {
    const cell = this.look?.cell ?? 24;
    const far = Math.hypot(x1 - x0, y1 - y0);
    if (!far) return;
    const steps = Math.min(200, Math.max(1, Math.ceil(far / (cell / 2))));
    const dx = ((x1 - x0) / steps) * strength * 1.25;
    const dy = ((y1 - y0) / steps) * strength * 1.25;
    for (let s = 1; s <= steps; s++) {
      this.around(x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps, 1, (i, _x, _y, near) => {
        this.add(i, dx * near, dy * near);
        // A block being pushed has no speed of its own.
        this.vx[i] = (this.vx[i] ?? 0) * (1 - near);
        this.vy[i] = (this.vy[i] ?? 0) * (1 - near);
      });
    }
  }

  /** Throws the blocks around a point outward. */
  burst(x: number, y: number, force = 1): void {
    const speed = THROW * force * (this.look?.strength ?? 1) * ((this.look?.cell ?? 24) / 24) ** 0.5;
    this.around(x, y, 1.4, (i, dx, dy, near) => {
      this.vx[i] = (this.vx[i] ?? 0) + dx * near * speed;
      this.vy[i] = (this.vy[i] ?? 0) + dy * near * speed;
    });
  }

  /** Moves every block by `dt` seconds. False once all are home. */
  step(dt: number): boolean {
    const limit = this.look?.limit ?? 0;
    let busy = false;
    const n = Math.max(1, Math.ceil(dt * 120));
    const d = dt / n;
    for (let i = 0; i < this.x.length; i++) {
      let x = (this.x[i] ?? 0) - (this.hx[i] ?? 0);
      let y = (this.y[i] ?? 0) - (this.hy[i] ?? 0);
      let vx = this.vx[i] ?? 0;
      let vy = this.vy[i] ?? 0;
      if (!x && !y && !vx && !vy) continue;
      const k = this.k[i] ?? SOFT;
      const c = 2 * Math.sqrt(k) * DAMP;
      for (let s = 0; s < n; s++) {
        vx += (-k * x - c * vx) * d;
        vy += (-k * y - c * vy) * d;
        x += vx * d;
        y += vy * d;
      }
      if (Math.abs(x) + Math.abs(y) < 0.3 && Math.abs(vx) + Math.abs(vy) < 4) x = y = vx = vy = 0;
      else busy = true;
      x += this.hx[i] ?? 0;
      y += this.hy[i] ?? 0;
      const far = Math.hypot(x, y);
      if (far > limit) {
        x *= limit / far;
        y *= limit / far;
      }
      this.x[i] = x;
      this.y[i] = y;
      this.vx[i] = vx;
      this.vy[i] = vy;
    }
    this.pack();
    return busy;
  }

  pack(): void {
    const limit = this.look?.limit || 1;
    const out = this.pixels.data;
    for (let i = 0; i < this.x.length; i++) {
      const a = 2048 + Math.round(((this.x[i] ?? 0) / limit) * 2047);
      const b = 2048 + Math.round(((this.y[i] ?? 0) / limit) * 2047);
      out[i * 4] = a >> 4;
      out[i * 4 + 1] = ((a & 15) << 4) | (b >> 8);
      out[i * 4 + 2] = b & 255;
    }
  }
}

/** The part of a picture that an `object-fit: cover` box shows, in shares of it: [x, y, width, height]. */
export function coverFit(picture: number, box: number, focal: readonly [number, number]): [number, number, number, number] {
  const w = Math.min(1, box / picture);
  const h = Math.min(1, picture / box);
  return [(1 - w) * focal[0], (1 - h) * focal[1], w, h];
}

/**
 * Each block shows the picture from where it was pushed from, in hard edges, with red a little ahead and blue a little
 * behind. A block at home is left clear, so the real image shows there and stays as sharp as the browser draws it.
 */
export const SHOVE_FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2D;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform sampler2D u_photo;
uniform sampler2D u_grid;
uniform vec2 u_cells;
uniform vec2 u_gridAt;
uniform float u_cell;
uniform float u_limit;
uniform float u_split;
uniform vec4 u_crop;

in vec2 v_uv;
out vec4 fragColor;

// Past the picture's edge it is mirrored, so nothing smears.
vec2 fold(vec2 p) { p = abs(p); return 1.0 - abs(1.0 - p); }

void main() {
  vec2 box = u_resolution / u_pixelRatio;
  vec2 p = vec2(v_uv.x, 1.0 - v_uv.y) * box;
  ivec2 c = ivec2(clamp(floor((p - u_gridAt) / u_cell), vec2(0.0), u_cells - 1.0));
  ivec3 t = ivec3(texelFetch(u_grid, c, 0).rgb * 255.0 + 0.5);
  vec2 push = vec2(float(t.r * 16 + t.g / 16), float((t.g % 16) * 256 + t.b));
  push = (push - 2048.0) / 2047.0 * u_limit;
  // Whole pixels, so a block is as crisp on its way as at rest.
  push = floor(push * u_pixelRatio + 0.5) / u_pixelRatio;
  if (push == vec2(0.0)) { fragColor = vec4(0.0); return; }
  // Half the true step: a finer picture is read, as sharp as the browser's own beside it.
  vec2 gx = vec2(0.5 * u_crop.z / u_resolution.x, 0.0);
  vec2 gy = vec2(0.0, 0.5 * u_crop.w / u_resolution.y);
  #define TAP(k) textureGrad(u_photo, fold(u_crop.xy + (p - push * (k)) / box * u_crop.zw), gx, gy)
  vec4 mid = TAP(1.0);
  fragColor = vec4(TAP(1.0 + u_split).r, mid.g, TAP(1.0 - u_split).b, mid.a);
}`;
