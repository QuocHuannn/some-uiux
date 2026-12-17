/** @registry part-of="image-studio" */
/**
 * The drawing side of ImageStudio, no React: the dot field an image forms on, the upscale sweep, and the built-in
 * generator that paints a small seeded scene with the theme's chart colours (so the demo needs no image files).
 */

export interface ImageStudioAspect {
  id: string;
  label: string;
  /** Pixels a generation returns. They set the canvas shape and the size label. */
  width: number;
  height: number;
}

export interface ImageStudioModel {
  id: string;
  name: string;
}

export interface ImageStudioImage {
  id: string;
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface ImageStudioRequest {
  prompt: string;
  model: ImageStudioModel;
  aspect: ImageStudioAspect;
  /** 0 to 3: which of the four variations this is. */
  index: number;
  /** Set for Vary: the image the new batch should stay close to. */
  variationOf?: ImageStudioImage;
  /** 1 for the batch, 2 and up for Try again on this variation. */
  attempt: number;
}

export interface ImageStudioContext {
  signal: AbortSignal;
  /** Progress from 0 to 1, and optionally a preview image (any URL) the dots take their colours from. */
  onProgress: (progress: number, preview?: string) => void;
}

/* ── Colour helpers ── */

export type RGB = [number, number, number];

/** Resolves any CSS colour (a token like var(--chart-2), oklch(), a hex) to rgb, through a probe element. */
export function resolveColor(css: string, host: HTMLElement): RGB {
  const probe = document.createElement("span");
  probe.style.color = css;
  probe.style.display = "none";
  host.appendChild(probe);
  const ctx = document.createElement("canvas").getContext("2d");
  let out: RGB = [128, 128, 128];
  if (ctx) {
    // The canvas turns any colour syntax the browser knows (oklch, color-mix) into sRGB bytes.
    ctx.fillStyle = getComputedStyle(probe).color;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    out = [d[0], d[1], d[2]];
  }
  probe.remove();
  return out;
}

const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** A small seeded random generator (mulberry32), so one seed always paints the same scene. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable number from a string (the prompt), for seeds. */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/* ── The built-in generator ── */

/** The theme's chart colours (with the kit's defaults when a theme leaves them out). */
const PALETTE = [
  "var(--chart-1, oklch(0.585 0.2 277))",
  "var(--chart-2, oklch(0.62 0 0))",
  "var(--chart-3, oklch(0.66 0.14 160))",
  "var(--chart-4, oklch(0.74 0.15 75))",
  "var(--chart-5, oklch(0.62 0.19 20))",
];

/**
 * Paints hot-air balloons drifting over a patchwork of fields into a canvas of the given size, from a seed and a
 * palette. Different seeds move the balloons, change their stripes and redraw the field pattern; the palette sets
 * the colours.
 */
export function paintScene(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, palette: RGB[]) {
  const r = seeded(seed);
  // Greys (a neutral chart colour) make dull balloons and skies: only colours with some chroma, when there are any.
  const vivid = palette.filter((c) => Math.max(...c) - Math.min(...c) > 30);
  const hues = vivid.length ? vivid : palette;
  const pick = (i: number) => hues[(i + Math.floor(r() * hues.length)) % hues.length];
  const white: RGB = [255, 255, 255];
  const ink: RGB = [24, 26, 34];
  const horizon = h * (0.56 + r() * 0.1);
  // Sky: pale at the horizon, a little deeper overhead.
  const skyTop = mix(pick(0), white, 0.5);
  const skyLow = mix(skyTop, white, 0.6);
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, rgb(skyTop));
  sky.addColorStop(1, rgb(skyLow));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon + 1);
  // Fields: rows that widen toward the viewer, cut by lines that meet at a point on the horizon.
  const vx = w * (0.3 + r() * 0.4);
  const cuts: number[] = [];
  for (let x = -w * 4; x < w * 5; x += w * (0.16 + r() * 0.22)) cuts.push(x);
  const fieldTones = hues.map((c) => mix(c, white, 0.18));
  // The far fields, too thin to draw one by one, blend into one hazy ground under the rows.
  const far = fieldTones.reduce<RGB>((acc, c) => [acc[0] + c[0] / fieldTones.length, acc[1] + c[1] / fieldTones.length, acc[2] + c[2] / fieldTones.length], [0, 0, 0]);
  ctx.fillStyle = rgb(mix(far, skyLow, 0.45));
  ctx.fillRect(0, horizon, w, h - horizon);
  let y0 = horizon;
  let depth = h * 0.012;
  while (y0 < h) {
    const y1 = Math.min(h, y0 + depth);
    const t0 = (y0 - horizon) / (h - horizon);
    const t1 = (y1 - horizon) / (h - horizon);
    for (let i = 0; i < cuts.length - 1; i++) {
      const base = fieldTones[Math.floor(r() * fieldTones.length)];
      // Far fields fade into the sky.
      ctx.fillStyle = rgb(mix(base, skyLow, 0.55 * (1 - t0)));
      ctx.beginPath();
      ctx.moveTo(vx + (cuts[i] - vx) * t0, y0);
      ctx.lineTo(vx + (cuts[i + 1] - vx) * t0, y0);
      ctx.lineTo(vx + (cuts[i + 1] - vx) * t1, y1);
      ctx.lineTo(vx + (cuts[i] - vx) * t1, y1);
      ctx.closePath();
      ctx.fill();
    }
    // A hedge along the row's far edge.
    ctx.fillStyle = rgb(ink, 0.08 + 0.1 * t0);
    ctx.fillRect(0, y0, w, Math.max(0.6, 1.6 * t1));
    y0 = y1;
    depth *= 1.45 + r() * 0.2;
  }
  // Balloons: the nearer ones larger and lower, each with two-colour gores, a highlight and a basket.
  const count = 2 + Math.floor(r() * 2);
  for (let k = 0; k < count; k++) {
    const near = (k + 1) / count;
    const rb = Math.min(w, h) * (0.035 + near * 0.09);
    const bx = w * (0.12 + r() * 0.76);
    const by = horizon * (0.18 + r() * 0.42) + near * h * 0.04;
    const a = pick(k);
    const b = mix(pick(k + 2), white, 0.35);
    const neckY = by + rb * 1.3;
    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, rb, Math.PI * 0.82, Math.PI * 0.18);
    ctx.quadraticCurveTo(bx + rb * 0.75, by + rb * 0.95, bx + rb * 0.24, neckY);
    ctx.lineTo(bx - rb * 0.24, neckY);
    ctx.quadraticCurveTo(bx - rb * 0.75, by + rb * 0.95, bx + Math.cos(Math.PI * 0.82) * rb, by + Math.sin(Math.PI * 0.82) * rb);
    ctx.closePath();
    ctx.clip();
    const gores = 6;
    for (let g = 0; g < gores; g++) {
      ctx.fillStyle = rgb(g % 2 ? b : a);
      ctx.fillRect(bx - rb + (g * 2 * rb) / gores, by - rb, (2 * rb) / gores + 0.5, rb * 2.4);
    }
    const shade = ctx.createRadialGradient(bx - rb * 0.35, by - rb * 0.4, rb * 0.1, bx, by, rb * 1.4);
    shade.addColorStop(0, rgb(white, 0.35));
    shade.addColorStop(0.5, rgb(white, 0));
    shade.addColorStop(1, rgb(ink, 0.3));
    ctx.fillStyle = shade;
    ctx.fillRect(bx - rb, by - rb, rb * 2, rb * 2.4);
    ctx.restore();
    // Ropes and the basket.
    const basketY = neckY + rb * 0.28;
    ctx.strokeStyle = rgb(ink, 0.55);
    ctx.lineWidth = Math.max(0.6, rb * 0.03);
    ctx.beginPath();
    ctx.moveTo(bx - rb * 0.22, neckY);
    ctx.lineTo(bx - rb * 0.13, basketY);
    ctx.moveTo(bx + rb * 0.22, neckY);
    ctx.lineTo(bx + rb * 0.13, basketY);
    ctx.stroke();
    ctx.fillStyle = rgb(mix(pick(3), ink, 0.55));
    ctx.fillRect(bx - rb * 0.15, basketY, rb * 0.3, rb * 0.22);
  }
}

