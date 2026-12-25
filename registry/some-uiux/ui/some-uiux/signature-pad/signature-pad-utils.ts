/** CSS pixels from the pad's top-left corner, and the ink diameter there. */
export type SignaturePoint = [x: number, y: number, size: number];

export interface SignatureStroke {
  points: SignaturePoint[];
  /** Recorded only when the pad has a `color`; otherwise the ink follows the text colour. */
  color?: string;
}

/** What was signed: drawn strokes, or a typed name. */
export type Signature = { strokes: SignatureStroke[] } | { text: string };

export interface SignatureExportOptions {
  /** Space kept around the ink. Default 8. */
  padding?: number;
  /** Ink for strokes with no colour of their own, and for typed names. Default black: exports usually land on paper. */
  color?: string;
  /** A fill behind the ink. Default none (transparent), white for JPEG. */
  background?: string;
  /** Raster only: pixels per CSS pixel. Default 2. */
  scale?: number;
  /** Raster only. Default "image/png". */
  type?: "image/png" | "image/jpeg" | "image/webp";
  quality?: number;
}

// Adapted from keenthemes/reui (MIT, © 2025 Keenthemes Inc) registry-reui/bases/radix/reui/signature-pad.tsx @067aa0d.
// Pure geometry and export helpers for SignaturePad: variable-width stroke outlines, ink bounds, SVG and PNG export.

/** Fonts for a typed name: handwriting faces most systems ship, then the generic cursive family. */
export const SCRIPT_FONT = '"Segoe Script", "Bradley Hand", "Snell Roundhand", "Brush Script MT", "URW Chancery L", cursive';
/** Size of a typed name in exports, in CSS px. */
export const TYPED_SIZE = 40;

const round = (v: number) => Math.round(v * 100) / 100;
const pair = (x: number, y: number) => `${round(x)} ${round(y)}`;

/* Past ~100 degrees the averaged tangent flips and the outline pinches, so a stroke is split there and each piece
   gets its own round caps. */
const CORNER_COS = -0.17;

function circlePath(x: number, y: number, r: number) {
  const radius = round(Math.max(r, 0.25));
  return `M${pair(x - radius, y)}a${radius} ${radius} 0 1 0 ${round(radius * 2)} 0a${radius} ${radius} 0 1 0 ${round(-radius * 2)} 0Z`;
}

/**
 * One filled outline: the left offset forward, a round cap, the right offset back, a round cap. Every arc sweeps the
 * same way as the outline, so overlapping pieces and self-crossing loops add up under the nonzero fill.
 */
function outlinePath(points: SignaturePoint[], from: number, to: number) {
  const [startX, startY, startSize] = points[from]!;
  if (from === to) return circlePath(startX, startY, startSize / 2);
  const left: [number, number][] = [];
  const right: [number, number][] = [];
  let nx = 0;
  let ny = 1;
  for (let i = from; i <= to; i++) {
    const [ax, ay] = points[Math.max(i - 1, from)]!;
    const [bx, by] = points[Math.min(i + 1, to)]!;
    const length = Math.hypot(bx - ax, by - ay);
    if (length > 1e-6) {
      nx = -(by - ay) / length;
      ny = (bx - ax) / length;
    }
    const [x, y, size] = points[i]!;
    const r = size / 2;
    left.push([x + nx * r, y + ny * r]);
    right.push([x - nx * r, y - ny * r]);
  }
  const last = left.length - 1;
  const endR = round(points[to]![2] / 2);
  const startR = round(startSize / 2);
  let d = `M${pair(...left[0]!)}`;
  for (let i = 1; i < last; i++) {
    const [x, y] = left[i]!;
    d += `Q${pair(x, y)} ${pair((x + left[i + 1]![0]) / 2, (y + left[i + 1]![1]) / 2)}`;
  }
  d += `L${pair(...left[last]!)}A${endR} ${endR} 0 0 0 ${pair(...right[last]!)}`;
  for (let i = last - 1; i > 0; i--) {
    const [x, y] = right[i]!;
    d += `Q${pair(x, y)} ${pair((x + right[i - 1]![0]) / 2, (y + right[i - 1]![1]) / 2)}`;
  }
  return `${d}L${pair(...right[0]!)}A${startR} ${startR} 0 0 0 ${pair(...left[0]!)}Z`;
}

function isCorner(a: SignaturePoint, b: SignaturePoint, c: SignaturePoint) {
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const vx = c[0] - b[0];
  const vy = c[1] - b[1];
  const lengths = Math.hypot(ux, uy) * Math.hypot(vx, vy);
  return lengths > 0 && (ux * vx + uy * vy) / lengths < CORNER_COS;
}

/** SVG path data of one stroke's filled outline, shared by the pad and every export. */
export function strokePath(points: SignaturePoint[]) {
  if (points.length === 0) return "";
  let d = "";
  let start = 0;
  for (let i = 1; i < points.length - 1; i++) {
    if (isCorner(points[i - 1]!, points[i]!, points[i + 1]!)) {
      d += outlinePath(points, start, i);
      start = i;
    }
  }
  return d + outlinePath(points, start, points.length - 1);
}

