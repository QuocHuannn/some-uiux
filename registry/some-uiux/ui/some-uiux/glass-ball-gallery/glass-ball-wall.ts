/** @registry part-of="glass-ball-gallery" */
/** Where every picture hangs on the wall, and the sheet that holds the pictures the ball can see now. */
import { GAP, LONG, ROW, SEEN, SHEET, SHIFT, WIDE } from "./glass-ball-shader";

const mod = (n: number, m: number) => ((n % m) + m) % m;

export interface Card {
  /** Its middle on the wall, and its width. A card is 1 high. */
  x: number;
  y: number;
  w: number;
  /** Which picture it shows. */
  item: number;
}

// Adapted from aashutoshgupta15/odd.pixels (MIT, Copyright (c) 2026 Aashutosh Gupta) components/ui/peek-ball.tsx at f353814.
// Rewritten for some-uiux: a wall for any number of pictures, loaded as the ball comes near them.

let known = { count: 0, rows: 0 };
/** How many rows further down the list the next block of a row goes on: about half the list, so nothing hangs beside itself. */
function leap(count: number): number {
  if (known.count === count) return known.rows;
  let rows = 1;
  let most = -1;
  for (let r = 1; r <= Math.min(count, 200); r++) {
    const d = mod(3 * r - 1, count);
    const far = Math.min(d, count - d);
    if (far > most) [rows, most] = [r, far];
  }
  known = { count, rows };
  return rows;
}

/** The card at row `j`, block `c`, place `k` (0 to 2). */
function cardAt(c: number, j: number, k: number, count: number): Card {
  const kind = mod(j, 3);
  const wide = WIDE[kind]!;
  let left = SHIFT[kind]! + c * LONG;
  for (let i = 0; i < k; i++) left += wide[i]! + GAP;
  return { x: left + wide[k]! / 2, y: (j + 0.5) * ROW, w: wide[k]!, item: mod(3 * (j + leap(count) * c) + k, count) };
}

/** The card nearest to a place. */
export function nearest(x: number, y: number, count: number): Card {
  let best: Card | null = null;
  let least = Infinity;
  const row = Math.floor(y / ROW);
  const block = Math.floor(x / LONG);
  for (let j = row - 1; j <= row + 1; j++)
    for (let c = block - 1; c <= block + 1; c++)
      for (let k = 0; k < 3; k++) {
        const card = cardAt(c, j, k, count);
        const far = Math.hypot(Math.max(Math.abs(x - card.x) - card.w / 2 + 0.5, 0), y - card.y) + Math.abs(x - card.x) * 0.01;
        if (far < least) [best, least] = [card, far];
      }
  return best!;
}

/** The copy of a picture nearest to a place. */
export function cardOf(item: number, x: number, y: number, count: number): Card {
  let best: Card | null = null;
  let least = Infinity;
  const row = Math.floor(y / ROW);
  const block = Math.floor(x / LONG);
  for (let c = block - 1; c <= block + 1; c++)
    for (let k = 0; k < 3; k++)
      // The rows where 3(j + leap · c) + k gives this picture: every `count` rows at most.
      for (let turn = 0; turn < 3; turn++) {
        const rest = item - k + turn * count;
        if (rest % 3) continue;
        const first = rest / 3 - leap(count) * c;
        for (const j of [first + count * Math.round((row - first) / count), first + count * (Math.round((row - first) / count) - 1), first + count * (Math.round((row - first) / count) + 1)]) {
          const card = cardAt(c, j, k, count);
          const far = Math.hypot(card.x - x, card.y - y);
          if (far < least) [best, least] = [card, far];
        }
      }
  return best ?? nearest(x, y, count);
}

/** How far the ball sees, in cards. */
const SIGHT = 2.05;
/** Pictures on their way at once. The one in the middle never waits. */
const ASKED = 12;

export class PictureSheet {
  readonly canvas = document.createElement("canvas");
  private cell = document.createElement("canvas");
  private page: CanvasRenderingContext2D | null;
  private pen: CanvasRenderingContext2D | null;
  /** The picture in each place, and when it got there. */
  private places: { item: number; since: number; used: number }[] = [];
  private asked = new Map<number, HTMLImageElement>();
  private gone = false;
  /** The mean colour of a picture, for the light around the ball. */
  readonly light = new Map<number, [number, number, number]>();
  readonly failed = new Set<number>();

  /**
   * `onPlace` gets the new cell and where it goes on the sheet, `onNews` the pictures that did not load. The pictures
   * that `before` holds and this list still has are taken over.
   */
  constructor(
    private images: readonly { id: string; src: string }[],
    private onPlace: (cell: HTMLCanvasElement, x: number, y: number) => void,
    private onNews: (failed: ReadonlySet<number>) => void,
    before?: PictureSheet | null,
  ) {
    this.canvas.width = SHEET.cols * SHEET.w;
    this.canvas.height = SHEET.rows * SHEET.h;
    this.cell.width = SHEET.w;
    this.cell.height = SHEET.h;
    this.page = this.canvas.getContext("2d");
    this.pen = this.cell.getContext("2d", { willReadFrequently: true });
    if (!before) return;
    const at = new Map(images.map((image, i) => [`${image.id} ${image.src}`, i]));
    const moved = (i: number) => at.get(`${before.images[i]?.id} ${before.images[i]?.src}`) ?? -1;
    this.page?.drawImage(before.canvas, 0, 0);
    this.places = before.places.map((p) => ({ ...p, item: moved(p.item), used: moved(p.item) < 0 ? 0 : p.used }));
    before.light.forEach((v, i) => this.light.set(moved(i), v));
    before.failed.forEach((i) => this.failed.add(moved(i)));
  }