/** Paints a scene into a new canvas (longest side 640px) and returns it as a PNG data URL. */
export function sceneUrl(width: number, height: number, seed: number, palette: RGB[]): string {
  const k = 640 / Math.max(width, height);
  const c = document.createElement("canvas");
  c.width = Math.round(width * k);
  c.height = Math.round(height * k);
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  paintScene(ctx, c.width, c.height, seed, palette);
  return c.toDataURL("image/png");
}

function wait(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  if (signal.aborted) {
    reject(signal.reason);
    return promise;
  }
  const t = setTimeout(resolve, ms);
  signal.addEventListener(
    "abort",
    () => {
      clearTimeout(t);
      reject(signal.reason);
    },
    { once: true },
  );
  return promise;
}

/**
 * The built-in generator: paints a seeded scene in the theme's chart colours, hands it over as the preview at once
 * and reports progress over about 4.2 to 5.6 seconds. Nothing leaves the page.
 */
export async function simulateImageStudio(request: ImageStudioRequest, { signal, onProgress }: ImageStudioContext): Promise<ImageStudioImage> {
  const palette = PALETTE.map((c) => resolveColor(c, document.body));
  const base = hashString(`${request.prompt}|${request.model.id}`);
  const seed = request.variationOf ? hashString(request.variationOf.id) + request.index * 7 + 1 : base + request.index * 101;
  const src = sceneUrl(request.aspect.width, request.aspect.height, seed, request.variationOf ? palette : palette.slice(request.index % 2).concat(palette.slice(0, request.index % 2)));
  const total = 4200 + ((seed % 1400) | 0);
  const start = performance.now();
  onProgress(0, src);
  for (;;) {
    await wait(70, signal);
    const t = Math.min(1, (performance.now() - start) / total);
    // Fast at first, slower toward the end, as real samplers feel.
    onProgress(1 - Math.pow(1 - t, 1.6));
    if (t >= 1) break;
  }
  const { width, height } = request.aspect;
  return { id: `img-${seed.toString(36)}`, src, width, height, alt: request.prompt };
}