/** The ink's bounding box, stroke width included, or null when there is no ink. */
export function inkBounds(strokes: SignatureStroke[]) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const s of strokes) {
    for (const [x, y, size] of s.points) {
      const r = size / 2;
      minX = Math.min(minX, x - r);
      minY = Math.min(minY, y - r);
      maxX = Math.max(maxX, x + r);
      maxY = Math.max(maxY, y + r);
    }
  }
  return minX === Infinity ? null : { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function isSignatureEmpty(sig: Signature) {
  return "text" in sig ? sig.text.trim() === "" : sig.strokes.length === 0;
}

/** Width of a typed name at the export size. Browser only (it measures with a canvas). */
function measureText(text: string) {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return text.length * TYPED_SIZE * 0.5;
  ctx.font = `${TYPED_SIZE}px ${SCRIPT_FONT}`;
  return ctx.measureText(text).width;
}

/** The frame an export covers: the ink plus padding, edges rounded outward so nothing is cut. */
function frameOf(sig: Signature, padding: number) {
  if ("text" in sig) {
    const w = Math.ceil(measureText(sig.text.trim()));
    return { x: 0, y: 0, width: w + padding * 2, height: Math.ceil(TYPED_SIZE * 1.5) + padding * 2 };
  }
  const b = inkBounds(sig.strokes);
  if (!b) return { x: 0, y: 0, width: 1, height: 1 };
  const x = Math.floor(b.x - padding);
  const y = Math.floor(b.y - padding);
  return { x, y, width: Math.ceil(b.x + b.width + padding) - x, height: Math.ceil(b.y + b.height + padding) - y };
}

const escapeXml = (v: string) => v.replace(/[&"<>']/g, (c) => `&#${c.charCodeAt(0)};`);

/** A standalone SVG document, cropped to the ink. An empty signature gives "". */
export function signatureToSVG(sig: Signature, options: SignatureExportOptions = {}) {
  if (isSignatureEmpty(sig)) return "";
  const { padding = 8, color = "#000000", background } = options;
  const { x, y, width, height } = frameOf(sig, padding);
  const bg = background ? `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${escapeXml(background)}"/>` : "";
  const ink =
    "text" in sig
      ? `<text x="${padding}" y="${padding + TYPED_SIZE * 1.1}" font-family="${escapeXml(SCRIPT_FONT)}" font-size="${TYPED_SIZE}" fill="${escapeXml(color)}">${escapeXml(sig.text.trim())}</text>`
      : sig.strokes
          .map((s) => {
            const d = strokePath(s.points);
            return d ? `<path d="${d}" fill="${escapeXml(s.color ?? color)}"/>` : "";
          })
          .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" width="${width}" height="${height}">${bg}${ink}</svg>`;
}

/** The signature drawn on a canvas, cropped to the ink. Browser only. */
export function signatureToCanvas(sig: Signature, options: SignatureExportOptions = {}) {
  const { padding = 8, color = "#000000", scale = 2 } = options;
  const { x, y, width, height } = frameOf(sig, padding);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.scale(scale, scale);
  ctx.translate(-x, -y);
  // JPEG has no alpha, so transparent pixels would turn black.
  const background = options.background ?? (options.type === "image/jpeg" ? "#ffffff" : "");
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(x, y, width, height);
  }
  if ("text" in sig) {
    ctx.fillStyle = color;
    ctx.font = `${TYPED_SIZE}px ${SCRIPT_FONT}`;
    ctx.fillText(sig.text.trim(), padding, padding + TYPED_SIZE * 1.1);
    return canvas;
  }
  for (const s of sig.strokes) {
    const d = strokePath(s.points);
    if (!d) continue;
    ctx.fillStyle = s.color ?? color;
    ctx.fill(new Path2D(d));
  }
  return canvas;
}

/** A PNG (or `type`) data URL; "" for an empty signature. Browser only: call it from a handler or an effect. */
export function signatureToDataURL(sig: Signature, options: SignatureExportOptions = {}) {
  if (isSignatureEmpty(sig)) return "";
  return signatureToCanvas(sig, options).toDataURL(options.type ?? "image/png", options.quality);
}

/** For uploads: a Blob skips the base64 overhead of a data URL. Null for an empty signature. Browser only. */
export function signatureToBlob(sig: Signature, options: SignatureExportOptions = {}) {
  if (isSignatureEmpty(sig)) return Promise.resolve(null);
  return new Promise<Blob | null>((resolve) => signatureToCanvas(sig, options).toBlob(resolve, options.type ?? "image/png", options.quality));
}

/** Structural, not identity: a form store may hand back a deep copy of the value, which must keep the undo history. */
export function sameStrokes(a: SignatureStroke[], b: SignatureStroke[]) {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  return a.every((s, i) => {
    const o = b[i]!;
    if (s === o) return true;
    const last = s.points.length - 1;
    return s.color === o.color && s.points.length === o.points.length && (last < 0 || (s.points[0]!.join() === o.points[0]!.join() && s.points[last]!.join() === o.points[last]!.join()));
  });
}
