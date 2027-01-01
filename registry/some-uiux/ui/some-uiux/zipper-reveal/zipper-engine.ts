/** @registry part-of="zipper-reveal" */
import { ClothSheet, ClothView, EYE, type ClothLook, type ClothPrint } from "@/lib/some-uiux/cloth";

/*
 * The zipper: where the slider is, how far the two halves have gone, and the drawing of cloth, tape and teeth. It knows
 * nothing of React: the component tells it to open or close, passes it the pointer and hears when the slider reaches
 * the bottom. Without WebGL2 the halves are the still cover's own boxes, cut along the same edges.
 */

// Adapted from inkspireadi/fabric-kit (MIT, Copyright (c) 2026 Aditya Sur) lib/fabricui/zipper-engine.js at 62a2969.
// Rewritten for some-uiux: typed, drawn by lib/some-uiux/cloth, the state belongs to the page, opening can be turned round.

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The cloth runs this far past the box, so its outer edges never show. */
export const PAD = 14;
/** From the top and bottom of the box to the end stops. */
export const STOP = 26;
/** Tooth to tooth along the seam; the sides take turns. */
export const PITCH = 3.8;
/** The pull swings from here, below the middle of the slider. */
export const HINGE = 5;

export type ZipperMetal = "silver" | "brass" | "black";
export const METALS: Record<ZipperMetal, { high: string; mid: string; low: string; edge: string }> = {
  silver: { high: "#f7f8fa", mid: "#c3c7ce", low: "#7f858f", edge: "#4b4f57" },
  brass: { high: "#fbe9b4", mid: "#d3a84c", low: "#8d6521", edge: "#5a3e10" },
  black: { high: "#8b8f97", mid: "#3c3f45", low: "#1b1d21", edge: "#050506" },
};

export interface ZipperParts {
  panel: HTMLElement;
  cover: HTMLElement;
  host: HTMLElement;
  flaps: [HTMLElement, HTMLElement];
  teeth: HTMLCanvasElement;
  slider: HTMLElement;
  pull: HTMLElement;
}

export interface ZipperCalls {
  /** The slider, 0 closed to 1 at the bottom, whenever it moved. */
  onSlide: (at: number) => void;
  /** A hand (not a prop) took the slider to the bottom. */
  onBottom: () => void;
  /** Everything has come to rest, open or closed. */
  onRest: (open: boolean) => void;
}

type Move = { kind: "run"; v: number } | { kind: "seat"; to: number; v: number } | { kind: "zip"; from: number; t: number; dur: number };

/** Places a new sheet like another one of a different size: each point as far from its rest as the point at the same share of the other. */
function foldsOf(from: ClothSheet, to: ClothSheet) {
  return (k: number, rest: Float32Array, out: Float32Array) => {
    const u = ((rest[k]! - to.box.x) / to.box.w) * (from.nx - 1);
    const v = ((rest[k + 1]! - to.box.y) / to.box.h) * (from.ny - 1);
    const i = clamp(Math.floor(u), 0, from.nx - 2);
    const j = clamp(Math.floor(v), 0, from.ny - 2);
    const [s, t] = [u - i, v - j];
    const a = 3 * (j * from.nx + i);
    const b = a + 3 * from.nx;
    for (let c = 0; c < 3; c++) {
      const off = (n: number) => from.p[n + c]! - from.rest[n + c]!;
      out[k + c] = rest[k + c]! + (off(a) * (1 - s) + off(a + 3) * s) * (1 - t) + (off(b) * (1 - s) + off(b + 3) * s) * t;
    }
  };
}

type Edge = { x: Float32Array; y: Float32Array; y0: number; dy: number; n: number };

