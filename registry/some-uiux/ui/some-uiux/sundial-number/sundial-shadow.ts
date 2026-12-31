/** @registry part-of="sundial-number" */
/**
 * The shadow of Sundial Number. Every number is drawn once as text and turned into a distance field: how far each point
 * is from the edge of its letters. The shader mixes two of them, so one number melts into the next, and reads the same
 * field as a sharp edge near the feet and a soft one far away. All dial lengths are in units of a 560 wide dial.
 */

/** Half the arc the shadow turns through, in radians. */
export const TURN = (48 * Math.PI) / 180;
/** Width and height of the dial, and where the number stands. */
export const DIAL = { w: 560, h: 462, x: 280, base: 146 };
/** Length of the shadow for a number one unit tall. */
export const REACH = 1.34;

/** Height of a digit in the field, in texels. */
const CAP = 64;
/** Room around the letters in the field, in digit heights. Distances are kept up to this far. */
const ROOM = 0.42;

export interface ShadowSheet {
  canvas: HTMLCanvasElement;
  cols: number;
  rows: number;
  /** Size of one cell, in digit heights. */
  cell: [number, number];
  /** Height of a digit for a font size of 1. */
  ratio: number;
  /** Draws the number at `i` if it is not there yet. True when it was new. */
  need: (i: number) => boolean;
}

