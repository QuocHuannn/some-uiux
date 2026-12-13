/* Adapted from pqoqubbw/zriz (MIT, © 2026 Dmytro) packages/core/src/geometry/{coverage,constraints,state}.ts @44da58c. */

/**
 * Where the crop sits on the image. The frame stays put and the image moves under it, so every field
 * describes the image: `x`/`y` are the point of the (flipped) image at the frame's centre, as a fraction
 * of its width and height from its centre (-0.5 to 0.5).
 */
export interface CropValue {
  x: number;
  y: number;
  /** 1 = the smallest size that still fills the frame. */
  zoom: number;
  /** Fine rotation in degrees, -45 to 45. */
  straighten: number;
  /** Quarter turns clockwise, 0 to 3. */
  turns: 0 | 1 | 2 | 3;
  /** Mirrored left to right. */
  flipped: boolean;
}

export const DEFAULT_CROP: CropValue = { x: 0, y: 0, zoom: 1, straighten: 0, turns: 0, flipped: false };
export const STRAIGHTEN_LIMIT = 45;

export interface Size {
  width: number;
  height: number;
}

/** Total rotation in radians: quarter turns plus straighten. */
export function cropAngle(v: Pick<CropValue, "turns" | "straighten">): number {
  return ((v.turns * 90 + v.straighten) * Math.PI) / 180;
}

/** Width over height of the image as it looks after quarter turns. */
export function turnedAspect(image: Size, turns: number): number {
  return turns % 2 ? image.height / image.width : image.width / image.height;
}

/**
 * Smallest scale (screen px per image px) at which the rotated image still covers a frame of `frame` size.
 * In image space the rotated frame's half-extents are (w|cos|+h|sin|)/2 and (w|sin|+h|cos|)/2.
 */
export function coverScale(image: Size, frame: Size, angle: number): number {
  const c = Math.abs(Math.cos(angle));
  const s = Math.abs(Math.sin(angle));
  return Math.max((frame.width * c + frame.height * s) / image.width, (frame.width * s + frame.height * c) / image.height);
}

/** Keep the frame inside the image: clamps x/y for the given scale. */
export function clampCenter(v: CropValue, image: Size, frame: Size, scale: number): CropValue {
  const a = cropAngle(v);
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  const ex = (frame.width * c + frame.height * s) / (2 * scale) / image.width;
  const ey = (frame.width * s + frame.height * c) / (2 * scale) / image.height;
  const mx = Math.max(0, 0.5 - ex);
  const my = Math.max(0, 0.5 - ey);
  const x = Math.min(mx, Math.max(-mx, v.x));
  const y = Math.min(my, Math.max(-my, v.y));
  return x === v.x && y === v.y ? v : { ...v, x, y };
}

/** Screen delta (px) → image-fraction delta, undoing rotation and scale. */
export function screenToImage(dx: number, dy: number, angle: number, scale: number, image: Size): { x: number; y: number } {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: (dx * c + dy * s) / scale / image.width, y: (-dx * s + dy * c) / scale / image.height };
}

/** The largest frame of `aspect` that fits `box` with `padding` around it. */
export function fitFrame(box: Size, aspect: number, padding: number): Size {
  const w = Math.max(0, box.width - padding * 2);
  const h = Math.max(0, box.height - padding * 2);
  if (!w || !h) return { width: 0, height: 0 };
  return w / h > aspect ? { width: h * aspect, height: h } : { width: w, height: w / aspect };
}

/** CSS transform for an <img> with transform-origin 0 0, placed at the frame centre. */
export function imageTransform(v: CropValue, image: Size, scale: number): string {
  const deg = v.turns * 90 + v.straighten;
  return `rotate(${deg}deg) scale(${scale}) translate(${-v.x * image.width}px, ${-v.y * image.height}px) scale(${v.flipped ? -1 : 1}, 1) translate(${-image.width / 2}px, ${-image.height / 2}px)`;
}

/** The crop's size in source pixels, so exports never upscale by default. */
export function cropSourceSize(v: CropValue, image: Size, aspect: number): Size {
  const unit = coverScale(image, { width: aspect, height: 1 }, cropAngle(v)) * v.zoom;
  return { width: aspect / unit, height: 1 / unit };
}

export interface CropExportOptions {
  /** Longest side of the output in px. Default: the crop's own size in source pixels, capped at 4096. */
  maxSize?: number;
  /** Default "image/png"; "image/jpeg" and "image/webp" take `quality`. */
  type?: string;
  quality?: number;
}

/** Draw the crop of a loaded image onto a canvas, the same transform the preview uses. */
export function cropToCanvas(img: CanvasImageSource & Size, v: CropValue, aspect: number, options: CropExportOptions = {}): HTMLCanvasElement {
  const image = { width: img.width, height: img.height };
  const src = cropSourceSize(v, image, aspect);
  const longest = Math.min(options.maxSize ?? 4096, Math.max(src.width, src.height));
  const k = longest / Math.max(src.width, src.height);
  const out = { width: Math.max(1, Math.round(src.width * k)), height: Math.max(1, Math.round(src.height * k)) };
  const canvas = document.createElement("canvas");
  canvas.width = out.width;
  canvas.height = out.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingQuality = "high";
  const scale = coverScale(image, out, cropAngle(v)) * v.zoom;
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate(cropAngle(v));
  ctx.scale(scale, scale);
  ctx.translate(-v.x * image.width, -v.y * image.height);
  ctx.scale(v.flipped ? -1 : 1, 1);
  ctx.drawImage(img, -image.width / 2, -image.height / 2, image.width, image.height);
  return canvas;
}

/** Crop to a Blob. Needs a same-origin or CORS-enabled image. */
export function cropToBlob(img: CanvasImageSource & Size, v: CropValue, aspect: number, options: CropExportOptions = {}): Promise<Blob> {
  const canvas = cropToCanvas(img, v, aspect, options);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not export the crop."))), options.type ?? "image/png", options.quality),
  );
}
