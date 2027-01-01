/** @registry part-of="cross-stitch" */
/**
 * The cloth as a machine without React: which half stitches are in, which are on their way in or out, who holds the
 * needle, and the three canvases. Cloth and finished stitches are painted once; a change repaints only the cells it
 * touches, and the needle has a small canvas of its own that moves with it. The frame loop runs while something moves.
 */
import { freeSpot, sewingOrder, type Chart, type HalfStitch } from "./stitch-pattern";
import { drawCloth, drawGlint, drawLeg, drawNeedle, drawThread, legEnds, needleEye, VARIANTS, type Layout, type Leg, type Point, type Rgb } from "./thread-art";

export interface StitchSetup {
  chart: Chart;
  colors: readonly Rgb[];
  cloth: Rgb;
  /** Cells of bare cloth around the picture. */
  margin: number;
  fray: boolean;
  /** How much of the picture is sewn at rest, 0 to 1. */
  progress: number;
  /** Seconds the whole picture takes. */
  seconds: number;
  /** Seconds until what was unpicked is sewn again; 0 for never. */
  mend: number;
  /** No movement: changes show at once. */
  still: boolean;
}

export interface StitchHooks {
  /** The whole picture is being sewn or taken out. */
  onBusy: (busy: boolean) => void;
  /** Whole crosses that are in, whenever that changes. */
  onSewn: (sewn: number, total: number) => void;
}

/** The whole picture; a change the page made; or what a hand took out, which waits when the hand comes back. */
type JobKind = "whole" | "change" | "mend";

interface Job {
  legs: HalfStitch[] | Int32Array;
  at: number;
  /** Half stitches a second at full speed, and over how many it gets there and slows down again. */
  peak: number;
  ramp: number;
  want: 0 | 1;
  kind: JobKind;
  next?: () => Job | null;
}

interface Knot extends Point {
  px: number;
  py: number;
}

const KNOTS = 16;
/** The most pixels one canvas may have: about 24 MB. */
const MAX_PIXELS = 6_000_000;
const MAX_ATLAS = 6_000_000;
/** Under this many pixels a cell is a dot: it is painted whole, without the edges its neighbours reach into it. */
const SMALL = 4;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const near = (v: number, to: number, rate: number, dt: number) => to + (v - to) * Math.exp(-rate * dt);

export class StitchEngine {
  private s: StitchSetup | null = null;
  private order: Int32Array = new Int32Array(0);
  /** Place of a half stitch in the order of sewing, -1 for bare cloth. */
  private rank: Int32Array = new Int32Array(0);
  /** How far each half stitch is pulled through, and where it is going. */
  private g: Float32Array = new Float32Array(0);
  private t: Uint8Array = new Uint8Array(0);
  private moving = new Set<HalfStitch>();
  private dirty = new Set<number>();
  private job: Job | null = null;
  private started = false;
  /** How it was told to start, which may come before there is anything to sew. */
  private begin: { atOnce: boolean } | null = null;
  private busy = false;
  private told = -1;
  private tellAt = 0;

  private lay: Layout & { k: number } = { W: 0, H: 0, px: 0, ox: 0, oy: 0, fray: 0, k: 1 };
  private atlas: HTMLCanvasElement | null = null;
  private atlasOf: { px: number; colors: readonly Rgb[] } | null = null;
  private atlasCols = 1;
  private variants = VARIANTS;
  /** How far a stitch may reach out of its cell, in whole pixels. */
  private get pad() {
    return Math.ceil(this.lay.px * 0.34);
  }

  private hand: Point | null = null;
  private held: Uint8Array | null = null;
  private finger: 0 | 1 | null = null;
  private cursor: { x: number; y: number } | null = null;
  private tip: Point = { x: 0, y: 0 };
  private speed: Point = { x: 0, y: 0 };
  private park: Point = { x: 0, y: 0 };
  private rope: Knot[] = [];
  private hole: Point | null = null;
  private holeFor = 0;
  /** Where the eye was, and for how long it has been there. */
  private eye: Point = { x: 0, y: 0 };
  private calm = 0;
  private lift = 0;
  private shine = 0;
  private thread = 0;
  private atRest = true;
  /** Top left corner of the needle's canvas. */
  private topAt: Point = { x: 0, y: 0 };

  private raf = 0;
  private last = 0;
  private seen = false;
  private gone = false;
  private timer = 0;

  constructor(
    private readonly cloth: HTMLCanvasElement,
    private readonly sheet: HTMLCanvasElement,
    private readonly top: HTMLCanvasElement,
    private readonly hooks: StitchHooks,
  ) {
    for (const cv of [cloth, sheet, top]) cv.addEventListener("contextrestored", this.restore);
  }

  /* ── What is sewn ── */