export const SHADOW_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform sampler2D u_sheet;
uniform vec2 u_grid, u_cell, u_origin;
uniform float u_unit, u_cap, u_turn, u_soft, u_night, u_far;
uniform vec4 u_pair; // from, to, how far, and how much of the number before (kept in the last cell)
uniform vec4 u_shade, u_dusk;
out vec4 color;
float near(ivec2 at) { vec2 v = texelFetch(u_sheet, at, 0).rg; return (v.r * 255. * 256. + v.g * 255.) / 65535.; }
float field(float i, vec2 p) {
  vec2 q = p / u_cell + .5;
  vec2 cell = floor(u_cell * ${CAP.toFixed(1)} + .5);
  vec2 c = clamp(q * cell, vec2(1.), cell - 1.);
  // Two bytes a distance, so the four around a point are mixed here and not by the texture unit.
  vec2 at = c - .5, f = fract(at);
  ivec2 o = ivec2(floor(at) + vec2(floor(i / u_grid.y), mod(i, u_grid.y)) * cell);
  vec4 d = vec4(near(o), near(o + ivec2(1, 0)), near(o + ivec2(0, 1)), near(o + 1));
  return (mix(mix(d.x, d.y, f.x), mix(d.z, d.w, f.x), f.y) - .5) * ${(2 * ROOM).toFixed(2)} - length((q - c / cell) * u_cell);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) / u_pixelRatio;
  vec2 q = (px - u_origin) / u_unit;
  // It lies on the floor: it leans with the light, and widens towards us.
  float len = ${REACH.toFixed(2)} * u_cap * cos(u_turn);
  float v = q.y / len;
  vec2 s = vec2((q.x - q.y * tan(u_turn)) / (u_cap * (1. + .16 * max(v, 0.))), v - .5);
  float d = mix(field(u_pair.x, s), field(u_pair.y, s), u_pair.z);
  if (u_pair.w > .001) d = mix(d, field(u_grid.x * u_grid.y - 1., s), u_pair.w);
  float along = clamp(v, 0., 1.);
  float edge = max(u_soft * along, .8 / (u_cap * u_unit * u_pixelRatio)) + .004;
  float dark = smoothstep(-edge, edge, d) * smoothstep(-.012, .012, v) * mix(1., .84, along) * u_shade.a;
  // Nothing left: the shadow of the last number grows until there is no light.
  float night = 0.;
  if (u_night > .001) {
    vec2 mid = vec2(len * .5 * tan(u_turn), len * .5);
    night = (1. - smoothstep(-60., 60., length(q - mid) - u_night * (u_far + len + 120.) + 40.)) * smoothstep(0., .22, u_night);
  }
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - .5) / 255.;
  float a = max(dark * (1. - night), night * u_dusk.a);
  color = vec4(mix(u_shade.rgb, u_dusk.rgb, night) * a, a + grain * step(.004, a));
}`;

// Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/sundial-number.tsx at f353814.
// Rewritten for some-uiux: whole numbers in any format instead of three digits, theme colours, drawn over the page's own text.

/** Squared distance to the nearest zero, along one line of `n` cells (lower envelope of parabolas). */
function line(f: Float64Array, n: number, out: Float64Array, at: Int32Array, z: Float64Array) {
  let k = 0;
  at[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s: number;
    for (;;) {
      const r = at[k]!;
      s = (f[q]! + q * q - f[r]! - r * r) / (2 * (q - r));
      if (s > z[k]!) break;
      k--;
    }
    at[++k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1]! < q) k++;
    out[q] = (q - at[k]!) ** 2 + f[at[k]!]!;
  }
}

function spread(grid: Float64Array, w: number, h: number) {
  const n = Math.max(w, h);
  const one = new Float64Array(n);
  const out = new Float64Array(n);
  const at = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) one[y] = grid[y * w + x]!;
    line(one, h, out, at, z);
    for (let y = 0; y < h; y++) grid[y * w + x] = out[y]!;
  }
  for (let y = 0; y < h; y++) {
    one.set(grid.subarray(y * w, y * w + w));
    line(one, w, out, at, z);
    grid.set(out.subarray(0, w), y * w);
  }
}

/** A sheet with a cell for every text, and one more that keeps the shadow of `before` for a change of numbers. */
export function makeSheet(texts: readonly string[], font: { weight: string; family: string; spacing: number }, rtl: boolean, before?: { sheet: ShadowSheet; at: number }): ShadowSheet | null {
  const canvas = document.createElement("canvas");
  const scratch = document.createElement("canvas");
  const pen = scratch.getContext("2d", { willReadFrequently: true });
  const page = canvas.getContext("2d");
  if (!pen || !page) return null;
  const css = (size: number) => `${font.weight} ${size}px ${font.family}`;
  pen.font = css(100);
  const ratio = (pen.measureText("0").actualBoundingBoxAscent || 72) / 100;
  const size = CAP / ratio;
  const prepare = () => {
    pen.font = css(size);
    if ("letterSpacing" in pen) pen.letterSpacing = `${font.spacing * size}px`;
    pen.textAlign = "center";
    pen.textBaseline = "alphabetic";
    pen.direction = rtl ? "rtl" : "ltr";
    pen.fillStyle = "#000";
  };
  prepare();
  const widest = Math.max(CAP, ...texts.map((t) => pen.measureText(t).width));
  const h = Math.ceil(CAP * (1 + 2 * ROOM));
  const w = Math.min(4096, Math.ceil(widest + 2 * ROOM * CAP));
  const total = texts.length + 1;
  const cols = Math.min(Math.max(1, Math.ceil((total * h) / 4096)), Math.max(1, Math.floor(4096 / w)));
  const rows = Math.min(Math.ceil(total / cols), Math.floor(4096 / h));
  scratch.width = w;
  scratch.height = h;
  prepare();
  canvas.width = cols * w;
  canvas.height = rows * h;
  page.fillStyle = "#000";
  page.fillRect(0, 0, canvas.width, canvas.height);
  if (before) {
    const old = before.sheet;
    const [ow, oh] = [old.canvas.width / old.cols, old.canvas.height / old.rows];
    page.save();
    page.beginPath();
    page.rect((cols - 1) * w, (rows - 1) * h, w, h);
    page.clip();
    page.drawImage(old.canvas, Math.floor(before.at / old.rows) * ow, (before.at % old.rows) * oh, ow, oh, (cols - 1) * w + (w - ow) / 2, (rows - 1) * h, ow, oh);
    page.restore();
  }
  const done = new Set<number>();
  const need = (i: number) => {
    const text = texts[i];
    if (text === undefined || done.has(i) || i >= cols * rows - 1) return false;
    done.add(i);
    pen.clearRect(0, 0, w, h);
    pen.fillText(text, w / 2, h / 2 + CAP / 2);
    const image = pen.getImageData(0, 0, w, h);
    const { data } = image;
    const out = new Float64Array(w * h);
    const inside = new Float64Array(w * h);
    for (let p = 0; p < w * h; p++) {
      const n = data[p * 4 + 3]! / 255;
      out[p] = n >= 1 ? 0 : n <= 0 ? 1e9 : Math.max(0, 0.5 - n) ** 2;
      inside[p] = n <= 0 ? 0 : n >= 1 ? 1e9 : Math.max(0, n - 0.5) ** 2;
    }
    spread(out, w, h);
    spread(inside, w, h);
    for (let p = 0; p < w * h; p++) {
      const d = (Math.sqrt(inside[p]!) - Math.sqrt(out[p]!)) / CAP;
      const deep = Math.round(65535 * Math.min(1, Math.max(0, 0.5 + d / (2 * ROOM))));
      data[p * 4] = deep >> 8;
      data[p * 4 + 1] = deep & 255;
      data[p * 4 + 2] = 0;
      data[p * 4 + 3] = 255;
    }
    page.putImageData(image, Math.floor(i / rows) * w, (i % rows) * h);
    return true;
  };
  return { canvas, cols, rows, cell: [w / CAP, h / CAP], ratio, need };
}
