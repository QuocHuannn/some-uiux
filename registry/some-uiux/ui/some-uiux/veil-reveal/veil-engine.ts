/** @registry part-of="veil-reveal" */
import { CLOTH_HZ, ClothSheet, ClothView, EYE, type ClothLook } from "@/lib/some-uiux/cloth";

/*
 * The veil: one loose sheet laid over a box, wider than it by a hand's breadth. A hand can lift it, drag it, let it fall
 * back or pull it off; the page can take it off or lay it back. Folded over itself it lies on itself and never passes
 * through. No React here: the component passes the pointer and the state, and hears when a hand wants it off.
 */

// Adapted from inkspireadi/fabric-kit (MIT, Copyright (c) 2026 Aditya Sur) lib/fabricui/veil.js at 62a2969.
// Rewritten for some-uiux: typed, drawn by lib/some-uiux/cloth, leaves by the side with room, can be turned round halfway.

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** How far the cloth hangs over the box on every side, px. */
export const OVER = 10;
/** A layer of cloth on another, px. */
const THICK = 3.4;
/** How high a pinch rises, and how high the cloth comes up over a resting pointer, px. */
const PINCH = 26;
const HOVER = 7;
const TIP = 24;

/** The creases it rests in, as curves over the cloth: start, bend and end as shares of its size, then height and width in px. */
const CREASES = [
  [0.02, 0.92, 0.34, 0.56, 0.68, 0.06, 8.5, 9.5],
  [0.34, 1, 0.62, 0.72, 0.98, 0.46, 7, 9],
  [0.7, 0.02, 0.8, 0.36, 0.99, 0.74, 5.2, 8],
  [0.01, 0.2, 0.16, 0.36, 0.36, 0.1, 5, 7.5],
  [0.1, 1, 0.24, 0.8, 0.46, 0.76, 4.4, 7],
  [0.5, 0.46, 0.66, 0.36, 0.82, 0.2, 3.6, 7],
] as const;

export interface VeilParts {
  /** The box the veil lies over. */
  panel: HTMLElement;
  /** Holds the canvas; the engine gives it its size. */
  host: HTMLElement;
}

export interface VeilCalls {
  /** A hand pulled it off, or tapped it. Answer with setOpen(true), or back(). */
  onOff: (by: "drag" | "tap") => void;
  /** The canvas shows cloth (true), or the still cover has to (false). */
  onDrawn: (drawn: boolean) => void;
  /** It has come to rest: gone, or lying there. */
  onRest: (open: boolean) => void;
}

interface Hand {
  points: number[];
  weight: number[];
  /** Each point from the hand, x and y. */
  off: number[];
  x: number;
  y: number;
  z: number;
  vz: number;
  up: number;
  fromX: number;
  fromY: number;
}

type Way = { kind: "peel"; t: number; ms: number; x: number; y: number; dx: number; dy: number } | { kind: "whip"; t: number; ms: number; x: number; y: number; dx: number; dy: number } | { kind: "throw"; t: number; ms: number; vx: number; vy: number };

export class VeilEngine {
  private view: ClothView | null;
  private sheet: ClothSheet | null = null;
  private W = 0;
  private H = 0;
  private dpr = 1;
  /** Canvas past the box: left, top, right, bottom. */
  private room: [number, number, number, number] = [0, 0, 0, 0];
  private look: ClothLook = { color: [0.5, 0.5, 0.5] };
  private state: "on" | "leaving" | "off";
  private alpha: number;
  private fade: { from: number; to: number; t: number; ms: number } | null = null;
  private hand: Hand | null = null;
  private way: Way | null = null;
  /** Share of the way back after it was let go, 0 to 1. */
  private homing = 1;
  private hover = { on: false, h: 0, x: 0, y: 0, tx: 0, ty: 0 };
  private pointer = { x: 0, y: 0, samples: [] as { x: number; y: number; t: number }[] };
  private floor = new Float32Array(0);
  /** How high the layers under each point reach. */
  private pile = new Float32Array(0);
  private ceiling = new Float32Array(0);
  private rank = new Float32Array(0);
  private head = new Int32Array(4096);
  private next = new Int32Array(0);
  private raf = 0;
  private last = 0;
  private quiet = 0;
  private seen = true;
  private cut: ((x: number, y: number) => boolean) | null = null;
  /** Lies still, whatever happens: for people who asked for no motion. */
  still = false;