/** Upscales the simulated image: the same picture at twice the size after a short wait. */
export async function simulateUpscale(image: ImageStudioImage, { signal, onProgress }: ImageStudioContext): Promise<ImageStudioImage> {
  const start = performance.now();
  for (;;) {
    await wait(60, signal);
    const t = Math.min(1, (performance.now() - start) / 1500);
    onProgress(t);
    if (t >= 1) break;
  }
  return { ...image, id: `${image.id}-2x`, width: image.width * 2, height: image.height * 2 };
}

/* ── The dot field ── */

export interface DotSample {
  cols: number;
  rows: number;
  /** r, g, b, darkness (0..1) per cell, row by row. */
  data: Float32Array;
}

/** Shrinks the preview onto the dot grid (cover fit): one colour and darkness per cell. null without pixels (CORS). */
export function sampleImage(img: HTMLImageElement, cols: number, rows: number): DotSample | null {
  const c = document.createElement("canvas");
  c.width = cols;
  c.height = rows;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx || !img.naturalWidth) return null;
  const k = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
  const w = img.naturalWidth * k;
  const h = img.naturalHeight * k;
  ctx.drawImage(img, (cols - w) / 2, (rows - h) / 2, w, h);
  try {
    const px = ctx.getImageData(0, 0, cols, rows).data;
    const data = new Float32Array(cols * rows * 4);
    for (let i = 0; i < cols * rows; i++) {
      const r = px[i * 4];
      const g = px[i * 4 + 1];
      const b = px[i * 4 + 2];
      data[i * 4] = r;
      data[i * 4 + 1] = g;
      data[i * 4 + 2] = b;
      data[i * 4 + 3] = 1 - (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    }
    return { cols, rows, data };
  } catch {
    return null;
  }
}

export interface FieldFrame {
  /** CSS pixels. */
  width: number;
  height: number;
  dpr: number;
  /** Cell size in CSS pixels. */
  cell: number;
  /** 0..1 */
  progress: number;
  /** Seconds, for the wave. Fixed under reduced motion. */
  time: number;
  neutral: RGB;
  sample: DotSample | null;
  image: HTMLImageElement | null;
  /** Reduced motion: still neutral dots and the image fading in with progress, no wave, colour or blur. */
  reduced: boolean;
}

