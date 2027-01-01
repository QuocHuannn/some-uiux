/** @registry part-of="prowling-letters" */

/**
 * Letters cut out of paper, from the page's own font. Each letter is painted once, its outline is followed, and the
 * curves become short straight snips, the way scissors go round them. Any letter a font can draw works, marks included.
 */
import type { HeadlineRun } from "@/components/ui/some-uiux/headline-core/headline-canvas";

/** A sheet to draw: made at the size and sharpness of the screen, placed by its own origin. */
interface Cut {
  sheet: HTMLCanvasElement;
  shadow: HTMLCanvasElement;
  /** From the sheet's corner to the letter's left edge on the baseline, in px of the page. */
  ox: number;
  oy: number;
  w: number;
  h: number;
  /** What the letter covers, seen from its origin, in px of the page. */
  ink: { left: number; right: number; top: number; bottom: number };
  outline: Path2D;
  /** Light paper needs a dark edge against what is behind it, dark paper a pale one. */
  light: boolean;
  /** The colour lets something through. */
  thin: boolean;
}

/** One letter, or a word of a script whose letters join. Lengths in px of the host. */
export interface PaperLetter {
  text: string;
  /** Its number in the headline, and that of its word and line. */
  index: number;
  word: number;
  row: number;
  /** The corner of the paper: left edge and baseline. */
  x: number;
  y: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** How crooked it was put down, in radians. */
  tilt: number;
  cut: Cut;
}

/** Scripts that join their letters, or stack them: cut as whole words. */
const JOINED = /[\u0590-\u08ff\u0900-\u0dff\u0e00-\u0eff\u0f00-\u109f\u1780-\u17ff]/;
const PICTURE = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const STRETCH = [[62.5, "extra-condensed"], [75, "condensed"], [87.5, "semi-condensed"], [100, "normal"], [112.5, "semi-expanded"], [125, "expanded"], [150, "extra-expanded"]] as const;
/** The letter is followed at this size, in px. */
const TRACE = 150;

/** The same numbers for the same letter each time. */
function hash(a: number, b: number): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function pen(ctx: CanvasRenderingContext2D, run: HeadlineRun, size: number): void {
  const s = run.style;
  ctx.font = s.font.replace(`${s.size}px`, `${size}px`);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.direction = run.rtl ? "rtl" : "ltr";
  if ("lang" in ctx) (ctx as { lang: string }).lang = s.lang;
  if ("fontVariantCaps" in ctx) ctx.fontVariantCaps = s.caps as CanvasFontVariantCaps;
  if ("fontKerning" in ctx) ctx.fontKerning = s.kerning as CanvasFontKerning;
  if ("fontStretch" in ctx) ctx.fontStretch = STRETCH.reduce((a, b) => (Math.abs(b[0] - s.stretch) < Math.abs(a[0] - s.stretch) ? b : a))[1];
}

type Loop = [number, number][];