  constructor(
    private parts: VeilParts,
    private calls: VeilCalls,
    open: boolean,
  ) {
    this.state = open ? "off" : "on";
    this.alpha = open ? 0 : 1;
    this.view = new ClothView(parts.host, (lost) => {
      if (lost) this.calls.onDrawn(false);
      else this.layout(true);
    });
  }

  get cloth() {
    return !!this.view?.ok;
  }

  /** The canvas with the cloth on it, while it can draw. */
  get canvas() {
    return this.cloth && this.sheet ? this.view!.canvas : null;
  }

  /** Lays it out for the box as it is now and draws at once, for a page that is about to be printed. */
  now() {
    this.layout();
    this.draw();
  }

  dress(look: ClothLook) {
    this.look = look;
    this.wake();
  }

  layout(force = false) {
    const { panel, host } = this.parts;
    const W = panel.offsetWidth;
    const H = panel.offsetHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    host.style.inset = "0px";
    const room = roomAround(panel);
    const same = W === this.W && H === this.H && dpr === this.dpr;
    const moved = room.some((v, i) => v !== this.room[i]);
    host.style.inset = `${-room[1]}px ${-room[2]}px ${-room[3]}px ${-room[0]}px`;
    if (!force && same && !moved) return;
    this.room = room;
    this.W = W;
    this.H = H;
    this.dpr = dpr;
    if (!this.cloth || W < 24 || H < 24) {
      this.sheet = null;
      this.calls.onDrawn(false);
      return;
    }
    this.view!.resize(W + room[0] + room[2], H + room[1] + room[3], dpr);
    if (this.sheet) this.view!.drop(this.sheet);
    const box = { x: room[0] - OVER, y: room[1] - OVER, w: W + 2 * OVER, h: H + 2 * OVER };
    const spacing = clamp(Math.sqrt((box.w * box.h) / 1700), 6.5, 20);
    const sheet = (this.sheet = new ClothSheet(box, { spacing, bend: 0.2, height: restHeight(box.w, box.h) }));
    this.floor = new Float32Array(sheet.n);
    this.pile = new Float32Array(sheet.n);
    this.ceiling = new Float32Array(sheet.n).fill(1e9);
    this.rank = new Float32Array(sheet.n);
    this.next = new Int32Array(sheet.n);
    this.hand = null;
    this.way = null;
    this.homing = 1;
    this.hover.h = 0;
    if (this.state === "leaving") this.finish();
    this.draw();
    this.calls.onDrawn(true);
    this.wake();
  }

  /* ── What the page asks for ── */

  setOpen(open: boolean) {
    if (open === (this.state !== "on")) return;
    if (!this.sheet || this.still) {
      // The component fades the whole cover; the cloth stays as it lies.
      this.finish();
      if (!open || this.still) this.alpha = 1;
      this.state = open ? "off" : "on";
      this.draw();
      this.calls.onRest(open);
      return;
    }
    if (open) this.takeOff();
    else this.layBack();
    this.wake();
  }

  /** The page keeps it on: it falls back into place. */
  back() {
    if (this.state !== "on") return;
    this.hand = null;
    this.homing = 0;
    this.wake();
  }