export class ZipperEngine {
  private view: ClothView | null;
  private sheets: ClothSheet[] = [];
  private edges: Edge[] = [];
  private held: Float32Array[] = [];
  private W = 0;
  private H = 0;
  private dpr = 1;
  private s: number;
  private v = 0;
  private move: Move | null = null;
  private drag: { grab: number; x: number; y: number } | null = null;
  /** How far the halves have slid away, 0 to 1, and how fast. */
  private out: number;
  private vout = 0;
  private open: boolean;
  private angle = 0;
  private spin = 0;
  private lift = 0;
  private raf = 0;
  private last = 0;
  private quiet = 0;
  private seen = true;
  private lookNow: ClothLook = { color: [0.5, 0.5, 0.5] };
  private print: ClothPrint | null = null;
  private metal: ZipperMetal = "silver";
  private tooth: HTMLCanvasElement | null = null;
  still = false;

  constructor(
    private parts: ZipperParts,
    private calls: ZipperCalls,
    open: boolean,
  ) {
    this.open = open;
    this.s = open ? 1 : 0;
    this.out = open ? 1 : 0;
    this.view = new ClothView(parts.host, (lost) => {
      parts.cover.toggleAttribute("data-su-drawn", !lost);
      this.layout(true);
    });
  }

  /** Whether real cloth is drawn. */
  get cloth() {
    return !!this.view?.ok && !this.still;
  }

  /** The canvas with the cloth on it, while it can draw. */
  get canvas() {
    return this.cloth && this.sheets.length ? this.view!.canvas : null;
  }

  /** Lays it out for the box as it is now and draws at once, for a page that is about to be printed. */
  now() {
    this.layout();
    this.draw();
  }

  dress(look: ClothLook, metal: ZipperMetal, print: ClothPrint | null) {
    this.lookNow = look;
    this.print = print;
    if (metal !== this.metal) this.tooth = null;
    this.metal = metal;
    this.wake();
  }