/** The edges of what is painted, as closed lines. */
function follow(data: Uint8ClampedArray, w: number, h: number): Loop[] {
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : (data[(y * w + x) * 4 + 3] ?? 0));
  const mix = (a: number, b: number) => (128 - a) / (b - a || 1);
  // Every edge point has one way on. Keys: twice the grid place, plus one for the edges that run down.
  const next = new Map<number, { to: number; x: number; y: number }>();
  const key = (x: number, y: number, down: 0 | 1) => ((y + 1) * (w + 2) + x + 1) * 2 + down;
  for (let y = -1; y < h; y++) {
    for (let x = -1; x < w; x++) {
      const a = at(x, y);
      const b = at(x + 1, y);
      const c = at(x + 1, y + 1);
      const d = at(x, y + 1);
      const kind = (a > 127 ? 8 : 0) | (b > 127 ? 4 : 0) | (c > 127 ? 2 : 0) | (d > 127 ? 1 : 0);
      if (kind === 0 || kind === 15) continue;
      const top = () => ({ k: key(x, y, 0), x: x + mix(a, b), y });
      const right = () => ({ k: key(x + 1, y, 1), x: x + 1, y: y + mix(b, c) });
      const bottom = () => ({ k: key(x, y + 1, 0), x: x + mix(d, c), y: y + 1 });
      const left = () => ({ k: key(x, y, 1), x, y: y + mix(a, d) });
      const go = (from: { k: number; x: number; y: number }, to: { k: number }) => next.set(from.k, { to: to.k, x: from.x, y: from.y });
      // The paper is always on the right hand.
      if (kind === 1) go(bottom(), left());
      else if (kind === 2) go(right(), bottom());
      else if (kind === 3) go(right(), left());
      else if (kind === 4) go(top(), right());
      else if (kind === 5) {
        go(top(), left());
        go(bottom(), right());
      }
      else if (kind === 6) go(top(), bottom());
      else if (kind === 7) go(top(), left());
      else if (kind === 8) go(left(), top());
      else if (kind === 9) go(bottom(), top());
      else if (kind === 10) {
        go(left(), bottom());
        go(right(), top());
      }
      else if (kind === 11) go(right(), top());
      else if (kind === 12) go(left(), right());
      else if (kind === 13) go(bottom(), right());
      else go(left(), bottom());
    }
  }
  const loops: Loop[] = [];
  for (const start of Array.from(next.keys())) {
    const loop: Loop = [];
    let k = start;
    for (let step = next.get(k); step; step = next.get(k)) {
      loop.push([step.x, step.y]);
      next.delete(k);
      k = step.to;
    }
    if (loop.length > 5) loops.push(loop);
  }
  return loops;
}

/** Fewer points, none further from the line than `eps`: a curve turns into a few straight cuts. */
function snip(loop: Loop, eps: number): Loop {
  // Start at the corner furthest from the middle, so that no cut begins in the middle of a straight edge.
  const mx = loop.reduce((n, p) => n + p[0], 0) / loop.length;
  const my = loop.reduce((n, p) => n + p[1], 0) / loop.length;
  let far = 0;
  let best = -1;
  loop.forEach((p, i) => {
    const d = (p[0] - mx) ** 2 + (p[1] - my) ** 2;
    if (d > best) [best, far] = [d, i];
  });
  const pts = [...loop.slice(far), ...loop.slice(0, far)];
  pts.push(pts[0] as [number, number]);
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const todo: [number, number][] = [[0, pts.length - 1]];
  for (let part = todo.pop(); part; part = todo.pop()) {
    const [a, b] = part;
    const [ax, ay] = pts[a] as [number, number];
    const [bx, by] = pts[b] as [number, number];
    const len = Math.hypot(bx - ax, by - ay);
    let at = -1;
    let off = eps;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = pts[i] as [number, number];
      const d = len < 0.5 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len;
      if (d > off) [off, at] = [d, i];
    }
    if (at > 0) {
      keep[at] = 1;
      todo.push([a, at], [at, b]);
    }
  }
  return pts.filter((_, i) => keep[i] && i < pts.length - 1);
}

let bench: CanvasRenderingContext2D | null | undefined;

/** The outline of `text`, in em from its left edge on the baseline. Null where there is nothing to cut. */
function outlineOf(run: HeadlineRun, text: string, width: number): Loop[] | null {
  bench ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!bench) return null;
  const pad = Math.ceil(TRACE * 0.35);
  const w = Math.min(4000, Math.ceil((width / run.style.size) * TRACE) + pad * 2);
  const h = Math.ceil(TRACE * 2.1);
  const base = Math.round(TRACE * 1.35);
  bench.canvas.width = w;
  bench.canvas.height = h;
  pen(bench, run, TRACE);
  bench.fillText(text, pad, base);
  const loops = follow(bench.getImageData(0, 0, w, h).data, w, h);
  // A px is read at its middle.
  return loops.length ? loops.map((loop) => snip(loop, TRACE * 0.0095).map(([x, y]) => [(x + 0.5 - pad) / TRACE, (y + 0.5 - base) / TRACE])) : null;
}

const tones = new Map<string, { light: boolean; thin: boolean }>();

/** How a CSS colour looks, asked of a canvas so that every notation works. */
function tone(color: string): { light: boolean; thin: boolean } {
  let t = tones.get(color);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 1;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    if (!ctx) return { light: false, thin: false };
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0, a = 0] = ctx.getImageData(0, 0, 1, 1).data;
    t = { light: r * 0.3 + g * 0.59 + b * 0.11 > 140, thin: a < 250 };
    if (tones.size > 60) tones.clear();
    tones.set(color, t);
  }
  return t;
}