  /** The cards the shader needs around a place, and a request for the pictures that are not there yet. */
  around(x: number, y: number, now: number, still: boolean): { u_first: number[]; u_cards: number[][]; fading: boolean } {
    const count = this.images.length;
    const row = Math.floor((y - SIGHT) / ROW);
    const block = Math.floor((x - SIGHT - SHIFT[2]) / LONG);
    const out: number[][] = [];
    let fading = false;
    const wanted: Card[] = [];
    for (let j = row; j < row + SEEN.rows; j++)
      for (let c = block; c < block + SEEN.cols / 3; c++)
        for (let k = 0; k < 3; k++) {
          const card = cardAt(c, j, k, count);
          const seen = Math.abs(card.x - x) - card.w / 2 < SIGHT && Math.abs(card.y - y) - 0.5 < SIGHT;
          const at = this.places.findIndex((p) => p.item === card.item);
          const place = this.places[at];
          if (seen) {
            if (place) place.used = now;
            else wanted.push(card);
          }
          const part = place ? (still ? 1 : Math.min(1, (now - place.since) / 260)) : 0;
          if (part > 0 && part < 1 && seen) fading = true;
          out.push([Math.max(0, at), place ? Math.max(0.001, part) : 0]);
        }
    // The one in the middle first.
    wanted.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    // A slow picture that has rolled out of sight makes room for the ones in sight.
    if (this.asked.size >= ASKED)
      for (const [item, img] of this.asked) {
        if (wanted.some((card) => card.item === item)) continue;
        this.asked.delete(item);
        img.src = "";
      }
    wanted.forEach((card, i) => this.load(card.item, now, i ? ASKED : Infinity));
    return { u_first: [row, block], u_cards: out, fading };
  }

  private load(item: number, now: number, most: number) {
    if (this.asked.has(item) || this.asked.size >= most) return;
    const image = this.images[item];
    if (!image) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    this.asked.set(item, img);
    const done = (ok: boolean) => {
      if (this.gone || this.asked.get(item) !== img) return;
      this.asked.delete(item);
      if (ok) this.failed.delete(item);
      else this.failed.add(item);
      this.put(item, ok ? img : null, now);
      this.onNews(this.failed);
    };
    if (this.failed.has(item)) return done(false);
    // Decoded before it is drawn, so a large picture does not hold up a frame.
    const ready = () => done(img.naturalWidth > 0);
    img.onload = () => void img.decode().then(ready, ready);
    img.onerror = () => done(false);
    img.src = image.src;
  }

  private put(item: number, img: HTMLImageElement | null, asked: number) {
    const { pen, page, cell } = this;
    if (!pen || !page) return;
    const { w, h } = SHEET;
    pen.clearRect(0, 0, w, h);
    if (img) {
      const fit = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const [iw, ih] = [img.naturalWidth * fit, img.naturalHeight * fit];
      pen.imageSmoothingQuality = "high";
      pen.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
      if (!this.light.has(item)) {
        const { data } = pen.getImageData(0, 0, w, h);
        const sum = [0, 0, 0];
        let n = 0;
        // Colourful points count for more, so the light is not grey.
        for (let i = 0; i < data.length; i += 4 * 97) {
          const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
          const much = 8 + Math.max(r, g, b) - Math.min(r, g, b);
          sum[0]! += r * much;
          sum[1]! += g * much;
          sum[2]! += b * much;
          n += much;
        }
        this.light.set(item, sum.map((v) => v / n / 255) as [number, number, number]);
      }
    } else {
      // Not there: a drawn frame, crossed out. The words for it are under the ball.
      pen.strokeStyle = "rgb(128 128 128)";
      pen.lineWidth = 9;
      pen.lineJoin = pen.lineCap = "round";
      pen.beginPath();
      pen.roundRect?.(w / 2 - 80, h / 2 - 58, 160, 116, 20);
      pen.moveTo(w / 2 - 72, h / 2 + 34);
      pen.lineTo(w / 2 - 26, h / 2 - 12);
      pen.lineTo(w / 2 + 40, h / 2 + 52);
      pen.moveTo(w / 2 - 108, h / 2 + 84);
      pen.lineTo(w / 2 + 108, h / 2 - 84);
      pen.stroke();
    }
    let at = this.places.length < SHEET.cols * SHEET.rows ? this.places.length : 0;
    // Full: the place that has been out of sight the longest.
    if (at === 0 && this.places.length) this.places.forEach((p, i) => p.used < this.places[at]!.used && (at = i));
    const now = performance.now();
    this.places[at] = { item, since: now, used: Math.max(asked, now) };
    const [x, y] = [(at % SHEET.cols) * w, Math.floor(at / SHEET.cols) * h];
    page.clearRect(x, y, w, h);
    page.drawImage(cell, x, y);
    this.onPlace(cell, x, y);
  }

  dispose() {
    this.gone = true;
    for (const img of this.asked.values()) img.onload = img.onerror = null;
    this.asked.clear();
  }
}