  /** Measures the box and lays the cloth again when its size changed. */
  layout(force = false) {
    const { panel, teeth } = this.parts;
    const W = panel.clientWidth;
    const H = panel.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!force && W === this.W && H === this.H && dpr === this.dpr) return;
    this.W = W;
    this.H = H;
    this.dpr = dpr;
    this.tooth = null;
    teeth.width = Math.round(W * dpr);
    teeth.height = Math.round(H * dpr);
    const old = this.sheets;
    old.forEach((s) => this.view?.drop(s));
    this.sheets = [];
    this.held = [];
    if (this.cloth && W > 40 && H > 80) {
      this.view!.resize(W, H, dpr);
      const half = W / 2;
      // A big panel gets wider cells, not more of them, so it stays quick.
      const spacing = clamp(Math.sqrt(((half + PAD) * (H + 2 * PAD) * 2) / 2000), 7, 18);
      this.sheets = [0, 1].map((side) => new ClothSheet({ x: side ? half : -PAD, y: -PAD, w: half + PAD, h: H + 2 * PAD }, { spacing, bend: 0.14, height: (x, y) => 2.4 + 1.5 * Math.sin((x + side * 60) * 0.041 + y * 0.012) + 0.9 * Math.sin(y * 0.031 - x * 0.02 + side * 2) }));
      this.held = this.sheets.map((s) => new Float32Array(2 * s.ny).fill(NaN));
      // The folds it had, stretched to the new size; without any, straight to where it is now.
      if (old.length) this.sheets.forEach((s, side) => s.place(foldsOf(old[side]!, s)));
      else this.place();
    }
    this.draw();
    this.wake();
  }

  private place() {
    if (!this.cloth) return;
    for (let k = 0; k < (this.s > 0.001 && this.out < 1 ? 50 : 1); k++) this.settle(1 / 60, true);
  }

  /* ── What the component asks for ── */

  setOpen(open: boolean) {
    if (this.open === open) return;
    this.open = open;
    this.drag = null;
    if (this.still) {
      this.move = null;
      this.s = open ? this.s : 0;
      this.out = 0;
      this.calls.onSlide(this.s);
      this.draw();
      this.calls.onRest(open);
      return;
    }
    if (open) {
      if (this.s < 1) this.move = { kind: "run", v: Math.max(this.v, 0.5) };
    } else if (this.out <= 0) this.move = this.zip(this.s);
    this.wake();
  }

  /** Back to closed: the hand let go too early, or the page said no. */
  back() {
    if (this.open || this.out > 0 || this.move?.kind === "zip") return;
    this.drag = null;
    this.move = this.s >= 1 ? this.zip(1) : { kind: "seat", to: 0, v: this.v };
    if (this.still) {
      this.s = 0;
      this.move = null;
      this.calls.onSlide(0);
      this.draw();
    } else this.wake();
  }

  /** By key: to a place along the seam. */
  slideTo(to: number) {
    if (this.open) return;
    if (to >= 1) this.move = { kind: "run", v: Math.max(this.v, 0.5) };
    else this.move = { kind: "seat", to: clamp(to, 0, 1), v: this.v };
    if (this.still) {
      this.s = clamp(to, 0, 1);
      this.move = null;
      this.calls.onSlide(this.s);
      this.draw();
      if (this.s >= 1) this.calls.onBottom();
    } else this.wake();
  }

  /** Where the slider is headed or stands, for keys pressed quickly one after another. */
  get aim() {
    return this.move?.kind === "seat" ? this.move.to : this.s;
  }

  grab(x: number, y: number): boolean {
    if (this.open || this.out > 0) return false;
    this.move = null;
    this.drag = { grab: y - this.y, x, y };
    this.wake();
    return true;
  }

  dragTo(x: number, y: number) {
    if (!this.drag) return;
    this.drag.x = x;
    this.drag.y = y;
    if (this.still) {
      this.follow();
      this.draw();
    } else this.wake();
  }

  release(cancel: boolean, finish: number) {
    if (!this.drag) return;
    // The last move may not have been drawn yet.
    if (!cancel) this.follow();
    if (!this.drag) return;
    this.drag = null;
    // Where it was headed: past the point, or flung towards it, it runs on by itself.
    const ahead = this.s + this.v * 0.2;
    if (!cancel && (ahead > finish || (this.v > 1.2 && this.s > 0.1))) {
      if (this.still) this.calls.onBottom();
      else {
        this.move = { kind: "run", v: Math.max(this.v, 0.5) };
        this.wake();
      }
    } else this.back();
  }

  see(seen: boolean) {
    this.seen = seen;
    if (seen) this.wake();
    else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.view?.dispose();
    this.view = null;
  }

  /* ── The loop ── */

  private get y0() {
    return STOP;
  }
  private get y1() {
    return Math.max(STOP + 1, this.H - STOP);
  }
  /** The slider's height in the box. */
  private get y() {
    return this.y0 + (this.y1 - this.y0) * this.s;
  }
  private zip(from: number): Move {
    return { kind: "zip", from, t: 0, dur: 0.4 + 0.75 * from };
  }

  private wake() {
    this.quiet = 0;
    if (this.raf || !this.seen || !this.view || this.still) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = 0;
    const dt = clamp((now - this.last) / 1000, 0.001, 0.034);
    this.last = now;
    const s0 = this.s;
    const v0 = this.v;
    if (this.drag) {
      this.follow();
      this.v += ((this.s - s0) / dt - this.v) * 0.4;
      this.lift = Math.min(1, this.lift + dt * 9);
    } else {
      if (this.move) this.run(dt);
      else this.v *= Math.exp(-12 * dt);
      this.lift = Math.max(0, this.lift - dt * 6);
    }
    // The halves part once the slider is through, and come together before it goes back up.
    const away = this.open && this.s >= 1 ? 1 : 0;
    this.vout += ((away - this.out) * 34 - this.vout * 11.2) * dt;
    this.out += this.vout * dt;
    if (away ? this.out > 0.992 : this.out < 0.03) {
      const arrived = this.out !== away && away === 0;
      this.out = away;
      this.vout = 0;
      if (arrived && !this.open) this.move = this.zip(1);
    }
    if (this.s !== s0) this.calls.onSlide(this.s);
    this.swing(dt, ((this.v - v0) / dt) * (this.y1 - this.y0));
    if (this.cloth) this.settle(dt, false);
    this.draw();
    const stir = this.cloth && this.out < 1 ? Math.max(...this.sheets.map((c) => c.stir)) : 0;
    const busy = this.drag || this.move || this.out !== away || this.lift > 0.01 || Math.abs(this.angle) > 0.006 || Math.abs(this.spin) > 0.08 || stir > 0.006;
    this.quiet = busy ? 0 : this.quiet + 1;
    if (this.quiet > 12 || (this.open && this.out === 1)) {
      this.quiet = 0;
      this.calls.onRest(this.open);
      return;
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  private follow() {
    const d = this.drag!;
    this.s = clamp((d.y - d.grab - this.y0) / (this.y1 - this.y0), 0, 1);
    if (this.still) this.calls.onSlide(this.s);
    if (this.s < 1) return;
    this.drag = null;
    this.calls.onBottom();
  }

  private run(dt: number) {
    const m = this.move!;
    if (m.kind === "run") {
      // Gathers speed, as a zip does once it goes.
      m.v += dt * 4.6;
      this.v = m.v;
      this.s = Math.min(1, this.s + m.v * dt);
      if (this.s < 1) return;
      this.move = null;
      this.spin += (this.angle < 0 ? -1 : 1) * 7;
      if (!this.open) this.calls.onBottom();
    } else if (m.kind === "zip") {
      m.t += dt;
      const k = Math.min(1, m.t / m.dur);
      const was = this.s;
      this.s = m.from * (1 - k * k * k * (k * (k * 6 - 15) + 10));
      this.v = (this.s - was) / dt;
      if (k < 1) return;
      this.move = null;
      this.spin += 1.6;
    } else {
      m.v += (-(17 * 17) * (this.s - m.to) - 2 * 0.9 * 17 * m.v) * dt;
      this.s = clamp(this.s + m.v * dt, 0, 1);
      this.v = m.v;
      if (this.s === 0 && m.v < -0.3) {
        // Knocks on the top stop.
        this.spin += 3;
        m.v = 0;
      }
      if (Math.abs(this.s - m.to) > 0.0008 || Math.abs(m.v) > 0.02) return;
      this.s = m.to;
      this.move = null;
    }
  }

  /** The pull points at the finger that holds it and swings from its hinge when let go. */
  private swing(dt: number, push: number) {
    const steps = Math.max(1, Math.ceil(dt / 0.004));
    const h = dt / steps;
    const d = this.drag;
    const aim = d ? clamp(Math.atan2(-(d.x - this.W / 2), Math.max(14, d.y - this.y - HINGE)), -1.2, 1.2) : 0;
    for (let i = 0; i < steps; i++) {
      this.spin += (d ? 640 * (aim - this.angle) - 36 * this.spin : -(clamp(2400 - push * 0.5, 500, 5200) / 24) * Math.sin(this.angle) - 5 * this.spin) * h;
      this.angle = clamp(this.angle + this.spin * h, -1.5, 1.5);
    }
  }

  /* ── The cloth ── */

  /** How far an edge has been pulled `above` px over the slider, and how high it stands. */
  private part(from: number): [number, number] {
    // At the very top the slider closes it to the last tooth; it opens there as soon as it moves.
    const above = from - (STOP + PAD) * clamp(1 - this.s * 9, 0, 1);
    if (above <= 0) return [0, 0];
    const wide = Math.min(this.W * 0.2, 96);
    return [3 + wide * (1 - Math.exp(-above / 110)), 20 * (1 - Math.exp(-above / 55))];
  }

  private settle(dt: number, jump: boolean) {
    const { out, y } = this;
    const mid = this.W / 2;
    const gone = out * out * (3 - 2 * out) * (mid + PAD * 2 + 34);
    // Apart, the last teeth let go too: the whole seam opens.
    const seam = this.s >= 1 && out > 0 ? this.y1 + 460 * Math.min(1, out * 3) : y;
    this.sheets.forEach((sheet, side) => {
      const { nx, ny, rest, n } = sheet;
      const dir = side ? 1 : -1;
      const held = this.held[side]!;
      const outer = side ? nx - 1 : 0;
      const inner = side ? 0 : nx - 1;
      const firm = new Float32Array(ny);
      const give = Math.round(nx * 0.62);
      for (let j = 0; j < ny; j++) {
        const [d, z] = this.part(seam - rest[3 * (j * nx + inner) + 1]!);
        const wx = mid + dir * (d + gone);
        const wz = z * (1 - out * 0.4);
        firm[j] = d === 0 ? 1 : out > 0 ? 0.2 : 0.34;
        // The edge goes there on a short lag: flung, the slider would tear rows across in one step.
        const first = jump || Number.isNaN(held[2 * j]!);
        const k = first ? 1 : 1 - Math.exp(-dt / 0.036);
        const most = first ? 1e9 : 1700 * dt;
        held[2 * j] = first ? wx : held[2 * j]! + clamp((wx - held[2 * j]!) * k, -most, most);
        held[2 * j + 1] = first ? wz : held[2 * j + 1]! + clamp((wz - held[2 * j + 1]!) * k, -most, most);
      }
      const flat = this.out === 0 && !this.drag && this.s < 0.03 ? 0.34 * (1 - this.s / 0.03) : 0;
      sheet.advance(dt, {
        hold: (p) => {
          // Folds may draw the cloth in, but its top and bottom edges stay outside the box.
          for (let i = 0; i < nx; i++) {
            const a = 3 * i + 1;
            const z = 3 * ((ny - 1) * nx + i) + 1;
            p[a] = Math.min(p[a]!, -PAD / 2);
            p[z] = Math.max(p[z]!, this.H + PAD / 2);
          }
          for (let j = 0; j < ny; j++) {
            const o = 3 * (j * nx + outer);
            p[o] = rest[o]! + dir * gone;
            p[o + 1] = rest[o + 1]!;
            p[o + 2] = rest[o + 2]!;
            const i = 3 * (j * nx + inner);
            const w = firm[j]!;
            p[i] = p[i]! + (held[2 * j]! - p[i]!) * w;
            p[i + 1] = p[i + 1]! + (rest[i + 1]! - p[i + 1]!) * w;
            p[i + 2] = p[i + 2]! + (held[2 * j + 1]! - p[i + 2]!) * w;
            // The cloth behind the edge gives way with it, less the further out it is: folds form there, not under the teeth.
            const pulled = (held[2 * j]! - rest[i]!) * dir - gone;
            if (pulled < 0.5) continue;
            for (let c = 1; c < give; c++) {
              const a = i + 3 * c * dir;
              const f = (1 - c / give) ** 1.35;
              p[a] = p[a]! + (rest[a]! + dir * (gone + pulled * f) - p[a]!) * 0.3 * f;
            }
          }
        },
      }, () => {
        if (out > 0) return;
        // Zipped cloth is stretched flat again, so no crease is caught in it.
        const { p } = sheet;
        for (let k = 0; k < 3 * n; k += 3) {
          const below = rest[k + 1]! - y;
          const w = Math.max(flat, below > 0 ? 0.32 * Math.min(1, below / 120) ** 2 : 0);
          if (!w) continue;
          for (let c = 0; c < 3; c++) p[k + c] = p[k + c]! + (rest[k + c]! - p[k + c]!) * w;
        }
      });
    });
  }

  /** The two parted edges as drawn, by their height at rest. */
  private measureEdges() {
    const mid = this.W / 2;
    const half = this.H / 2;
    this.edges = [0, 1].map((side) => {
      const sheet = this.cloth ? this.sheets[side] : undefined;
      if (sheet) {
        const { nx, ny, shown } = sheet;
        const x = new Float32Array(ny);
        const y = new Float32Array(ny);
        const col = side ? 0 : nx - 1;
        const at = (j: number, c: number) => shown[3 * (clamp(j, 0, ny - 1) * nx + col) + c]!;
        for (let j = 0; j < ny; j++) {
          // The same smooth curve the GPU draws, and the same eye.
          const [px, py, pz] = [0, 1, 2].map((c) => (j === 0 || j === ny - 1 ? at(j, c) : (at(j - 1, c) + 4 * at(j, c) + at(j + 1, c)) / 6)) as [number, number, number];
          const k = EYE / (EYE - pz);
          x[j] = mid + (px - mid) * k;
          y[j] = half + (py - half) * k;
        }
        return { x, y, y0: sheet.box.y, dy: sheet.sy, n: ny };
      }
      const dir = side ? 1 : -1;
      const n = Math.ceil((this.H + 2 * PAD) / 6) + 1;
      const x = new Float32Array(n);
      const y = new Float32Array(n);
      const { out } = this;
      const gone = out * out * (3 - 2 * out) * (mid + 50);
      const seam = this.s >= 1 && out > 0 ? this.y1 + 460 * Math.min(1, out * 3) : this.y;
      for (let j = 0; j < n; j++) {
        y[j] = -PAD + j * 6;
        x[j] = mid + dir * (this.part(seam - y[j]!)[0] + gone);
      }
      return { x, y, y0: -PAD, dy: 6, n };
    });
  }

  /** Point and direction on an edge for a height at rest. */
  private on(side: number, y: number, to: { x: number; y: number; tx: number; ty: number }) {
    const e = this.edges[side]!;
    const u = clamp((y - e.y0) / e.dy, 0, e.n - 1.001);
    const j = Math.floor(u);
    const t = u - j;
    const dx = e.x[j + 1]! - e.x[j]!;
    const dy = e.y[j + 1]! - e.y[j]!;
    const d = Math.hypot(dx, dy) || 1;
    to.x = e.x[j]! + dx * t;
    to.y = e.y[j]! + dy * t;
    to.tx = dx / d;
    to.ty = dy / d;
    return to;
  }

  /* ── Drawing ── */

  private draw() {
    const { parts, W, H, dpr } = this;
    const g = parts.teeth.getContext("2d");
    if (!g || !W) return;
    if (this.cloth && this.sheets.length) {
      this.view!.draw([{ sheet: this.sheets[0]!, hem: [0, 0, 0, 0], print: this.print }, { sheet: this.sheets[1]!, hem: [0, 0, 0, 0] }], this.lookNow);
      parts.cover.setAttribute("data-su-drawn", "");
    }
    this.measureEdges();
    if (!this.cloth || !this.sheets.length) {
      parts.cover.removeAttribute("data-su-drawn");
      this.edges.forEach((e, side) => {
        const far = side ? W + 60 : -60;
        let points = `${far}px -40px`;
        for (let j = 0; j < e.n; j++) points += `,${e.x[j]!.toFixed(1)}px ${e.y[j]!.toFixed(1)}px`;
        parts.flaps[side]!.style.clipPath = `polygon(${points},${far}px ${H + 40}px)`;
      });
    }
    parts.cover.setAttribute("data-su-live", "");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const at = { x: 0, y: 0, tx: 0, ty: 0 };
    const tint = this.lookNow.color.slice(0, 3).map((c) => Math.round(c * 255 * 0.52)).join(" ");
    const top = this.y0 - 6;
    const bottom = this.y1 + 6;
    const line = (side: number, inset: number, from: number, to: number, step = 5) => {
      for (let y = from; ; y = Math.min(to, y + step)) {
        this.on(side, y, at);
        const s = side ? 1 : -1;
        g.lineTo(at.x + at.ty * s * inset, at.y - at.tx * s * inset);
        if (y >= to) return;
      }
    };
    for (let side = 0; side < 2; side++) {
      // The tape the teeth sit on, and the seam that sews the cloth to it.
      g.beginPath();
      line(side, 4.5, -PAD, H + PAD);
      g.lineWidth = 9;
      g.lineCap = "butt";
      g.lineJoin = "round";
      g.strokeStyle = `rgb(${tint})`;
      g.stroke();
      g.beginPath();
      line(side, 9.4, -PAD, H + PAD);
      g.lineWidth = 1.2;
      g.strokeStyle = "rgb(0 0 0 / .32)";
      g.stroke();
      g.beginPath();
      line(side, 13.6, -PAD, H + PAD);
      g.setLineDash([4, 2.2]);
      g.lineWidth = 1.1;
      g.strokeStyle = "rgb(0 0 0 / .3)";
      g.stroke();
      g.translate(-0.4, -0.7);
      g.strokeStyle = "rgb(255 255 255 / .34)";
      g.stroke();
      g.translate(0.4, 0.7);
      g.setLineDash([]);
    }
    const sprite = (this.tooth ??= this.makeTooth());
    const apart = this.out > 0 || this.s >= 1;
    const slider = this.y;
    for (let y = this.y0, k = 0; y <= this.y1; y += PITCH, k++) {
      const side = k % 2;
      this.on(side, y, at);
      const s = side ? 1 : -1;
      // Across the seam from the tape; a tooth just let go tips outward.
      const above = slider - y;
      const tip = !apart && above > 0 ? Math.exp(-above / 11) * 0.5 * s : 0;
      // Outward along x, down the seam along y: the left teeth are the right ones mirrored, lit from the same side.
      const [c, n] = [Math.cos(tip) * dpr, Math.sin(tip) * dpr];
      const [ox, oy] = [at.ty * s, -at.tx * s];
      g.setTransform(ox * c - oy * n, ox * n + oy * c, at.tx * c - at.ty * n, at.tx * n + at.ty * c, dpr * at.x, dpr * at.y);
      g.drawImage(sprite, -3.2, -2.3, 11, 5);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // The end stops.
    const m = METALS[this.metal];
    const bar = (x: number, y: number, a: number, w: number, h: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      const shine = g.createLinearGradient(0, -h / 2, 0, h / 2);
      shine.addColorStop(0, m.high);
      shine.addColorStop(1, m.low);
      g.fillStyle = shine;
      g.shadowColor = "rgb(0 0 0 / .5)";
      g.shadowBlur = 2 * dpr;
      g.shadowOffsetY = dpr;
      g.beginPath();
      g.roundRect(-w / 2, -h / 2, w, h, 1.4);
      g.fill();
      g.restore();
    };
    for (let side = 0; side < 2; side++) {
      this.on(side, top, at);
      const s = side ? 1 : -1;
      bar(at.x + at.ty * s * 3.4, at.y - at.tx * s * 3.4, Math.atan2(-at.tx, at.ty), 7, 4);
    }
    // The box at the foot stays on the left half.
    this.on(0, bottom, at);
    bar(at.x + (apart ? -2 : 0), at.y, Math.atan2(-at.tx, at.ty), 15, 8);

    let sx = W / 2;
    let sy = slider;
    let turn = 0;
    if (this.out > 0) {
      this.on(0, this.y1, at);
      sx = at.x;
      sy = at.y;
      turn = Math.atan2(-at.tx, at.ty);
    }
    parts.slider.style.transform = `translate(${(sx - W / 2).toFixed(2)}px,${(sy - STOP).toFixed(2)}px) rotate(${turn.toFixed(4)}rad)`;
    parts.pull.style.transform = `rotate(${(this.angle - turn).toFixed(4)}rad) scale(${(1 + this.lift * 0.05).toFixed(3)})`;
  }

  /** One tooth, drawn once: a small cast block with a shine and a dent, its tip to the left. */
  private makeTooth(): HTMLCanvasElement {
    const k = this.dpr * 2;
    const cv = document.createElement("canvas");
    cv.width = 11 * k;
    cv.height = 5 * k;
    const g = cv.getContext("2d");
    if (!g) return cv;
    const m = METALS[this.metal];
    g.scale(k, k);
    g.shadowColor = "rgb(0 0 0 / .55)";
    g.shadowBlur = 0.8 * k;
    g.shadowOffsetY = 0.5 * k;
    const body = g.createLinearGradient(0, 0.7, 0, 4.2);
    body.addColorStop(0, m.high);
    body.addColorStop(0.45, m.mid);
    body.addColorStop(1, m.low);
    g.fillStyle = body;
    g.beginPath();
    g.roundRect(0.6, 0.7, 8.6, 3.2, [1.5, 0.6, 0.6, 1.5]);
    g.fill();
    g.shadowColor = "transparent";
    g.fillStyle = m.low;
    g.globalAlpha = 0.6;
    g.beginPath();
    g.ellipse(3, 2.4, 1, 0.6, 0, 0, Math.PI * 2);
    g.fill();
    return cv;
  }
}
