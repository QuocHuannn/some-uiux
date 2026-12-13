/**
 * Draws a wallpaper: a soft light field cut into ordered-dither dots, the way the kit's DitherField does it, at any
 * pixel size. The light is a pure function of the dot's position in short-side units (so a phone and a desktop show
 * the same picture, cropped to their shape, and the maker's preview matches the download), computed once per dot into
 * a small image (one pixel per dot), scaled up with nearest-neighbour and cut into dots by a gap pattern.
 */
import { bayerMatrix, glowFalloff, mulberry32 } from "@/components/ui/some-uiux/blocks/backgrounds/bg-utils";
import { cellNoise, waveEdge, waveLight } from "@/components/ui/some-uiux/blocks/backgrounds/dither-cells";
import { auroraAt, cloudAt, mixRamp, packRgba, type Rgba } from "@/components/ui/some-uiux/blocks/backgrounds/dither-field-utils";
import { colorsOf, type WallpaperState } from "./wallpaper-data";

const TAU = Math.PI * 2;
/** Canvas area browsers reliably allocate (Safari caps a canvas at 16.7 megapixels). */
export const MAX_AREA = 16_777_216;

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

/** Smooth value noise on the integer lattice, hashed with the kit's cellNoise: no tables, any coordinate. */
function valueNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const sx = smooth(x - ix);
  const sy = smooth(y - iy);
  const a = cellNoise(ix, iy, seed);
  const b = cellNoise(ix + 1, iy, seed);
  const c = cellNoise(ix, iy + 1, seed);
  const d = cellNoise(ix + 1, iy + 1, seed);
  return a + (b - a) * sx + (c - a + (a - b - c + d) * sx) * sy;
}

/** Two octaves of value noise, 0 to 1. */
function fbm(x: number, y: number, seed: number): number {
  return valueNoise(x, y, seed) * 0.68 + valueNoise(x * 2.7 + 11.3, y * 2.7 + 5.1, seed + 1) * 0.32;
}

/** The light at a point: x, y in short-side units around the centre, rotated and scaled; vy the rotated height as a fraction (0 top, 1 bottom). */
type Field = (x: number, y: number, vy: number) => number;