  private takeOff() {
    const s = this.sheet!;
    this.state = "leaving";
    this.hover.on = false;
    const h = this.hand;
    if (h) {
      // Already in a hand: thrown the way it was going, or snatched off to the nearer side.
      const [vx, vy] = this.velocity();
      const speed = Math.hypot(vx, vy);
      const dx = h.x - (this.room[0] + this.W / 2);
      const dy = h.y - (this.room[1] + this.H / 2);
      const far = Math.hypot(dx, dy) || 1;
      if (this.pointer.samples.length > 1 && (speed > 160 || far > this.W * 0.3)) {
        const [ux, uy] = speed > 160 ? [vx / speed, vy / speed] : [dx / far, dy / far];
        const v = Math.max(speed, 950);
        this.way = { kind: "throw", t: 0, ms: 640, vx: ux * v, vy: uy * v };
      } else {
        const reach = s.box.w * 0.8 + 200;
        this.way = { kind: "whip", t: 0, ms: 660, x: h.x, y: h.y, dx: (dx < 0 ? -1 : 1) * reach, dy: clamp(dy / this.H, -0.5, 0.5) * reach * 0.3 };
      }
    } else this.peel();
    const ms = this.way!.ms;
    const wait = this.way!.kind === "peel" ? 0.7 : this.way!.kind === "whip" ? 0.46 : 0.36;
    this.fade = { from: this.alpha, to: 0, t: -wait * ms, ms: ms * (1 - wait) };
  }

  /** The hem furthest from the open side is lifted, rolled over the rest and drawn off. */
  private peel() {
    const s = this.sheet!;
    const { nx, ny, p, rest, box, n } = s;
    const [l, t, r, b] = this.room;
    const down = b >= 70 || b >= Math.max(l, t, r);
    const side = down ? 0 : r >= Math.max(l, t) ? 1 : l >= t ? -1 : 0;
    const dirX = side;
    const dirY = side ? 0 : down ? 1 : -1;
    const points: number[] = [];
    const count = side ? ny : nx;
    for (let i = 0; i < count; i++) points.push(side ? i * nx + (side > 0 ? 0 : nx - 1) : (down ? 0 : ny - 1) * nx + i);
    const middle = points[Math.round(count / 2)]!;
    const hand = this.hold(middle);
    hand.points = points;
    // Held firmest in the middle: the corners come after and curl.
    hand.weight = points.map((_, i) => 0.16 + 0.5 * (1 - Math.abs(i / (count - 1) - 0.5) * 2) ** 1.5);
    hand.off = points.flatMap((k) => [(p[3 * k]! - hand.x) * (side ? 1 : 0.97), (p[3 * k + 1]! - hand.y) * (side ? 0.97 : 1)]);
    // What is rolled over lies on what it is rolled over.
    for (let k = 0; k < n; k++) this.rank[k] = -(rest[3 * k]! * dirX + rest[3 * k + 1]! * dirY);
    const reach = 2 * (side ? box.w : box.h) + 120;
    this.way = { kind: "peel", t: 0, ms: 1000, x: hand.x, y: hand.y, dx: dirX * reach, dy: dirY * reach };
    const from = side ? hand.x : hand.y;
    const dir = side || dirY;
    // Still lying: everything past the fold, which is halfway between the hem's place and the hem.
    this.cut = (x, y) => {
      const at = this.hand ? (side ? this.hand.x : this.hand.y) : 0;
      return ((side ? x : y) - ((from + at) / 2 + dir * 4)) * dir > 0;
    };
  }

  private layBack() {
    const s = this.sheet!;
    this.hand = null;
    this.way = null;
    this.cut = null;
    this.state = "on";
    this.homing = 0.72;
    if (this.alpha < 0.25) {
      // From above, one side first, so it lands like a bed sheet.
      s.place((k, rest, out) => {
        const u = (rest[k]! - s.box.x) / s.box.w;
        const v = (rest[k + 1]! - s.box.y) / s.box.h;
        out[k] = rest[k]!;
        out[k + 1] = rest[k + 1]! - 10 * (1 - v);
        out[k + 2] = rest[k + 2]! + 52 + 44 * u + 9 * Math.sin(u * 8 + v * 2.4) + 6 * Math.sin(v * 7 - u * 3);
      });
      this.alpha = 0;
    }
    this.fade = { from: this.alpha, to: 1, t: 0, ms: 150 };
  }

  private finish() {
    this.state = "off";
    this.alpha = 0;
    this.fade = null;
    this.hand = null;
    this.way = null;
    this.cut = null;
  }

  /* ── Hands ── */

