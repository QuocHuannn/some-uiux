/** Pure parts of Avatar Upload: file checks, crop geometry and the square export. No React. */

export type AvatarUploadErrorCode = "type" | "size" | "decode" | "upload";

export interface AvatarUploadError {
  code: AvatarUploadErrorCode;
  message: string;
}

export const DEFAULT_ACCEPT = ["image/png", "image/jpeg", "image/webp"];
export const DEFAULT_MAX_SIZE = 5 * 1024 * 1024;
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

const TYPE_NAME: Record<string, string> = {
  "image/png": "PNG",
  "image/jpeg": "JPG",
  "image/webp": "WebP",
  "image/gif": "GIF",
  "image/avif": "AVIF",
  "image/heic": "HEIC",
  "image/svg+xml": "SVG",
};

/** "PNG, JPG or WebP". */
export function typeList(accept: string[]): string {
  const names = accept.map((t) => TYPE_NAME[t] ?? t.replace(/^image\//, "").toUpperCase());
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}`;
}

/** "5 MB", "12.4 MB", "800 KB". */
export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${Number((bytes / (1024 * 1024)).toFixed(1))} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** The type and size checks that run before an image is decoded. */
export function checkFile(file: { name: string; type: string; size: number }, accept: string[], maxSize: number): AvatarUploadError | null {
  if (!accept.includes(file.type)) {
    const ext = file.name.includes(".") ? file.name.split(".").pop()!.toUpperCase() : "";
    const what = ext ? `${ext} files` : "That file";
    return { code: "type", message: `${what} can't be used as a photo. Choose a ${typeList(accept)} image.` };
  }
  if (file.size > maxSize) {
    return { code: "size", message: `That photo is ${formatBytes(file.size)}. Choose one up to ${formatBytes(maxSize)}.` };
  }
  return null;
}

/** One or two letters from a name: "Lena Okafor" → "LO", "Ravi" → "R". */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  const first = [...parts[0]!][0] ?? "";
  const last = parts.length > 1 ? ([...parts[parts.length - 1]!][0] ?? "") : "";
  return (first + last).toUpperCase();
}

/**
 * Where the photo sits in the crop circle. The circle stays put and the photo moves under it.
 * `x`/`y`: offset of the photo's centre from the circle's centre, in circle diameters. `zoom`: 1 = just covers.
 */
export interface Crop {
  x: number;
  y: number;
  zoom: number;
}

export const CENTRED: Crop = { x: 0, y: 0, zoom: 1 };

/** Photo size at zoom 1, in circle diameters: the short side equals the circle. */
export function coverSize(width: number, height: number): { w: number; h: number } {
  const short = Math.max(1, Math.min(width, height));
  return { w: width / short, h: height / short };
}

/** How far the centre can move each way before the circle shows an edge, in diameters. */
export function panLimits(cover: { w: number; h: number }, zoom: number): { x: number; y: number } {
  return { x: Math.max(0, (cover.w * zoom - 1) / 2), y: Math.max(0, (cover.h * zoom - 1) / 2) };
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Keep the circle covered. */
export function clampCrop(c: Crop, cover: { w: number; h: number }): Crop {
  const zoom = clamp(c.zoom, MIN_ZOOM, MAX_ZOOM);
  const lim = panLimits(cover, zoom);
  return { x: clamp(c.x, -lim.x, lim.x), y: clamp(c.y, -lim.y, lim.y), zoom };
}

/**
 * Zoom to `zoom` around a point `at` (in diameters from the circle's centre) so the part of the photo under it stays
 * put. `at` = {0, 0} zooms around the centre.
 */
export function zoomAround(c: Crop, zoom: number, at: { x: number; y: number }, cover: { w: number; h: number }): Crop {
  const z = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
  const k = z / c.zoom;
  return clampCrop({ x: at.x - (at.x - c.x) * k, y: at.y - (at.y - c.y) * k, zoom: z }, cover);
}

/** CSS transform for a photo box sized to `cover` (in % of the circle) and centred on it with left/top 50%. */
export function photoTransform(c: Crop, cover: { w: number; h: number }): string {
  return `translate(${(-0.5 + c.x / cover.w) * 100}%, ${(-0.5 + c.y / cover.h) * 100}%) scale(${c.zoom})`;
}

/** Draw the circle's square into a canvas of `size` px and encode it. PNG stays PNG; anything else becomes JPEG. */
export function exportCrop(img: CanvasImageSource, natural: { width: number; height: number }, c: Crop, size: number, type: string): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const out = type === "image/png" ? "image/png" : "image/jpeg";
  if (!ctx) return Promise.reject(new Error("This browser can't draw the photo."));
  const cover = coverSize(natural.width, natural.height);
  const dw = cover.w * c.zoom * size;
  const dh = cover.h * c.zoom * size;
  if (out === "image/jpeg") {
    // JPEG has no transparency: a transparent pixel would turn black.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, size, size);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, size / 2 + c.x * size - dw / 2, size / 2 + c.y * size - dh / 2, dw, dh);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("The photo couldn't be prepared. Try another file."))), out, 0.92));
}