/** The light of each pattern for a state. Phases and positions come from the seed; `t` from the flow. */
export function makeField(s: Pick<WallpaperState, "pattern" | "seed" | "flow">, hy: number): Field {
  const rng = mulberry32(s.seed * 2654435761);
  const ph = Array.from({ length: 8 }, () => rng() * TAU);
  const seed = s.seed;
  const t = s.flow * 0.25;
  switch (s.pattern) {
    case "aurora":
      // The kit's aurora (auroraColumns) per dot: two folding sines, fine rays across them, a wandering hem.
      return (x, _y, vy) => {
        const u = x * 0.95;
        const a = 0.5 + 0.5 * Math.sin(u * 7.3 + t * 0.32 + ph[0]! + 1.4 * Math.sin(u * 2.2 - t * 0.17 + ph[1]!));
        const b = 0.5 + 0.5 * Math.sin(u * 15.1 - t * 0.47 + ph[2]! + 0.9 * Math.sin(u * 4.6 + t * 0.26));
        const rays = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(u * 71 + 2.4 * Math.sin(u * 11 + t * 0.38 + ph[3]!) + t * 0.5));
        const band = Math.min(1, (0.12 + a * a * 0.8 + b * b * b * 0.45) * rays);
        const hem = 0.46 + 0.2 * (0.5 + 0.5 * Math.sin(u * 4.9 + t * 0.12 + ph[4]!));
        return auroraAt(band, hem, vy) * 1.05;
      };
    case "waves": {
      // The kit's diagonal swells (waveColumns), about five across the longer side, gathering toward the bottom.
      const k = (5 * TAU) / 1.8;
      return (x, y, vy) => {
        const p = x * k * 0.82 + 0.9 * Math.sin(x * 2.8 + t * 0.21 + ph[0]!) - t * 0.55;
        const q = y * k * 0.57 + 0.7 * Math.sin(y * 3.5 - t * 0.16 + ph[1]!);
        const v = 0.5 + 0.5 * Math.sin(p + q);
        const swell = 0.55 + 0.45 * fbm(x * 1.1 + ph[2]!, y * 1.1, seed);
        return smooth(v) * v * (0.3 + 0.7 * clamp01(vy)) * swell * 1.15;
      };
    }
    case "silk":
      // Thin bright ribbons along a noise-warped stripe, their brightness drifting along them.
      return (x, y) => {
        const warp = fbm(x * 1.2 + ph[0]!, y * 1.2 + ph[1]!, seed);
        const r = 0.5 + 0.5 * Math.sin((y + x * 0.35 + warp * 0.8) * 15 + t * 0.4);
        const r2 = r * r;
        const body = fbm(x * 0.7 + ph[2]!, y * 0.7 + ph[3]!, seed + 3);
        return (r2 * r2 * 0.8 + r * 0.22) * (0.25 + 1.0 * body);
      };
    case "clouds":
      // The kit's cloud banks: two octaves of drifting noise, contrast pulled up by cloudAt.
      return (x, y) => {
        const n = valueNoise(x * 3.2 + t * 0.22 + ph[0]!, y * 3.2 + t * 0.07 + ph[1]!, seed) * 0.72 + valueNoise(x * 9 + 3.7 - t * 0.31, y * 9 + 1.3 + t * 0.11, seed + 1) * 0.28;
        return cloudAt(n) * 0.92;
      };
    case "dunes": {
      // Layered dune ridges: the dither wave's drifting edge (waveEdge) per layer, each lit below its crest, nearer layers brighter.
      const layers = 4;
      return (x, _y, vy) => {
        const u = x * 0.5 + 0.5;
        let v = 0;
        for (let i = 0; i < layers; i++) {
          const edge = 0.3 + i * 0.16 + 0.075 * waveEdge(u * (0.8 + i * 0.15) + i * 0.37, t * 0.08, seed * 0.013 + i);
          const depth = vy - edge;
          if (depth <= 0) continue;
          v = Math.max(v, (0.16 + i * 0.19) * (0.55 + 0.45 * waveLight(depth, 0.1)) + (depth < 0.02 ? (1 - depth / 0.02) * 0.22 : 0));
        }
        return v;
      };
    }
    case "horizon":
      // The kit's horizon: light rising from the lower third, a glow where it meets the edge, a faint shimmer in it.
      return (x, y, vy) => {
        const hv = smooth(clamp01((vy - 0.34) / 0.66)) * 0.72;
        const g = glowFalloff(Math.hypot(x * 0.8, (y - hy) * 1.25), 1.25) * 0.9;
        const shimmer = 0.85 + 0.3 * valueNoise(x * 5 + ph[0]! + t * 0.2, y * 14, seed);
        return Math.max(hv, g) * shimmer;
      };
    case "ripple": {
      // Rings from two seeded sources, crossing into a moiré that the dither turns into lace.
      const s1 = [-0.5 + rng() * 0.3, -0.3 + rng() * 0.3] as const;
      const s2 = [0.25 + rng() * 0.3, 0.05 + rng() * 0.35] as const;
      const k = 34;
      return (x, y) => {
        const r1 = Math.hypot(x - s1[0], y - s1[1]);
        const r2 = Math.hypot(x - s2[0], y - s2[1]);
        const w = (0.5 + 0.5 * Math.cos(r1 * k - t * 1.2)) * 0.62 + (0.5 + 0.5 * Math.cos(r2 * k * 0.8 - t * 1.2 + ph[0]!)) * 0.38;
        const env = Math.max(glowFalloff(r1, 1.6), glowFalloff(r2, 1.3) * 0.8);
        return w * Math.sqrt(w) * (0.15 + 0.9 * env);
      };
    }
    case "orbs": {
      // Soft lights at seeded places, screened together.
      const orbs = Array.from({ length: 4 }, () => ({ x: (rng() - 0.5) * 1.5, y: (rng() - 0.5) * 0.9, r: 0.45 + rng() * 0.45, w: 0.55 + rng() * 0.4 }));
      return (x, y) => {
        let dark = 1;
        for (const o of orbs) dark *= 1 - glowFalloff(Math.hypot(x - o.x - Math.sin(t * 0.3 + o.r * 9) * 0.08, y - o.y), o.r) * o.w;
        return (1 - dark) * (0.9 + 0.2 * valueNoise(x * 6, y * 6, seed));
      };
    }
  }
}

/** Whether this platform's Uint32 view of RGBA bytes is little-endian (it is on every browser in use). */
const LITTLE = typeof Uint8Array === "undefined" ? true : new Uint32Array(new Uint8Array([1, 0, 0, 0]).buffer)[0] === 1;