  configure(next: StitchSetup) {
    const was = this.s;
    this.s = next;
    const { chart } = next;
    const fresh = !was || was.chart !== chart;
    if (fresh) {
      const g = new Float32Array(chart.cells.length * 2);
      const t = new Uint8Array(chart.cells.length * 2);
      const same = was && was.chart.cols === chart.cols && was.chart.rows === chart.rows;
      if (same) {
        // What is in and has the same colour stays in; the rest is for the needle.
        const color = (c: Chart, i: number) => c.threads[c.cells[i] ?? -1]?.color;
        for (let i = 0; i < chart.cells.length; i++) {
          if ((chart.cells[i] ?? -1) < 0 || color(was.chart, i) !== color(chart, i)) continue;
          g[i * 2] = this.g[i * 2] ?? 0;
          g[i * 2 + 1] = this.g[i * 2 + 1] ?? 0;
        }
      }
      const had = this.order.length > 0;
      const showing = this.showing();
      this.order = sewingOrder(chart);
      this.rank = new Int32Array(chart.cells.length * 2).fill(-1);
      this.order.forEach((leg, i) => (this.rank[leg] = i));
      this.g = g;
      this.t = t;
      this.moving.clear();
      this.job = null;
      this.held = null;
      this.thread = 0;
      if (this.cursor) this.cursor = { x: Math.min(this.cursor.x, chart.cols - 1), y: Math.min(this.cursor.y, chart.rows - 1) };
      if (this.started) {
        // The first picture to arrive sews itself in, however late it comes.
        if (!had && this.order.length && !next.still && !this.begin?.atOnce) this.toGoal("whole");
        else if (same && !next.still) this.toGoal(showing ? "whole" : "change");
        else this.fill();
      }
      if (!this.showing()) this.say(false);
      if (!same) this.hand = null;
      if (this.lay.W) this.layOut(!same);
    } else {
      if (was.cloth !== next.cloth || was.colors !== next.colors || was.margin !== next.margin || was.fray !== next.fray) this.layOut(was.margin !== next.margin);
      if (was.progress !== next.progress && this.started) this.toGoal(this.showing() ? "whole" : "change");
    }
    if (next.still && !was?.still) {
      this.job = null;
      this.say(false);
      if (this.started) this.fill();
      this.repaint();
      this.settle();
    }
    if (!fresh && was.mend !== next.mend) this.waitToMend();
    if (this.begin && !this.started) this.start(this.begin.atOnce);
    this.tell();
    this.wake();
  }

  /** The half stitches that belong in at rest. */
  private get goal() {
    return Math.round((this.order.length / 2) * clamp(this.s?.progress ?? 1, 0, 1)) * 2;
  }
  private wanted(leg: HalfStitch) {
    const r = this.rank[leg] ?? -1;
    return r >= 0 && r < this.goal;
  }

  /** Everything that belongs in is in, at once. */
  private fill() {
    for (const leg of this.order) this.g[leg] = this.t[leg] = this.wanted(leg) ? 1 : 0;
    // The needle rests with the thread it used last.
    this.thread = this.s?.chart.cells[(this.order[this.goal - 1] ?? 0) >> 1] ?? 0;
    this.moving.clear();
    this.job = null;
  }

  /** Sews what is missing and takes out what is too much. */
  private toGoal(kind: JobKind) {
    const s = this.s;
    if (!s) return;
    window.clearTimeout(this.timer);
    // A press that is still on belongs to the picture as it was.
    this.held = null;
    if (s.still) {
      this.fill();
      this.repaint();
      this.settle();
      this.tell();
      return;
    }
    const open: HalfStitch[] = [];
    const extra: HalfStitch[] = [];
    for (const leg of this.order) {
      // One that is still in, but on its way out by hand, counts as out; and the other way round.
      if (this.wanted(leg)) {
        if ((this.g[leg] ?? 0) < 1 || !this.t[leg]) open.push(leg);
      } else if ((this.g[leg] ?? 0) > 0 || this.t[leg]) extra.push(leg);
    }
    const sew = open.length ? this.makeJob(open, 1, kind === "whole" ? this.showFor(open.length) : clamp(open.length * 0.045, 0.25, 2.6), kind) : null;
    this.job = extra.length ? { ...this.makeJob(extra.reverse(), 0, clamp(extra.length * 0.02, 0.2, 0.8), kind), next: () => sew } : sew;
    this.say(kind === "whole" && this.job !== null);
    this.wake();
  }

  /** Seconds the show takes for so many half stitches: a part takes its share, and a few are not drawn out. */
  private showFor(legs: number) {
    return Math.min(clamp(this.s?.seconds ?? 6, 0.3, 60) * clamp(legs / Math.max(1, this.goal), 0.2, 1), 0.4 + legs * 0.05);
  }

  private makeJob(legs: HalfStitch[], want: 0 | 1, seconds: number, kind: JobKind): Job {
    // It starts and ends stitch by stitch and is quick in between: the ramps take a little over half the time.
    const ramp = Math.max(1, legs.length * 0.12);
    return { legs, at: 0, peak: (legs.length * 1.72) / seconds, ramp, want, kind };
  }

  /** Sews the picture in. Called once, when it is first seen; `at once` for no show. */
  start(atOnce: boolean) {
    this.begin ??= { atOnce };
    if (this.started || !this.s) return;
    this.started = true;
    if (atOnce || this.s.still) {
      this.fill();
      this.repaint();
      this.settle();
      this.tell();
    } else this.toGoal("whole");
  }