/** What tells one font from another under the same name: a web font that came late can have the width of its stand-in. */
function shapeOf(run: HeadlineRun, text: string): string {
  bench ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!bench) return "";
  pen(bench, run, TRACE);
  const m = bench.measureText(text);
  return [m.actualBoundingBoxLeft, m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent].map((n) => n.toFixed(1)).join();
}

/** Keeps what has been cut, so that a resize or a second headline cuts nothing twice. */
const outlines = new Map<string, Loop[] | null>();

function cutLetter(run: HeadlineRun, text: string, width: number, scale: number, color: string, seed: number): Cut | null {
  const size = run.style.size;
  const key = [run.style.font.replace(`${size}px`, ""), run.style.caps, run.style.stretch, run.style.lang, run.rtl, text, (width / size).toFixed(2), shapeOf(run, text)].join("|");
  const picture = PICTURE.test(text);
  let loops = outlines.get(key);
  if (loops === undefined) {
    loops = outlineOf(run, text, width);
    if (outlines.size > 600) outlines.clear();
    outlines.set(key, loops);
  }
  if (!loops) return null;
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  const path = new Path2D();
  loops.forEach((loop, l) =>
    loop.forEach(([x, y], i) => {
      // A hand is never quite on the line.
      const px = (x + (hash(seed + l * 7, i) - 0.5) * 0.007) * size;
      const py = (y + (hash(seed + l * 7, i + 99) - 0.5) * 0.007) * size;
      left = Math.min(left, px);
      right = Math.max(right, px);
      top = Math.min(top, py);
      bottom = Math.max(bottom, py);
      if (i) path.lineTo(px, py);
      else path.moveTo(px, py);
      if (i === loop.length - 1) path.closePath();
    }),
  );
  const pad = 2 + size * 0.02;
  const ox = pad - left;
  const oy = pad - top;
  const w = right - left + pad * 2;
  const h = bottom - top + pad * 2;
  const make = (paint: (ctx: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.ceil(w * scale));
    cv.height = Math.max(1, Math.ceil(h * scale));
    const ctx = cv.getContext("2d");
    if (ctx) {
      ctx.setTransform(scale, 0, 0, scale, ox * scale, oy * scale);
      paint(ctx);
    }
    return cv;
  };
  const shadow = make((ctx) => {
    ctx.fillStyle = "#000";
    ctx.fill(path, "evenodd");
  });
  const sheet = make((ctx) => {
    if (picture) {
      pen(ctx, run, size);
      ctx.fillText(text, 0, 0);
      return;
    }
    ctx.fillStyle = color;
    ctx.fill(path, "evenodd");
    ctx.save();
    ctx.clip(path, "evenodd");
    // Folded once and smoothed out again: the two halves catch the light a little differently.
    const lean = (hash(seed, 5) - 0.5) * 0.7;
    const mid = left + (right - left) * (0.3 + hash(seed, 6) * 0.4);
    const half = (bottom - top) * lean;
    ctx.beginPath();
    ctx.moveTo(mid + half, top - 2);
    ctx.lineTo(right + size, top - 2);
    ctx.lineTo(right + size, bottom + 2);
    ctx.lineTo(mid - half, bottom + 2);
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = "#808080";
    ctx.fill();
    // The thickness of the sheet: a lit edge above left, a shaded one below right.
    ctx.lineWidth = Math.max(1, size * 0.018);
    ctx.lineJoin = "miter";
    const edge = Math.max(0.5, size * 0.006);
    for (const [dx, dy, ink, alpha] of [[-edge, -edge, "#000", 0.3], [edge, edge, "#fff", 0.28]] as const) {
      ctx.save();
      // Only the ring between the letter and the same letter moved a little.
      const ring = new Path2D();
      ring.rect(left - size, top - size, right - left + size * 2, bottom - top + size * 2);
      ring.addPath(path, { e: dx, f: dy });
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ink;
      ctx.fill(ring, "evenodd");
      ctx.restore();
    }
    ctx.restore();
  });
  return { sheet, shadow, ox, oy, w, h, ink: { left, right, top, bottom }, outline: path, ...tone(picture ? "#888" : color) };
}