/**
 * One frame of an image forming: neutral dots breathing under a soft wandering wave; from 20% they take the image's
 * colour at their cell and grow with its darkness; over the last fifth they blur away while the image sharpens.
 */
export function drawField(ctx: CanvasRenderingContext2D, f: FieldFrame) {
  const { width: w, height: h, dpr, cell, progress: p } = f;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  // The wave: a soft spot that drifts on a slow loop (or rests in the middle).
  const wx = f.reduced ? w * 0.5 : w * (0.5 + 0.32 * Math.sin(f.time * 0.55));
  const wy = f.reduced ? h * 0.5 : h * (0.5 + 0.28 * Math.sin(f.time * 0.83 + 1.3));
  const sigma = Math.max(w, h) * 0.3;
  const colourIn = f.reduced ? 0 : smooth(0.18, 0.78, p);
  const fade = f.reduced ? p : smooth(0.8, 1, p);
  if (fade > 0 && f.image) {
    const blur = f.reduced ? 0 : 12 * (1 - fade);
    const scale = f.reduced ? 1 : 1.04 - 0.04 * fade;
    ctx.save();
    ctx.globalAlpha = fade;
    if (blur > 0.2) ctx.filter = `blur(${blur}px)`;
    const iw = w * scale;
    const ih = h * scale;
    drawCover(ctx, f.image, (w - iw) / 2, (h - ih) / 2, iw, ih);
    ctx.restore();
  }
  const s = f.sample;
  const alpha = 1 - fade;
  if (alpha <= 0.01) return;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = i * cell + cell / 2;
      const y = j * cell + cell / 2;
      const d2 = (x - wx) ** 2 + (y - wy) ** 2;
      const wave = Math.exp(-d2 / (2 * sigma * sigma));
      let colour = f.neutral;
      let r = cell * (0.13 + 0.12 * wave);
      if (s) {
        const si = Math.min(s.rows - 1, Math.floor((j / rows) * s.rows)) * s.cols + Math.min(s.cols - 1, Math.floor((i / cols) * s.cols));
        // Colour shows first under the wave, then everywhere.
        const k = Math.min(1, colourIn * (0.55 + 0.9 * wave));
        colour = mix(f.neutral, [s.data[si * 4], s.data[si * 4 + 1], s.data[si * 4 + 2]], k);
        r += cell * 0.36 * k * (0.35 + 0.65 * s.data[si * 4 + 3]);
      }
      ctx.fillStyle = rgb(colour, alpha * (0.55 + 0.45 * Math.min(1, wave + colourIn)));
      ctx.beginPath();
      ctx.arc(x, y, Math.min(cell * 0.5, r), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Draws an image into a box like object-fit: cover. */
export function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / k;
  const sh = h / k;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

/**
 * One frame of the upscale sweep: behind the band the image is sharp, ahead of it soft, and in the band the image
 * shows as coloured dots.
 */
export function drawSweep(ctx: CanvasRenderingContext2D, f: Omit<FieldFrame, "progress" | "time" | "reduced"> & { at: number }) {
  const { width: w, height: h, dpr, cell, image, sample } = f;
  if (!image) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const band = w * 0.16;
  const edge = -band + (w + band * 2) * f.at;
  ctx.save();
  ctx.filter = "blur(5px)";
  drawCover(ctx, image, 0, 0, w, h);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, Math.max(0, edge - band / 2), h);
  ctx.clip();
  drawCover(ctx, image, 0, 0, w, h);
  ctx.restore();
  if (!sample) return;
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  for (let i = 0; i < cols; i++) {
    const x = i * cell + cell / 2;
    const dist = Math.abs(x - edge) / (band / 2);
    if (dist > 1) continue;
    const k = 1 - dist;
    for (let j = 0; j < rows; j++) {
      const y = j * cell + cell / 2;
      const si = Math.min(sample.rows - 1, Math.floor((j / rows) * sample.rows)) * sample.cols + Math.min(sample.cols - 1, Math.floor((i / cols) * sample.cols));
      ctx.fillStyle = rgb([sample.data[si * 4], sample.data[si * 4 + 1], sample.data[si * 4 + 2]], 0.85 * k);
      ctx.beginPath();
      ctx.arc(x, y, cell * (0.18 + 0.3 * sample.data[si * 4 + 3]) * (0.6 + 0.4 * k), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