  /** Takes everything out and sews it again. */
  again() {
    if (!this.s || this.s.still) return;
    this.started = true;
    const all = [...this.order].filter((leg) => (this.g[leg] ?? 0) > 0).reverse();
    const sew = () => {
      const legs = [...this.order].filter((leg) => this.wanted(leg));
      return legs.length ? this.makeJob(legs, 1, this.showFor(legs.length), "whole") : null;
    };
    this.job = all.length ? { ...this.makeJob(all, 0, 0.8, "whole"), next: sew } : sew();
    window.clearTimeout(this.timer);
    this.say(this.job !== null);
    this.wake();
  }

  /**
   * The whole picture at once, with the needle put away, for paper. It is all put on the first canvas: Chrome prints a
   * canvas as if it were not see-through, so the upper ones would hide the cloth.
   */
  print() {
    this.start(true);
    this.skip();
    this.settle();
    const ctx = this.cloth.getContext("2d");
    if (!ctx || !this.lay.px) return;
    ctx.drawImage(this.sheet, 0, 0);
    ctx.drawImage(this.top, this.topAt.x, this.topAt.y);
  }

  /** Back to the screen. */
  printed() {
    this.layOut(false);
  }

  /** Ends the show: the picture is there. */
  skip() {
    this.started = true;
    this.fill();
    this.repaint();
    this.say(false);
    this.tell();
    this.wake();
  }

  private showing() {
    return this.job?.kind === "whole";
  }

  private say(busy: boolean) {
    if (busy === this.busy) return;
    this.busy = busy;
    this.hooks.onBusy(busy);
  }

  private tell() {
    let n = 0;
    for (let i = 0; i < this.g.length; i += 2) if ((this.g[i] ?? 0) >= 1 && (this.g[i + 1] ?? 0) >= 1) n++;
    if (n === this.told) return;
    this.told = n;
    this.hooks.onSewn(n, this.order.length / 2);
  }

  private get open() {
    return this.order.some((leg) => this.t[leg] !== (this.wanted(leg) ? 1 : 0));
  }

  /** What was taken out by hand is sewn again after a while. */
  private waitToMend() {
    window.clearTimeout(this.timer);
    const s = this.s;
    if (!s || !(s.mend > 0) || this.held || this.job || !this.started) return;
    this.timer = window.setTimeout(() => {
      if (!this.gone && !this.held && !this.job && this.open) this.toGoal("mend");
    }, s.mend * 1000);
  }

  /* ── The hand ── */

  /** Cells under the needle, for a point in the canvas's pixels. */
  private under(p: Point): number[] {
    const { px, ox, oy, k } = this.lay;
    const chart = this.s?.chart;
    if (!chart || !px) return [];
    const r = Math.max(0.8, (10 * k) / px);
    const x = (p.x - ox) / px - 0.5;
    const y = (p.y - oy) / px - 0.5;
    const out: number[] = [];
    for (let cy = Math.max(0, Math.ceil(y - r)); cy <= Math.min(chart.rows - 1, Math.floor(y + r)); cy++) {
      for (let cx = Math.max(0, Math.ceil(x - r)); cx <= Math.min(chart.cols - 1, Math.floor(x + r)); cx++) {
        const i = cy * chart.cols + cx;
        if ((cx - x) ** 2 + (cy - y) ** 2 <= r * r && (chart.cells[i] ?? -1) >= 0) out.push(i);
      }
    }
    return out;
  }

  /** Sets cells going in or out. Returns whether anything changed. */
  private turn(cells: readonly number[], want: 0 | 1): boolean {
    let any = false;
    for (const i of cells) {
      for (const leg of [i * 2, i * 2 + 1]) {
        if (this.t[leg] === want || (want === 1 && !this.wanted(leg))) continue;
        this.t[leg] = want;
        if (this.s?.still) {
          this.g[leg] = want;
          this.dirty.add(i);
        } else this.moving.add(leg);
        any = true;
      }
      if (any) this.thread = this.s?.chart.cells[i] ?? this.thread;
    }
    if (any) {
      const { px, ox, oy } = this.lay;
      const cols = this.s?.chart.cols ?? 1;
      const at = cells[cells.length - 1] ?? 0;
      this.hole = { x: ox + ((at % cols) + 0.5) * px, y: oy + (Math.floor(at / cols) + 0.5) * px };
      this.holeFor = 0.35;
    }
    return any;
  }

