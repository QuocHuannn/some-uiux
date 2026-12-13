/** @registry part-of="liquid-metal" */
// Adapted from paper-design/shaders (Apache-2.0, © Paper Shaders) packages/shaders/src/shaders/liquid-metal.ts
// (toProcessedLiquidMetal and its Poisson solver) @0b37965. Modified by some-uiux.

/**
 * Turns a mark (an SVG or PNG with transparency) into the texture the liquid-metal shader reads: red = how far a
 * pixel is from the shape's edge (a smooth "bump", solved as a Poisson equation inside the shape), green = the
 * original alpha. The solve runs at a 512 px working size and is upscaled, so it takes a few milliseconds; results
 * are cached per URL for the page's lifetime.
 */

/** Longest side an SVG is rasterised at. The texture is sampled with mipmaps, so this is plenty up to ~500 CSS px. */
const SVG_SIZE = 1024;
/** Shortest side of the working copy the Poisson solve runs on. */
const WORKING = 512;
/** Red-black SOR iterations: how far the gradient spreads into the shape. */
const ITERATIONS = 40;

const cache = new Map<string, Promise<ImageData>>();

/** The processed texture for an image URL (data URLs included), cached. Browser only. */
export function processMark(url: string): Promise<ImageData> {
  let job = cache.get(url);
  if (!job) {
    job = load(url).then((img) => process(img, url.startsWith("data:image/svg+xml") || /\.svg(\?|#|$)/i.test(url)));
    // A failed load is not cached, so a later mount can retry.
    job.catch(() => cache.delete(url));
    cache.set(url, job);
  }
  return job;
}

async function load(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = url;
  await img.decode();
  return img;
}

function context(w: number, h: number): CanvasRenderingContext2D {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Liquid Metal: no 2D canvas");
  return ctx;
}

function process(img: HTMLImageElement, svg: boolean): ImageData {
  let ow = img.naturalWidth || img.width || SVG_SIZE;
  let oh = img.naturalHeight || img.height || SVG_SIZE;
  if (svg) {
    // Rasterise vectors large enough for crisp edges, keeping the aspect ratio.
    const ratio = ow / oh;
    if (ow >= oh) {
      ow = SVG_SIZE;
      oh = Math.round(SVG_SIZE / ratio);
    } else {
      oh = SVG_SIZE;
      ow = Math.round(SVG_SIZE * ratio);
    }
  }
  const k = WORKING / Math.min(ow, oh);
  const w = Math.round(ow * k);
  const h = Math.round(oh * k);

  // 1) Shape and boundary masks at the working size.
  const small = context(w, h);
  small.drawImage(img, 0, 0, w, h);
  const src = small.getImageData(0, 0, w, h).data;
  const shape = new Uint8Array(w * h);
  for (let i = 0, p = 3; i < shape.length; i++, p += 4) shape[i] = (src[p] ?? 0) > 0 ? 1 : 0;
  const interior: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!shape[i]) continue;
      const edge =
        x === 0 || x === w - 1 || y === 0 || y === h - 1 ||
        !shape[i - 1] || !shape[i + 1] || !shape[i - w] || !shape[i + w] ||
        !shape[i - w - 1] || !shape[i - w + 1] || !shape[i + w - 1] || !shape[i + w + 1];
      // Boundary pixels stay 0: the solve rises from the edge towards the middle.
      if (!edge) interior.push(i);
    }
  }

  // 2) Poisson solve, red-black successive over-relaxation over interior pixels only.
  const u = new Float32Array(w * h);
  const red: number[] = [];
  const black: number[] = [];
  for (const i of interior) {
    if (((i % w) + Math.floor(i / w)) % 2 === 0) red.push(i);
    else black.push(i);
  }
  const C = 0.01;
  const omega = 1.9;
  const relax = (list: number[]) => {
    for (const i of list) {
      // Interior pixels never sit on the image border, so all four neighbours exist; outside-shape ones read 0.
      const sum = (shape[i + 1] ? (u[i + 1] ?? 0) : 0) + (shape[i - 1] ? (u[i - 1] ?? 0) : 0) + (shape[i - w] ? (u[i - w] ?? 0) : 0) + (shape[i + w] ? (u[i + w] ?? 0) : 0);
      u[i] = omega * ((C + sum) / 4) + (1 - omega) * (u[i] ?? 0);
    }
  };
  for (let it = 0; it < ITERATIONS; it++) {
    relax(red);
    relax(black);
  }
  let max = 0;
  for (const i of interior) max = Math.max(max, u[i] ?? 0);
  max = max || 1;

  // 3) Gradient image at the working size: grey = 255 at the edge, darker inwards; alpha marks the shape.
  const grad = small.createImageData(w, h);
  for (let i = 0, p = 0; i < shape.length; i++, p += 4) {
    const g = shape[i] ? 255 * (1 - (u[i] ?? 0) / max) : 255;
    grad.data[p] = grad.data[p + 1] = grad.data[p + 2] = g;
    grad.data[p + 3] = shape[i] ? 255 : 0;
  }
  small.putImageData(grad, 0, 0);

  // 4) Upscale smoothly, then re-apply the original edges at full resolution: red = gradient, green = alpha.
  const big = context(ow, oh);
  big.imageSmoothingEnabled = true;
  big.imageSmoothingQuality = "high";
  big.drawImage(small.canvas, 0, 0, w, h, 0, 0, ow, oh);
  const out = big.getImageData(0, 0, ow, oh);
  const orig = context(ow, oh);
  orig.drawImage(img, 0, 0, ow, oh);
  const alpha = orig.getImageData(0, 0, ow, oh).data;
  const d = out.data;
  for (let p = 0; p < d.length; p += 4) {
    const a = alpha[p + 3] ?? 0;
    if (a === 0) {
      d[p] = 255;
      d[p + 1] = 0;
    } else {
      // Where the low-res copy missed a thin edge, treat it as the edge itself.
      d[p] = (d[p + 3] ?? 0) === 0 ? 0 : (d[p] ?? 0);
      d[p + 1] = a;
    }
    d[p + 2] = 255;
    d[p + 3] = 255;
  }
  return out;
}