/** Cuts a measured headline. `color` paints every letter; without it each keeps the colour of its text. */
export function cutHeadline(runs: readonly HeadlineRun[], scale: number, color: string | null): PaperLetter[] {
  const out: PaperLetter[] = [];
  const rows: number[] = [];
  runs.forEach((run, word) => {
    let row = rows.findIndex((y) => Math.abs(y - run.baseline) < run.style.size * 0.5);
    if (row < 0) row = rows.push(run.baseline) - 1;
    const whole = JOINED.test(run.text);
    const parts = whole ? [{ text: run.text, x: run.x, width: run.width }] : run.letters;
    for (const part of parts) {
      const index = out.length;
      const seed = index * 3.7 + part.text.charCodeAt(0);
      const cut = cutLetter(run, part.text, part.width, scale, color ?? run.style.color, seed);
      if (!cut) continue;
      const small = cut.ink.right - cut.ink.left < run.style.size * 0.2 && cut.ink.bottom - cut.ink.top < run.style.size * 0.3;
      const x = part.x;
      const y = run.baseline;
      out.push({ text: part.text, index, word, row, x, y, left: x + cut.ink.left, right: x + cut.ink.right, top: y + cut.ink.top, bottom: y + cut.ink.bottom, tilt: small || whole ? 0 : (hash(seed, 11) - 0.5) * 0.05, cut });
    }
  });
  // Lines are counted from the top, also where the text order is another.
  const order = rows.map((_, i) => i).sort((a, b) => (rows[a] ?? 0) - (rows[b] ?? 0));
  for (const l of out) l.row = order.indexOf(l.row);
  return out;
}

/** A place where one can look through between the paper: its middle and how far it is clear around it, in px. */
export interface Peephole {
  x: number;
  y: number;
  r: number;
  row: number;
}

/** Finds gaps and counters big enough for an eye of radius `eye`. */
export function findPeepholes(letters: readonly PaperLetter[], width: number, height: number, size: number, eye: number): Peephole[] {
  const k = Math.min(1, 28 / size);
  const cv = document.createElement("canvas");
  const w = (cv.width = Math.max(1, Math.ceil(width * k)));
  const h = (cv.height = Math.max(1, Math.ceil(height * k)));
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  for (const l of letters) ctx.drawImage(l.cut.shadow, (l.x - l.cut.ox) * k, (l.y - l.cut.oy) * k, l.cut.w * k, l.cut.h * k);
  const { data } = ctx.getImageData(0, 0, w, h);
  const open = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && (data[(y * w + x) * 4 + 3] ?? 0) < 70;
  const rows = new Map<number, { left: number; right: number; base: number }>();
  for (const l of letters) {
    const r = rows.get(l.row);
    if (r) [r.left, r.right] = [Math.min(r.left, l.left), Math.max(r.right, l.right)];
    else rows.set(l.row, { left: l.left, right: l.right, base: l.y });
  }
  const found: Peephole[] = [];
  const need = eye * k;
  for (const [row, r] of rows) {
    for (let y = Math.round((r.base - size * 0.6) * k); y <= (r.base - size * 0.14) * k; y++) {
      for (let x = Math.ceil(r.left * k); x <= r.right * k; x++) {
        if (!open(x, y)) continue;
        let clear = size * 0.3 * k;
        for (let a = 0; a < 16 && clear >= need; a++) {
          const dx = Math.cos((a * Math.PI) / 8);
          const dy = Math.sin((a * Math.PI) / 8);
          let d = 0.5;
          while (d < clear && open(Math.round(x + dx * d), Math.round(y + dy * d))) d += 0.5;
          clear = Math.min(clear, d);
        }
        if (clear >= need) found.push({ x: x / k, y: y / k, r: clear / k, row });
      }
    }
  }
  // The roomiest of each neighbourhood.
  found.sort((a, b) => b.r - a.r);
  const out: Peephole[] = [];
  for (const f of found) if (out.length < 60 && out.every((o) => Math.hypot(o.x - f.x, o.y - f.y) > size * 0.18)) out.push(f);
  return out;
}