  /** The pointer over the box, in px of the box; null when it left. */
  point(at: { x: number; y: number } | null) {
    if (!this.sheet || this.still || this.state !== "on") return;
    const h = this.hover;
    h.on = !!at && !this.hand;
    if (at) {
      h.tx = at.x + this.room[0];
      h.ty = at.y + this.room[1];
      if (h.h < 0.05) {
        h.x = h.tx;
        h.y = h.ty;
      }
    }
    this.wake();
  }

  grab(x: number, y: number, t: number): boolean {
    if (!this.sheet || this.still || this.state !== "on" || this.hand) return false;
    this.pointer = { x: x + this.room[0], y: y + this.room[1], samples: [] };
    this.sample(t);
    this.hover.on = false;
    let best = 0;
    let near = Infinity;
    const { shown, n } = this.sheet;
    for (let k = 0; k < n; k++) {
      const [px, py] = this.seenAt(shown[3 * k]!, shown[3 * k + 1]!, shown[3 * k + 2]!);
      const d = (px - this.pointer.x) ** 2 + (py - this.pointer.y) ** 2;
      if (d < near) {
        near = d;
        best = k;
      }
    }
    this.hold(best);
    this.wake();
    return true;
  }

  dragTo(x: number, y: number, t: number) {
    this.pointer.x = x + this.room[0];
    this.pointer.y = y + this.room[1];
    this.sample(t);
    this.wake();
  }

  /** Let go: off when it was tapped, flung or mostly off already, else back where it lay. */
  release(how: "tap" | "drop" | "cancel", t: number) {
    if (!this.hand || this.way) return;
    if (how === "drop") {
      const last = this.pointer.samples.at(-1);
      if (last && t - last.t > 90) this.pointer.samples = [last];
    }
    const [vx, vy] = this.velocity();
    if (how === "tap") this.calls.onOff("tap");
    else if (how === "drop" && (Math.hypot(vx, vy) > 720 || this.covered() < 0.55)) this.calls.onOff("drag");
    else this.back();
  }

  private sample(t: number) {
    const s = this.pointer.samples;
    s.push({ x: this.pointer.x, y: this.pointer.y, t });
    while (s.length > 2 && t - s[0]!.t > 90) s.shift();
  }

  private velocity(): [number, number] {
    const s = this.pointer.samples;
    const a = s[0];
    const b = s.at(-1);
    if (!a || !b || b.t - a.t < 4) return [0, 0];
    return [((b.x - a.x) / (b.t - a.t)) * 1000, ((b.y - a.y) / (b.t - a.t)) * 1000];
  }

  /** Pinches the cloth at a point; its neighbours come along. */
  private hold(i: number): Hand {
    const { p, rest, n } = this.sheet!;
    const hand: Hand = { points: [], weight: [], off: [], x: p[3 * i]!, y: p[3 * i + 1]!, z: p[3 * i + 2]!, vz: 0, up: PINCH, fromX: p[3 * i]!, fromY: p[3 * i + 1]! };
    for (let k = 0; k < n; k++) {
      const d = Math.hypot(rest[3 * k]! - rest[3 * i]!, rest[3 * k + 1]! - rest[3 * i + 1]!);
      // The nearer to the hand in the weave, the higher it lies where cloth meets cloth. Set once: the order never flips.
      this.rank[k] = -d;
      if (d > 17) continue;
      hand.points.push(k);
      hand.weight.push(k === i ? 1 : 0.55 * Math.exp((-d * d) / 110));
      hand.off.push((p[3 * k]! - hand.x) * 0.7, (p[3 * k + 1]! - hand.y) * 0.7);
    }
    this.hand = hand;
    this.homing = 0;
    return hand;
  }

  private seenAt(x: number, y: number, z: number): [number, number] {
    const [mx, my] = [(this.W + this.room[0] + this.room[2]) / 2, (this.H + this.room[1] + this.room[3]) / 2];
    const k = EYE / (EYE - z);
    return [mx + (x - mx) * k, my + (y - my) * k];
  }