function hexRgba(hex: string): Rgba {
  const n = parseInt(hex.replace("#", ""), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

const BAYER8 = bayerMatrix(8);
const BAYER4 = bayerMatrix(4);

/**
 * Draws `s` into `ctx` at W x H device px with `cell` px dots. Fills every pixel (an opaque picture), so a fresh
 * canvas of exactly W x H is the file. Deterministic: the same state, size and cell always give the same pixels.
 */
export function drawWallpaper(ctx: CanvasRenderingContext2D, W: number, H: number, cell: number, s: WallpaperState): void {
  const [bgHex, ...ramp] = colorsOf(s);
  const bg = hexRgba(bgHex);
  const stops = ramp.map(hexRgba) as [Rgba, Rgba, Rgba];
  // `levels` colours from the background through low, mid and high; every dot takes one of them, ordered-dithered
  // between the two its light falls between, so the whole picture is dots and the pattern shows in the blends.
  const levels = Math.max(2, Math.round(s.levels));
  const lut = new Uint32Array(levels);
  for (let i = 0; i < levels; i++) {
    const t = i / (levels - 1);
    const [r, g, b] = t < 1 / 3 ? mixRamp([bg, bg, stops[0]], t * 3) : mixRamp(stops, (t - 1 / 3) * 1.5);
    lut[i] = packRgba(r, g, b, 255, LITTLE);
  }
  const top = levels - 1;

  const cols = Math.ceil(W / cell);
  const rows = Math.ceil(H / cell);
  // The grid is centred, so a size that is not a whole number of dots loses half a dot on each side.
  const ox = Math.floor((W - cols * cell) / 2);
  const oy = Math.floor((H - rows * cell) / 2);
  const m = Math.min(W, H);
  const hy = H / (2 * m);
  const rad = (s.angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const inv = 1 / s.scale;
  // The field sees scaled coordinates, so the bottom edge is at hy / scale there.
  const field = makeField(s, hy * inv);
  const light = s.light;
  const matrix = s.dither === "bayer4" ? BAYER4 : BAYER8;
  const msk = s.dither === "bayer4" ? 3 : 7;
  const shift = s.dither === "bayer4" ? 2 : 3;
  const grain = s.dither === "grain" ? 0.4 : s.dither === "scatter" ? 1 : 0;
  const noiseSeed = s.seed + 7;

  const small = document.createElement("canvas");
  small.width = cols;
  small.height = rows;
  const sctx = small.getContext("2d");
  if (!sctx) return;
  const img = sctx.createImageData(cols, rows);
  const px = new Uint32Array(img.data.buffer);
  for (let r = 0; r < rows; r++) {
    const Y = (oy + (r + 0.5) * cell - H / 2) / m;
    const row = (r & msk) << shift;
    const base = r * cols;
    for (let c = 0; c < cols; c++) {
      const X = (ox + (c + 0.5) * cell - W / 2) / m;
      const xr = X * cos + Y * sin;
      const yr = -X * sin + Y * cos;
      const v = field(xr * inv, yr * inv, yr / (2 * hy) + 0.5) * light;
      const b = matrix[row + (c & msk)] ?? 0.5;
      const thr = grain ? b * (1 - grain) + cellNoise(c, r, noiseSeed) * grain : b;
      const pos = (v <= 0 ? 0 : v >= 1 ? 1 : v) * top;
      const i = pos | 0;
      px[base + c] = lut[pos - i > thr ? Math.min(top, i + 1) : i] ?? 0;
    }
  }
  sctx.putImageData(img, 0, 0);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, ox, oy, cols * cell, rows * cell);
  // The gaps between dots: a tile of background with the dot cut out, laid over the whole picture.
  // Below 3 px a gap would cover half the picture, so small dots are drawn whole.
  if (s.dot !== "pixel" && cell >= 3) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = cell;
    const t = tile.getContext("2d");
    if (t) {
      t.fillStyle = bgHex;
      t.fillRect(0, 0, cell, cell);
      t.globalCompositeOperation = "destination-out";
      t.fillStyle = "#000";
      if (s.dot === "round") {
        t.beginPath();
        t.arc(cell / 2, cell / 2, cell * 0.46, 0, TAU);
        t.fill();
      } else {
        const gap = Math.max(1, Math.round(cell * 0.22));
        t.fillRect(0, 0, cell - gap, cell - gap);
      }
      const pattern = ctx.createPattern(tile, "repeat");
      if (pattern) {
        pattern.setTransform(new DOMMatrix([1, 0, 0, 1, ox, oy]));
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, W, H);
      }
    }
  }
  ctx.restore();
}

/** The picture as a PNG of exactly w x h px. */
export function renderPng(s: WallpaperState, w: number, h: number, cell: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return Promise.reject(new Error("Canvas is not available"));
  drawWallpaper(ctx, w, h, cell, s);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => {
      // Frees the pixels now rather than at the next collection: a 4K canvas is 33 MB.
      canvas.width = canvas.height = 0;
      if (b) resolve(b);
      else reject(new Error("The picture could not be encoded"));
    }, "image/png"),
  );
}

/** Saves a blob as a file through a temporary link. */
export function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