  /** `want` null for a finger: the first stitches it meets decide whether it takes out or puts in. */
  private stroke(from: Point, to: Point, want: 0 | 1 | null) {
    const steps = clamp(Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / Math.max(1, this.lay.px * 0.6)), 1, 400);
    for (let i = 1; i <= steps; i++) {
      const cells = this.under({ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps });
      if (want === null && this.finger === null && cells.length) this.finger = cells.some((c) => this.t[c * 2 + 1] === 1) ? 0 : 1;
      const now = want ?? this.finger;
      if (now !== null) this.turn(cells, now);
    }
  }

  /** The pointer moved, in pixels of the canvas; null when it left. `mode` is what it does on the way. */
  point(p: Point | null, mode: "sew" | "unpick" | "either" | "none" = "none") {
    const from = this.hand ?? p;
    this.hand = p;
    if (p) this.cursor = null;
    if (!this.started || this.busy || this.job?.kind === "change") return;
    if (p && from) {
      // The needle goes back to the hand; what it was mending waits for the hand to rest.
      if (this.job) this.job = null;
      if (mode !== "none") this.stroke(from, p, mode === "either" ? null : mode === "sew" ? 1 : 0);
    }
    this.waitToMend();
    this.wake();
  }

  /** A press starts. While the whole picture is being sewn it only ends the show. */
  press(): boolean {
    if (this.busy) {
      this.skip();
      return false;
    }
    if (!this.started) return false;
    if (this.job?.kind === "change") {
      this.fill();
      this.repaint();
    }
    this.job = null;
    this.held = this.t.slice();
    this.finger = null;
    window.clearTimeout(this.timer);
    return true;
  }

  release() {
    this.held = null;
    this.waitToMend();
    this.wake();
  }

  /** A press that did not count: every stitch goes back to where it was. */
  cancel() {
    const was = this.held;
    this.held = null;
    if (!was || was.length !== this.t.length) return;
    for (const leg of this.order) {
      const want = was[leg] === 1 ? 1 : 0;
      if (this.t[leg] === want) continue;
      this.t[leg] = want;
      if (this.s?.still) {
        this.g[leg] = want;
        this.dirty.add(leg >> 1);
      } else this.moving.add(leg);
    }
    this.waitToMend();
    this.wake();
  }

  /* ── The keyboard ── */

  /** Shows the needle at its cell for the keyboard, or puts it away. */
  keys(on: boolean) {
    const chart = this.s?.chart;
    if (!on || !chart) this.cursor = null;
    else if (!this.cursor) {
      this.hand = null;
      // The filled cell nearest to the middle.
      let best = { x: chart.cols >> 1, y: chart.rows >> 1 };
      let far = Infinity;
      for (let i = 0; i < chart.cells.length; i++) {
        if ((chart.cells[i] ?? -1) < 0) continue;
        const x = i % chart.cols;
        const y = Math.floor(i / chart.cols);
        const d = (x - chart.cols / 2) ** 2 + (y - chart.rows / 2) ** 2;
        if (d < far) {
          far = d;
          best = { x, y };
        }
      }
      this.cursor = best;
    }
    this.wake();
  }

  /** Moves the needle by cells. Like the pointer it sews what is open on its way, or takes out with `unpick`. */
  step(dx: number, dy: number, unpick: boolean) {
    const chart = this.s?.chart;
    if (!chart || !this.started || this.busy) return;
    if (!this.cursor) this.keys(true);
    const c = this.cursor;
    if (!c) return;
    const from = c.y * chart.cols + c.x;
    this.cursor = { x: clamp(c.x + dx, 0, chart.cols - 1), y: clamp(c.y + dy, 0, chart.rows - 1) };
    this.job = null;
    const to = this.cursor.y * chart.cols + this.cursor.x;
    this.turn(unpick ? [from, to] : [to], unpick ? 0 : 1);
    this.waitToMend();
    this.wake();
  }

  /** Turns the stitch under the keyboard's needle over. */
  flip() {
    const chart = this.s?.chart;
    if (!chart || !this.started || this.busy) return;
    if (!this.cursor) this.keys(true);
    if (!this.cursor) return;
    const i = this.cursor.y * chart.cols + this.cursor.x;
    if ((chart.cells[i] ?? -1) < 0) return;
    this.job = null;
    this.turn([i], this.t[i * 2 + 1] === 1 ? 0 : 1);
    this.waitToMend();
    this.wake();
  }

  /** Where the keyboard's needle is, for reading out. */
  where(): { x: number; y: number; thread: string | null; sewn: boolean } | null {
    const chart = this.s?.chart;
    const c = this.cursor;
    if (!chart || !c) return null;
    const i = c.y * chart.cols + c.x;
    return { ...c, thread: chart.threads[chart.cells[i] ?? -1]?.name ?? null, sewn: this.t[i * 2 + 1] === 1 };
  }

  /* ── Size and paint ── */

  /** The box in device pixels, and how many of them go to a CSS pixel. */
  resize(w: number, h: number, k: number) {
    const fit = Math.min(1, Math.sqrt(MAX_PIXELS / Math.max(1, w * h)));
    const W = Math.round(w * fit);
    const H = Math.round(h * fit);
    const scale = k * fit;
    if (W < 1 || H < 1 || (W === this.lay.W && H === this.lay.H && Math.abs(scale - this.lay.k) < 1e-3)) return;
    this.lay = { ...this.lay, W, H, k: scale };
    this.cloth.width = this.sheet.width = W;
    this.cloth.height = this.sheet.height = H;
    this.hand = null;
    this.layOut(true);
  }

  /** Draws it all again; after the browser has taken the canvases away and given them back, too. */
  private restore = () => {
    this.atlasOf = null;
    this.layOut(false);
  };

  /** `anew` puts the needle back where it rests, unless it is sewing. */
  private layOut(anew: boolean) {
    const s = this.s;
    const { W, H, k } = this.lay;
    if (!s || !W) return;
    // Cells of whole pixels, so every stitch is the same and sharp.
    const px = Math.max(1, Math.floor(Math.min(W / (s.chart.cols + s.margin * 2), H / (s.chart.rows + s.margin * 2))));
    this.lay = { W, H, k, px, ox: Math.floor((W - s.chart.cols * px) / 2), oy: Math.floor((H - s.chart.rows * px) / 2), fray: s.fray ? Math.round(clamp(px * 0.9, 5 * k, 11 * k)) : 0 };
    this.makeAtlas();
    const ctx = this.cloth.getContext("2d");
    if (ctx) drawCloth(ctx, this.lay, s.cloth, s.chart, s.colors, px >= 2);
    const side = Math.round(Math.min(380 * k, Math.max(W, H)));
    if (this.top.width !== side) {
      this.top.width = this.top.height = side;
      this.top.style.width = this.top.style.height = `${side / k}px`;
    }
    this.findPark();
    this.repaint();
    if ((anew && !this.job) || !this.rope.length) this.settle();
    this.wake();
  }

  /** Every half stitch in every colour, drawn once. */
  private makeAtlas() {
    const s = this.s;
    const { px } = this.lay;
    if (!s || (this.atlasOf?.px === px && this.atlasOf.colors === s.colors)) return;
    this.atlasOf = { px, colors: s.colors };
    const cv = this.atlas ?? document.createElement("canvas");
    cv.width = cv.height = 0;
    this.atlas = null;
    const side = px + this.pad * 2;
    const kinds = s.colors.length + 1;
    this.variants = kinds * 2 * VARIANTS * side * side <= MAX_ATLAS ? VARIANTS : 1;
    const n = kinds * 2 * this.variants;
    // Too many colours for a sheet of sprites: each stitch is drawn by itself.
    if (n * side * side > MAX_ATLAS) return;
    this.atlasCols = Math.max(1, Math.min(n, Math.floor(4096 / side)));
    cv.width = this.atlasCols * side;
    cv.height = Math.ceil(n / this.atlasCols) * side;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    for (let i = 0; i < n; i++) {
      const color = s.colors[Math.floor(i / (2 * this.variants))];
      const leg = (Math.floor(i / this.variants) % 2) as Leg;
      ctx.setTransform(1, 0, 0, 1, (i % this.atlasCols) * side + this.pad, Math.floor(i / this.atlasCols) * side + this.pad);
      ctx.save();
      ctx.beginPath();
      ctx.rect(-this.pad, -this.pad, side, side);
      ctx.clip();
      if (color) drawLeg(ctx, px, leg, i % this.variants, color);
      else drawGlint(ctx, px, leg, i % this.variants);
      ctx.restore();
    }
    this.atlas = cv;
  }

  private sprite(ctx: CanvasRenderingContext2D, color: number, leg: Leg, variant: number, x: number, y: number) {
    const { px } = this.lay;
    const pad = this.pad;
    const side = px + pad * 2;
    const v = variant % this.variants;
    if (this.atlas) {
      const i = (color * 2 + leg) * this.variants + v;
      ctx.drawImage(this.atlas, (i % this.atlasCols) * side, Math.floor(i / this.atlasCols) * side, side, side, x - pad, y - pad, side, side);
      return;
    }
    const rgb = this.s?.colors[color];
    ctx.save();
    ctx.translate(x, y);
    if (rgb) drawLeg(ctx, px, leg, v, rgb);
    else drawGlint(ctx, px, leg, v);
    ctx.restore();
  }

  private paintLeg(ctx: CanvasRenderingContext2D, i: number, leg: Leg) {
    const s = this.s;
    const grown = this.g[i * 2 + leg] ?? 0;
    if (!s || grown <= 0) return;
    const { px, ox, oy } = this.lay;
    const cols = s.chart.cols;
    const cx = i % cols;
    const cy = (i - cx) / cols;
    const color = s.chart.cells[i] ?? 0;
    const variant = (cx * 5 + cy * 3 + leg) % VARIANTS;
    const x = ox + cx * px;
    const y = oy + cy * px;
    if (grown >= 1 || px < SMALL) return this.sprite(ctx, color, leg, variant, x, y);
    const rgb = s.colors[color];
    if (!rgb) return;
    ctx.save();
    ctx.translate(x, y);
    drawLeg(ctx, px, leg, variant % this.variants, rgb, 1 - (1 - grown) ** 2);
    ctx.restore();
  }

  private repaint() {
    const ctx = this.sheet.getContext("2d");
    const s = this.s;
    if (!ctx || !s || !this.lay.px) return;
    this.dirty.clear();
    ctx.clearRect(0, 0, this.lay.W, this.lay.H);
    for (const leg of [0, 1] as const) for (let i = 0; i < s.chart.cells.length; i++) this.paintLeg(ctx, i, leg);
  }

  /** Repaints the cells that changed, and the edges their neighbours reach into them. */
  private paintDirty() {
    const ctx = this.sheet.getContext("2d");
    const s = this.s;
    if (!ctx || !s || !this.dirty.size) return;
    if (this.dirty.size * 4 > s.chart.cells.length) return this.repaint();
    const { px, ox, oy } = this.lay;
    const { cols, rows } = s.chart;
    if (px < SMALL) {
      for (const i of this.dirty) {
        const x = i % cols;
        ctx.clearRect(ox + x * px, oy + ((i - x) / cols) * px, px, px);
        this.paintLeg(ctx, i, 0);
        this.paintLeg(ctx, i, 1);
      }
      this.dirty.clear();
      return;
    }
    const pad = this.pad;
    const redraw = new Set<number>();
    ctx.save();
    ctx.beginPath();
    const changed = [...this.dirty].sort((a, b) => a - b);
    for (let n = 0, from = 0; n < changed.length; n++) {
      const i = changed[n] ?? 0;
      const x = i % cols;
      const y = (i - x) / cols;
      // Cells side by side are one piece: browsers are slow with many small ones.
      if (changed[n + 1] !== i + 1 || x === cols - 1) {
        const first = changed[from] ?? 0;
        ctx.rect(ox + (first % cols) * px - pad, oy + y * px - pad, (i - first + 1) * px + pad * 2, px + pad * 2);
        from = n + 1;
      }
      for (let b = Math.max(0, y - 1); b <= Math.min(rows - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(cols - 1, x + 1); a++) redraw.add(b * cols + a);
    }
    ctx.clip();
    ctx.clearRect(0, 0, this.lay.W, this.lay.H);
    const cells = [...redraw].sort((a, b) => a - b);
    for (const leg of [0, 1] as const) for (const i of cells) this.paintLeg(ctx, i, leg);
    ctx.restore();
    this.dirty.clear();
  }

  /* ── The needle ── */

  private get length() {
    const { px, k } = this.lay;
    return clamp(px * 7, 42 * k, 76 * k);
  }

  /** A free spot for the needle to rest in, near the bottom right. */
  private findPark() {
    const s = this.s;
    const { W, H, px, ox, oy, k } = this.lay;
    if (!s || !px) return;
    // As far down as the eye, and the curl of the thread below it.
    const high = Math.ceil((this.length * 0.69 + 13 * k) / px);
    const edge = this.lay.fray + 4 * k;
    // Room for the thread too, which lies to the left of the eye; without it, for the needle alone.
    const roomy = freeSpot(s.chart, s.margin, Math.ceil(this.length / px), high);
    const spot = roomy ?? freeSpot(s.chart, s.margin, Math.ceil((this.length * 0.72) / px), high);
    this.park = spot
      ? { x: ox + (spot.x + 0.3) * px + (roomy ? this.length * 0.25 : 0), y: oy + (spot.y + 0.3) * px }
      : { x: W - edge - this.length * 0.68, y: H - edge - this.length * 0.78 };
    this.park.x = clamp(this.park.x, edge, Math.max(edge, W - edge - this.length * 0.68));
    this.park.y = clamp(this.park.y, edge, Math.max(edge, H - edge - this.length * 0.78));
  }

  /** The loose curl the thread lies in when the needle rests. */
  private curl(): Point[] {
    const { k, H, fray } = this.lay;
    const eye = needleEye(this.park, this.length);
    return Array.from({ length: KNOTS }, (_, i) => {
      const at = i / (KNOTS - 1);
      return { x: eye.x - this.length * 0.82 * at, y: clamp(eye.y + Math.sin(at * 5.4) * 9 * k * (1 - at * 0.3) + at * 3 * k, 0, H - fray - 4 * k) };
    });
  }

  /** Puts the needle down where it rests, without a movement. */
  private settle() {
    if (!this.lay.px) return;
    this.tip = { ...this.park };
    this.speed = { x: 0, y: 0 };
    this.hole = null;
    this.lift = 0;
    this.shine = 0;
    this.atRest = true;
    this.rope = this.curl().map((p) => ({ ...p, px: p.x, py: p.y }));
    this.paintTop();
  }

  private stepNeedle(dt: number): boolean {
    const { px, ox, oy, k } = this.lay;
    const job = this.job;
    let target: Point = this.park;
    let bob = 0;
    let stiff = 90;
    if (job) {
      const leg = job.legs[clamp(Math.floor(job.at), 0, job.legs.length - 1)] ?? 0;
      const cols = this.s?.chart.cols ?? 1;
      const cell = leg >> 1;
      const [a, b] = legEnds((leg & 1) as Leg);
      const at = clamp(this.g[leg] ?? 0, 0, 1);
      target = { x: ox + ((cell % cols) + a.x + (b.x - a.x) * at) * px, y: oy + (Math.floor(cell / cols) + a.y + (b.y - a.y) * at) * px };
      this.thread = this.s?.chart.cells[cell] ?? this.thread;
      this.hole = { ...target };
      this.holeFor = 0.2;
      bob = Math.sin(Math.PI * at);
      stiff = 420;
    } else if (this.hand) target = this.hand;
    else if (this.cursor) {
      target = { x: ox + (this.cursor.x + 0.5) * px, y: oy + (this.cursor.y + 0.5) * px };
      stiff = 700;
    }
    if (this.hand && !job) {
      // In the hand there is no lag, except while it is on its way back to it.
      const d = Math.hypot(target.x - this.tip.x, target.y - this.tip.y);
      const pull = this.atRest || d > 60 * k ? 1 - Math.exp(-28 * dt) : 1;
      this.tip.x += (target.x - this.tip.x) * pull;
      this.tip.y += (target.y - this.tip.y) * pull;
      this.speed = { x: 0, y: 0 };
      if (d < 8 * k) this.atRest = false;
    } else {
      const damp = 2 * Math.sqrt(stiff) * 0.92;
      // Small steps, so a slow frame cannot throw it.
      for (let left = dt; left > 0; left -= 1 / 120) {
        const d = Math.min(left, 1 / 120);
        this.speed.x += ((target.x - this.tip.x) * stiff - this.speed.x * damp) * d;
        this.speed.y += ((target.y - this.tip.y) * stiff - this.speed.y * damp) * d;
        this.tip.x += this.speed.x * d;
        this.tip.y += this.speed.y * d;
      }
    }
    const away = Math.hypot(target.x - this.tip.x, target.y - this.tip.y) / k;
    const fast = Math.hypot(this.speed.x, this.speed.y) / k;
    const home = !job && !this.hand && !this.cursor;
    const moves = Boolean(job) || away > 0.4 || fast > 3;
    this.lift = near(this.lift, job ? 0.25 + 0.5 * bob : this.held ? 0.08 : home ? Math.min(0.8, fast / 400) : 0.55, 22, dt);
    this.shine = near(this.shine, home && !moves ? 0 : 1, 9, dt);
    if (home && !moves) {
      this.atRest = true;
      this.lift = near(this.lift, 0, 30, dt);
    } else if (!this.hand) this.atRest = false;
    return moves || Math.abs(this.shine - (home ? 0 : 1)) > 0.01;
  }

  private stepRope(dt: number): boolean {
    const { k, W, H } = this.lay;
    if (this.atRest && !this.hand) {
      // Back at its place the thread settles into the same curl each time.
      const ease = 1 - Math.exp(-7 * dt);
      let away = 0;
      this.curl().forEach((to, i) => {
        const p = this.rope[i] as Knot;
        p.x = p.px = p.x + (to.x - p.x) * ease;
        p.y = p.py = p.y + (to.y - p.y) * ease;
        away = Math.max(away, Math.hypot(to.x - p.x, to.y - p.y));
      });
      return away > 0.5 * k;
    }
    const eye = needleEye(this.tip, this.length);
    this.calm = Math.hypot(eye.x - this.eye.x, eye.y - this.eye.y) > 0.3 * k ? 0 : this.calm + dt;
    this.eye = eye;
    this.holeFor -= dt;
    if (this.holeFor <= 0) this.hole = null;
    // A thread does not reach across the cloth: let go when the needle has gone elsewhere.
    if (this.hole && Math.hypot(this.hole.x - eye.x, this.hole.y - eye.y) > 150 * k) this.hole = null;
    const hole = this.hole;
    const span = hole ? Math.hypot(hole.x - eye.x, hole.y - eye.y) : 0;
    const seg = Math.max(this.length * 1.15, span * 1.1) / (KNOTS - 1);
    const drag = Math.pow(0.82, dt * 60);
    let energy = 0;
    for (const p of this.rope) {
      const vx = (p.x - p.px) * drag;
      const vy = (p.y - p.py) * drag;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy;
      energy = Math.max(energy, Math.abs(vx), Math.abs(vy));
    }
    for (let pass = 0; pass < 12; pass++) {
      const head = this.rope[0];
      const tail = this.rope[KNOTS - 1];
      if (head) {
        head.x = eye.x;
        head.y = eye.y;
      }
      if (hole && tail) {
        tail.x = hole.x;
        tail.y = hole.y;
      }
      for (let i = 0; i + 1 < this.rope.length; i++) {
        const a = this.rope[i] as Knot;
        const b = this.rope[i + 1] as Knot;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        // Loose thread may lie closer than its length; only a pull straightens it.
        const pull = ((d - seg) / d) * (d > seg ? 0.5 : 0.12);
        a.x += dx * pull;
        a.y += dy * pull;
        b.x -= dx * pull;
        b.y -= dy * pull;
      }
    }
    // Thread does not fold sharply.
    for (let i = 1; i + 1 < this.rope.length; i++) {
      const a = this.rope[i - 1] as Knot;
      const p = this.rope[i] as Knot;
      const b = this.rope[i + 1] as Knot;
      p.x += ((a.x + b.x) / 2 - p.x) * 0.06;
      p.y += ((a.y + b.y) / 2 - p.y) * 0.06;
      p.x = clamp(p.x, 2 * k, W - 2 * k);
      p.y = clamp(p.y, 2 * k, H - 2 * k);
    }
    // Under a needle that stands still the thread comes to rest; on its own it would go on finding a better place.
    const loose = clamp(1.6 - this.calm / 0.5, 0, 1);
    if (loose < 1) {
      for (const p of this.rope) {
        p.x = p.px + (p.x - p.px) * loose;
        p.y = p.py + (p.y - p.py) * loose;
      }
    }
    return loose > 0 && energy > 0.12 * k;
  }

  private paintTop() {
    const ctx = this.top.getContext("2d");
    const s = this.s;
    const { px, ox, oy, k } = this.lay;
    if (!ctx || !s || !px) return;
    const side = this.top.width;
    // Around the needle, in whole pixels so the light lies exactly on the stitches.
    const x0 = Math.round(this.tip.x + this.length * 0.3 - side / 2);
    const y0 = Math.round(this.tip.y + this.length * 0.35 - side / 2);
    this.topAt = { x: x0, y: y0 };
    this.top.style.transform = `translate(${x0 / k}px, ${y0 / k}px)`;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, side, side);
    ctx.setTransform(1, 0, 0, 1, -x0, -y0);

    if (this.shine > 0.02 && px >= 4) {
      const { cols, rows, cells } = s.chart;
      const reach = Math.min(px * 7, 74 * k);
      const n = Math.ceil(reach / px);
      const cx = Math.floor((this.tip.x - ox) / px);
      const cy = Math.floor((this.tip.y - oy) / px);
      const glint = s.colors.length;
      for (let y = Math.max(0, cy - n); y <= Math.min(rows - 1, cy + n); y++) {
        for (let x = Math.max(0, cx - n); x <= Math.min(cols - 1, cx + n); x++) {
          const i = y * cols + x;
          if ((cells[i] ?? -1) < 0 || (this.g[i * 2 + 1] ?? 0) < 1) continue;
          const dx = this.tip.x - (ox + (x + 0.5) * px);
          const dy = this.tip.y - (oy + (y + 0.5) * px);
          const d = Math.hypot(dx, dy);
          if (d >= reach) continue;
          // Thread shines most where the light falls across it.
          const across = d > 1 ? Math.abs(dx - dy) * Math.SQRT1_2 / d : 1;
          const a = this.shine * (1 - (d / reach) ** 2) * (0.22 + 0.78 * across ** 2);
          if (a < 0.03) continue;
          ctx.globalAlpha = a;
          this.sprite(ctx, glint, 1, (x * 5 + y * 3 + 1) % VARIANTS, ox + x * px, oy + y * px);
        }
      }
      ctx.globalAlpha = 1;
    }
    if (this.cursor) {
      const { x, y } = this.cursor;
      const r = Math.max(2 * k, px * 0.2);
      for (const [w, c] of [[4 * k, "rgb(255 255 255 / 0.95)"], [2 * k, "rgb(20 24 32 / 0.95)"]] as const) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.roundRect(ox + x * px - 2 * k, oy + y * px - 2 * k, px + 4 * k, px + 4 * k, r);
        ctx.stroke();
      }
    }
    const rgb = s.colors[this.thread] ?? s.colors[0];
    if (rgb) drawThread(ctx, this.rope, rgb, clamp(px * 0.24, 1.5 * k, 2.8 * k));
    drawNeedle(ctx, this.tip, this.length, this.lift, this.atRest);
  }

  /* ── The loop ── */

  /** On screen in a visible tab. Off it, everything stops where it is. */
  show(seen: boolean) {
    this.seen = seen;
    if (seen) this.wake();
    else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  wake() {
    if (this.gone || !this.s) return;
    if (this.s.still) {
      // Nothing travels: the cells change, the needle stays where it rests, and the keyboard's place is marked.
      this.paintDirty();
      this.paintTop();
      this.tell();
      return;
    }
    if (this.raf || !this.seen || !this.lay.px) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = 0;
    const dt = clamp((now - this.last) / 1000, 0.001, 0.05);
    this.last = now;
    const sewing = this.stepStitches(dt);
    const needle = this.stepNeedle(dt);
    const rope = this.stepRope(dt);
    this.paintDirty();
    this.paintTop();
    if (now > this.tellAt || !sewing) {
      this.tellAt = now + 100;
      this.tell();
    }
    if ((sewing || needle || rope) && this.seen && !this.gone) this.raf = requestAnimationFrame(this.frame);
  };

  private stepStitches(dt: number): boolean {
    const job = this.job;
    let pace = 11;
    if (job) {
      const n = job.legs.length;
      const rate = job.peak * clamp(Math.min(job.at + 1, n - job.at) / job.ramp, 0.05, 1);
      const from = Math.ceil(job.at);
      job.at = Math.min(n, job.at + Math.max(rate, 9) * dt);
      for (let i = from; i < job.at; i++) {
        const leg = job.legs[i] ?? 0;
        this.t[leg] = job.want;
        if (this.g[leg] !== job.want) this.moving.add(leg);
      }
      pace = clamp(rate * 0.6, 9, 20);
      if (job.at >= n && !this.moving.size) {
        this.job = job.next?.() ?? null;
        if (!this.job) {
          this.say(false);
          this.waitToMend();
        }
      }
    }
    for (const leg of this.moving) {
      const want = this.t[leg] ?? 0;
      const other = this.g[leg ^ 1] ?? 0;
      // The upper half goes in last and comes out first.
      if (want === 1 && leg & 1 && other < 1 && this.t[leg ^ 1] === 1) continue;
      if (want === 0 && !(leg & 1) && other > 0 && this.t[leg ^ 1] === 0) continue;
      const g = (this.g[leg] ?? 0) + (want ? pace : -pace * 1.5) * dt;
      this.dirty.add(leg >> 1);
      if (g >= 1 || g <= 0) {
        this.g[leg] = want;
        this.moving.delete(leg);
      } else this.g[leg] = g;
    }
    return this.job !== null || this.moving.size > 0;
  }

  destroy() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    window.clearTimeout(this.timer);
    // Hands the memory back at once; Safari keeps it for a while otherwise.
    for (const cv of [this.cloth, this.sheet, this.top, this.atlas]) {
      cv?.removeEventListener("contextrestored", this.restore);
      if (cv) cv.width = cv.height = 0;
    }
  }
}