  /** Share of the box still under cloth. */
  private covered(): number {
    const { p, n, sx, sy } = this.sheet!;
    const [cols, rows] = [12, 8];
    const hit = new Uint8Array(cols * rows);
    const cw = this.W / cols;
    const ch = this.H / rows;
    const [rx, ry] = [Math.ceil(sx / cw / 2), Math.ceil(sy / ch / 2)];
    for (let k = 0; k < n; k++) {
      const cx = Math.floor((p[3 * k]! - this.room[0]) / cw);
      const cy = Math.floor((p[3 * k + 1]! - this.room[1]) / ch);
      for (let y = cy - ry + 1; y < cy + ry; y++) for (let x = cx - rx + 1; x < cx + rx; x++) if (x >= 0 && y >= 0 && x < cols && y < rows) hit[y * cols + x] = 1;
    }
    return hit.reduce((sum, v) => sum + v, 0) / hit.length;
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
    this.sheet = null;
  }

  /* ── The loop ── */

  private wake() {
    this.quiet = 0;
    if (this.still) this.draw();
    if (this.raf || this.still || !this.seen || !this.sheet || !this.cloth) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = 0;
    const s = this.sheet;
    if (!s || !this.cloth) return;
    const dt = clamp((now - this.last) / 1000, 0.001, 0.034);
    this.last = now;
    if (this.fade) {
      const f = this.fade;
      f.t += dt * 1000;
      const t = clamp(f.t / f.ms, 0, 1);
      this.alpha = f.from + (f.to - f.from) * smooth(t);
      if (t >= 1) {
        this.fade = null;
        if (this.state === "leaving") this.finish();
      }
    }
    const h = this.hover;
    const lift = h.on && !this.hand && this.state === "on" ? HOVER : 0;
    h.h += (lift - h.h) * (1 - Math.exp(-dt * 9));
    if (h.on) {
      const k = 1 - Math.exp(-dt * 14);
      h.x += (h.tx - h.x) * k;
      h.y += (h.ty - h.y) * k;
    }
    // Back into place: a whisper at first, so it drifts and settles rather than snaps.
    if (this.state === "on" && !this.hand) this.homing = Math.min(1, this.homing + dt / 1.35);
    if (this.state !== "off") this.move(dt);
    this.draw();
    const busy = this.hand || this.way || this.fade || this.homing < 1 || Math.abs(h.h - lift) > 0.03 || (h.on && Math.hypot(h.tx - h.x, h.ty - h.y) > 0.3) || (this.state !== "off" && s.stir > 0.005);
    this.quiet = busy ? 0 : this.quiet + 1;
    if (this.state === "off" || this.quiet > 14) {
      this.quiet = 0;
      this.calls.onRest(this.state === "off");
      return;
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  private move(dt: number) {
    const s = this.sheet!;
    const { p, rest, n } = s;
    const hand = this.hand;
    let [tx, ty] = [0, 0];
    if (hand) {
      const w = this.way;
      if (!w) {
        // Where the pinch has to be for the eye to see it under the pointer.
        const [mx, my] = [(this.W + this.room[0] + this.room[2]) / 2, (this.H + this.room[1] + this.room[3]) / 2];
        const k = (EYE - hand.z) / EYE;
        tx = mx + (this.pointer.x - mx) * k;
        ty = my + (this.pointer.y - my) * k;
      } else {
        w.t += dt * 1000;
        const t = clamp(w.t / w.ms, 0, 1);
        if (w.kind === "throw") {
          tx = hand.fromX + w.vx * dt;
          ty = hand.fromY + w.vy * dt;
          w.vx *= Math.exp(-dt * 1.1);
          w.vy *= Math.exp(-dt * 1.1);
          hand.up = PINCH + 30;
        } else if (w.kind === "whip") {
          const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
          tx = w.x + w.dx * e;
          ty = w.y + w.dy * e;
          hand.up = PINCH + 40 * t;
        } else {
          // The hem goes up and over, then down onto the cloth it rolls over.
          const e = t * t * (2.2 - 1.2 * t);
          tx = w.x + w.dx * e;
          ty = w.y + w.dy * e;
          hand.up = 8 + 34 * Math.sin(Math.PI * Math.min(1, e * 1.5));
        }
      }
    }
    const step = 1 / CLOTH_HZ;
    const home = this.state === "on" && !hand ? 0.3 * (0.012 + 0.988 * this.homing ** 3) : 0;
    const { floor, ceiling, pile } = this;
    let stacked = false;
    s.advance(
      dt,
      {
        grip: 0.1,
        floor,
        ceiling,
        hold: hand
          ? (q) => {
              for (let i = 0; i < hand.points.length; i++) {
                const a = 3 * hand.points[i]!;
                const w = hand.weight[i]!;
                q[a] = q[a]! + (hand.x + hand.off[2 * i]! - q[a]!) * w;
                q[a + 1] = q[a + 1]! + (hand.y + hand.off[2 * i + 1]! - q[a + 1]!) * w;
                q[a + 2] = q[a + 2]! + (hand.z - q[a + 2]!) * w;
              }
            }
          : undefined,
      },
      (share) => {
        // Where cloth meets cloth, once a frame: the layers hardly move within one.
        if (!stacked) {
          stacked = true;
          if (hand || this.way || (this.homing < 1 && this.state === "on")) this.stack();
          else {
            ceiling.fill(1e9);
            pile.fill(0);
          }
        }
        if (hand) {
          hand.x = hand.fromX + (tx - hand.fromX) * share;
          hand.y = hand.fromY + (ty - hand.fromY) * share;
          hand.vz += (-68 * hand.vz - 1440 * (hand.z - hand.up)) * step;
          hand.z += hand.vz * step;
        }
        const h = this.hover;
        for (let k = 0; k < n; k++) {
          const a = 3 * k;
          // Its creases hold it up only where it still lies as it was laid.
          const gone = Math.hypot(p[a]! - rest[a]!, p[a + 1]! - rest[a + 1]!);
          let low = rest[a + 2]! * smooth(clamp(1 - (gone - 3) / 14, 0, 1));
          let loose = 1;
          if (h.h > 0.02) {
            const d = Math.hypot(p[a]! - h.x, p[a + 1]! - h.y);
            if (d < TIP) low = Math.max(low, low * 0.4 + h.h * smooth(1 - d / TIP));
            loose = 1 - 0.7 * (h.h / HOVER) * Math.exp((-d * d) / 1400);
          }
          floor[k] = Math.max(low, pile[k]!);
          const w = home * loose;
          if (w > 0.0004) {
            p[a] = p[a]! + (rest[a]! - p[a]!) * w;
            p[a + 1] = p[a + 1]! + (rest[a + 1]! - p[a + 1]!) * w;
          } else if (this.cut?.(rest[a]!, rest[a + 1]!)) {
            p[a] = p[a]! + (rest[a]! - p[a]!) * 0.3;
            p[a + 1] = p[a + 1]! + (rest[a + 1]! - p[a + 1]!) * 0.3;
          }
        }
      },
    );
    if (hand) {
      hand.fromX = tx;
      hand.fromY = ty;
    }
  }

  /** Cloth on cloth: each point lies a thread's width over the layer under it, and under the layer over it. */
  private stack() {
    const { p, n, nx, sx } = this.sheet!;
    const { pile, ceiling, rank, head, next } = this;
    const cell = sx * 1.1;
    const reach = sx * 1.6;
    const soft = 1 / (2 * (sx * 0.75) ** 2);
    const key = (x: number, y: number) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) & 4095;
    head.fill(-1);
    for (let k = 0; k < n; k++) {
      const h = key(Math.floor(p[3 * k]! / cell), Math.floor(p[3 * k + 1]! / cell));
      next[k] = head[h]!;
      head[h] = k;
    }
    const span = Math.ceil(reach / cell);
    for (let k = 0; k < n; k++) {
      const x = p[3 * k]!;
      const y = p[3 * k + 1]!;
      const col = k % nx;
      const row = (k / nx) | 0;
      const gx = Math.floor(x / cell);
      const gy = Math.floor(y / cell);
      let [under, underZ, over, overZ] = [0, 0, 0, 0];
      for (let ox = -span; ox <= span; ox++)
        for (let oy = -span; oy <= span; oy++)
          for (let j = head[key(gx + ox, gy + oy)]!; j !== -1; j = next[j]!) {
            if (Math.abs((j % nx) - col) <= 2 && Math.abs(((j / nx) | 0) - row) <= 2) continue;
            const higher = rank[j]! - rank[k]!;
            if (higher > -0.05 && higher < 0.05) continue;
            const d = (p[3 * j]! - x) ** 2 + (p[3 * j + 1]! - y) ** 2;
            if (d > reach * reach) continue;
            const w = Math.exp(-d * soft);
            if (higher < 0) {
              under += w;
              underZ += w * p[3 * j + 2]!;
            } else {
              over += w;
              overZ += w * p[3 * j + 2]!;
            }
          }
      ceiling[k] = 1e9;
      pile[k] = under > 1e-3 ? (underZ / under + THICK) * smooth(Math.min(1, under / 0.9)) : 0;
      if (over > 0.3) {
        const top = overZ / over - THICK * smooth(Math.min(1, over / 0.9));
        if (top > pile[k]!) ceiling[k] = top;
      }
    }
  }

  private draw() {
    if (!this.sheet || !this.cloth) return;
    const [l, t, r, b] = this.room;
    const edge = (v: number) => (v > 44 ? 34 : 0);
    this.view!.draw([{ sheet: this.sheet }], { ...this.look, alpha: this.alpha, feather: [edge(l), edge(t), edge(r), edge(b)] });
  }
}

/** Height of the cloth as it was laid: the creases over a faint swell. */
export function restHeight(w: number, h: number) {
  const scale = clamp(Math.sqrt(w * h) / 300, 0.75, 1.7);
  return (x: number, y: number) => {
    // Broad, uneven swells that run with the longest crease, then the creases themselves.
    const run = (x * 0.62 + y * 0.78) / scale;
    const across = (x * 0.78 - y * 0.62) / scale;
    let z = 5 + scale * (2.6 * Math.sin(run * 0.052 + 1.3 * Math.sin(across * 0.012)) + 1.5 * Math.sin(run * 0.097 + across * 0.021 + 2) + 0.9 * Math.sin(across * 0.047 + run * 0.02));
    for (const [x0, y0, x1, y1, x2, y2, high, wide] of CREASES) {
      let near = Infinity;
      let at = 0;
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
        const d = ((a * x0 + b * x1 + c * x2) * w - x) ** 2 + ((a * y0 + b * y1 + c * y2) * h - y) ** 2;
        if (d < near) {
          near = d;
          at = t;
        }
      }
      z += high * scale * Math.sin(Math.PI * clamp(at, 0.02, 0.98)) ** 0.7 * Math.exp(-near / (2 * (wide * scale) ** 2));
    }
    return z;
  };
}

/** Room for loose cloth around `el` before it would widen a page or be cut by a box around it, px: left, top, right, bottom. */
function roomAround(el: HTMLElement): [number, number, number, number] {
  const box = el.getBoundingClientRect();
  const k = el.offsetWidth ? box.width / el.offsetWidth : 1;
  const page = document.documentElement;
  let [l, t, r, b] = [0, -window.scrollY, page.clientWidth, Math.max(page.scrollHeight, page.clientHeight) - window.scrollY];
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(p);
    if (overflowX === "visible" && overflowY === "visible") continue;
    const q = p.getBoundingClientRect();
    [l, t, r, b] = [Math.max(l, q.left + p.clientLeft), Math.max(t, q.top + p.clientTop), Math.min(r, q.left + p.clientLeft + p.clientWidth), Math.min(b, q.top + p.clientTop + p.clientHeight)];
    break;
  }
  const most = (v: number, max: number) => Math.round(clamp(v / k, 0, max));
  return [most(box.left - l, 150), most(box.top - t, 110), most(r - box.right, 150), most(b - box.bottom, 150)];
}
