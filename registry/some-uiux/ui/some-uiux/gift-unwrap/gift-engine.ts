/** @registry part-of="gift-unwrap" */
/** Moves the present: the ribbon as a rope, the bow giving way, the lid coming off and the content rising. Writes to the drawing that is there. */
import { clamp, END_LENGTH, KNOT, lid, LID_FACES, LID_ON, LINKS, loop, mix, REST, strip, TONES, VIEW, type LidPose, type Quad, type Strip, type V2 } from "./gift-model";
import { localRect } from "@/lib/some-uiux/utils";

/* Adapted from sumithprabhu/antics (MIT, Copyright (c) 2026 antics contributors) packages/antics/src/components/gift-box-ribbon-pull/index.tsx at eaecc2e.
   Rewritten for some-uiux: one clock for lid, box and content that runs both ways, both ends simulated, and the two become one
   ribbon that stays in the hand once the knot is open. */

/** Room kept under the content for the open box, px. */
export const PEEK = 138;
/** Size of the open box, px per unit, and the space under its floor. */
const OPEN_SCALE = 0.86;
const UNDER_FLOOR = 50;
/** Ribbon that has to come through the knot before it opens, units. */
const GIVE = 78;
/** Seconds: an end pulled for you, and everything after the knot is open. */
const AUTO = 0.46;
const END = 1.75;
const STEP = 1 / 120;

const ease = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** From 0 to 1 with a little too much, `t` seconds after it was let go. */
const spring = (t: number, w: number, z: number) => {
  if (t <= 0) return 0;
  const d = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t));
};

/** The lid pops up by `high`, turns over its back edge and comes to lean behind the box. */
export function lidAt(t: number, high: number): LidPose {
  const up = high * out(part(t, 0.2, 0.52));
  const fall = part(t, 0.5, 0.94);
  const along = ease(part(t, 0.3, 0.94));
  const after = Math.max(0, t - 0.94);
  const rock = after ? Math.exp(-after * 7) * Math.sin(after * 21) : 0;
  return {
    at: [30 * along, mix(up, -14, fall * fall) + Math.abs(rock) * 7, -118 * along],
    tip: 1.22 * ease(part(t, 0.4, 0.96)) + rock * 0.05,
    roll: -0.13 * ease(part(t, 0.34, 0.9)) + 0.1 * Math.sin(Math.PI * part(t, 0.2, 0.9)) + rock * 0.06,
  };
}

/** Length of each link as the ends lie at rest. */
const CHORDS = REST.map((p) => p.slice(1).map((q, i) => Math.hypot(q[0] - p[i]![0], q[1] - p[i]![1])));

interface Rope {
  x: Float64Array;
  y: Float64Array;
  px: Float64Array;
  py: Float64Array;
}
const rope = (p: readonly V2[]): Rope => {
  const [x, y] = [Float64Array.from(p, (q) => q[0]), Float64Array.from(p, (q) => q[1])];
  return { x, y, px: x.slice(), py: y.slice() };
};
const points = (r: Rope) => Array.from(r.x, (x, i): V2 => [x, r.y[i]!]);

export type Side = 0 | 1;
export type By = "drag" | "tap" | "button";

export class GiftEngine {
  still = false;
  /** tied: the bow is there. loose: the ribbon is off and still in view. gone: neither. */
  private mode: "tied" | "loose" | "gone" = "tied";
  private open: boolean;
  /** Seconds since the knot gave, held between 0 and END; it runs back to wrap. */
  private t = 0;
  private ends: [Rope, Rope] = [rope(REST[0]!), rope(REST[1]!)];
  private one: Rope | null = null;
  private link = 1;
  private turned = 0;
  private free = 0;
  private side: Side = 1;
  private hold: { x: number; y: number } | null = null;
  /** Seconds into pulling by itself, or -1. */
  private auto = -1;
  private from: V2 = [0, 0];
  /** Share of the ribbon that has come through the knot. */
  private slip = 0;
  private told = false;
  private size = { x: 1, v: 0 };
  private nod = { x: 0, v: 0 };
  private raf = 0;
  private last = 0;
  private left = 0;
  private seen = true;
  private box = { w: 1, h: 1, scale: 1, floor: 0, high: 84, cw: 1, ch: 1, cx: 0, cy: 0 };
  private part: (name: string) => SVGElement;
  private all: (name: string) => SVGElement[];

  constructor(
    private stage: HTMLElement,
    private content: HTMLElement,
    private on: { pulled: () => void; opened: () => void },
    open: boolean,
  ) {
    const found = new Map<string, SVGElement[]>();
    // Not the parts of another present inside this one.
    stage.querySelectorAll<SVGElement>(":scope > svg, :scope > svg [data-su-part]").forEach((el) => {
      const name = el.dataset.suPart!;
      found.set(name, [...(found.get(name) ?? []), el]);
    });
    this.part = (name) => found.get(name)![0]!;
    this.all = (name) => found.get(name) ?? [];
    this.open = open;
    if (open) this.finish();
  }

  /** Measures the stage again: a new width, or content of another size. */
  layout() {
    const [s, c] = [this.stage, this.content];
    const svg = localRect(this.part("top"), s);
    const k = svg.width / VIEW.width || 1;
    // The lid flies as high as it can without leaving the stage: a card round it may cut what is outside.
    const high = clamp(84 + (s.clientHeight - 292) * 0.4, 84, 114);
    this.box = { w: s.clientWidth, h: s.clientHeight, scale: k, floor: svg.top + VIEW.top * k, high, cw: c.offsetWidth || 1, ch: c.offsetHeight || 1, cx: c.offsetLeft + c.offsetWidth / 2, cy: c.offsetTop + c.offsetHeight / 2 };
    this.draw();
  }

  see(seen: boolean) {
    this.seen = seen;
    if (seen) return this.wake();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    // Nobody is looking: it is simply done.
    this.release();
    this.finish();
    this.draw();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** From the screen to the drawing's units. */
  local(e: { clientX: number; clientY: number }): { x: number; y: number } {
    const r = this.part("top").getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * VIEW.width - VIEW.left, y: ((e.clientY - r.top) / r.height) * VIEW.height - VIEW.top };
  }

  get tied() {
    return this.mode === "tied" && !this.open;
  }

  /** So much ribbon has come through that the knot gives. */
  get through() {
    return this.slip >= 0.98;
  }

  end(side: Side): V2 {
    return [this.ends[side].x[LINKS - 1]!, this.ends[side].y[LINKS - 1]!];
  }

  /** The pointer came over it: the bow nods, the long end lifts. */
  nudge() {
    if (!this.tied || this.still || this.hold || this.auto >= 0) return;
    this.nod.v += 1.3;
    const r = this.ends[1];
    for (let i = 4; i < LINKS; i++) {
      r.px[i]! -= i * 0.045;
      r.py[i]! += i * 0.05;
    }
    this.wake();
  }

  grab(side: Side) {
    this.side = side;
    this.auto = -1;
  }

  drag(x: number, y: number) {
    this.hold = { x, y };
    this.wake();
  }

  /** Lets go. `dropped` by the hand: a flick can be over before a frame has seen it. */
  release(dropped = false) {
    if (dropped && this.hold && this.mode === "tied" && !this.told && Math.hypot(this.hold.x - KNOT[0], this.hold.y - KNOT[1]) - END_LENGTH[this.side] >= GIVE) {
      this.slip = 1;
      this.told = true;
      this.on.pulled();
    }
    this.hold = null;
    this.wake();
  }

  /** The knot was opened and the page kept it shut: the bow ties itself again. */
  back() {
    if (this.open) return;
    this.hold = null;
    this.auto = -1;
    this.told = false;
    this.wake();
  }

  setOpen(open: boolean) {
    if (open === this.open) return;
    this.open = open;
    if (this.still || !this.seen) {
      this.release();
      this.finish();
      return this.draw();
    }
    if (open) {
      if (this.mode !== "tied") {
        // Called back while it was being wrapped.
      } else if (this.through) this.untie();
      else {
        this.hold = null;
        this.side = 1;
        this.auto = 0;
        this.from = this.end(1);
      }
    } else {
      this.hold = null;
      this.auto = -1;
      this.told = false;
    }
    this.draw();
    this.wake();
  }

  /** Puts everything where it ends up. */
  finish() {
    this.auto = -1;
    this.hold = null;
    this.one = null;
    this.slip = 0;
    this.told = false;
    this.t = this.open ? END : 0;
    if (this.open) this.mode = "gone";
    else this.tie(true);
  }

  private tie(still: boolean) {
    this.mode = "tied";
    this.one = null;
    this.slip = 0;
    this.told = false;
    this.nod = { x: 0, v: 0 };
    this.size = { x: still ? 1 : 0.06, v: 0 };
    // The ends are drawn out of the knot.
    this.ends = [0, 1].map((i) => rope(still ? REST[i]! : REST[i]!.map(([x, y], k): V2 => [mix(KNOT[0], x, 0.12) + Math.sin(k) * 0.6, mix(KNOT[1], y, 0.12)]))) as [Rope, Rope];
  }

  /** The knot gives: from here on both ends are one ribbon. */
  private untie() {
    const [a, b] = this.ends;
    const line = [...points(a).reverse(), ...points(b).slice(1)];
    this.one = rope(line);
    line.forEach((_, i) => {
      const [r, k] = i < LINKS ? [a, LINKS - 1 - i] : [b, i - LINKS + 1];
      this.one!.px[i] = r.px[k]!;
      this.one!.py[i] = r.py[k]!;
    });
    this.link = (END_LENGTH[0] + END_LENGTH[1] + GIVE) / (line.length - 1);
    this.mode = "loose";
    if (this.auto >= 0) this.hold = null;
    this.auto = -1;
    this.free = 0;
    this.turned = 0;
    this.slip = 0;
    this.on.opened();
  }

  wake() {
    if (this.raf || !this.seen) return;
    this.last = performance.now();
    const frame = (now: number) => {
      this.raf = 0;
      const dt = clamp((now - this.last) / 1000, 0.001, 0.05);
      this.last = now;
      const busy = this.step(dt);
      this.draw();
      if (busy && this.seen && !this.raf) this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  private step(dt: number): boolean {
    let busy = false;
    if (this.still) {
      // Only the hand moves it.
      if (this.tied && !this.hold) {
        this.tie(true);
        return false;
      }
    }
    if (this.mode === "tied") {
      if (this.auto >= 0) {
        this.auto = Math.min(1, this.auto + dt / AUTO);
        const u = this.auto * this.auto * (1.6 - 0.6 * this.auto);
        const far = END_LENGTH[1] + GIVE + 8;
        const bow = Math.sin(Math.PI * this.auto) * 16;
        this.hold = { x: mix(this.from[0], KNOT[0] + 0.66 * far, u) + bow * 0.6, y: mix(this.from[1], KNOT[1] + 0.75 * far, u) + bow };
      }
      this.pull(dt);
      if (this.slip >= 1) {
        if (this.open) this.untie();
        else if (!this.told) {
          this.told = true;
          this.on.pulled();
        }
      }
    } else if (this.open ? this.t < END : this.t > 0) {
      busy = true;
      // Wrapping is quicker, and does not wait for what was only settling.
      this.t = clamp(this.t + (this.open ? dt : -dt * (this.t > 1.16 ? 5 : 1.7)), 0, END);
      if (this.t === 0) this.tie(false);
    }
    this.left = Math.min(0.05, this.left + dt);
    let move = 0;
    while (this.left >= STEP) {
      this.left -= STEP;
      if (this.mode === "tied") move = Math.max(this.sway(0), this.sway(1));
      else if (this.mode === "loose") this.fall();
      this.nod.v += (-190 * this.nod.x - 10 * this.nod.v) * STEP;
      this.nod.x = clamp(this.nod.x + this.nod.v * STEP, -0.35, 0.35);
      if (this.mode === "tied") {
        this.size.v += (330 * (1 - this.size.x) - 23 * this.size.v) * STEP;
        this.size.x += this.size.v * STEP;
      }
    }
    if (this.mode === "loose") return true;
    if (this.mode === "gone") return busy;
    const rest = move < 0.012 && Math.abs(this.nod.x) < 0.002 && Math.abs(this.nod.v) < 0.03 && Math.abs(1 - this.size.x) < 0.003;
    if (this.hold) return this.auto >= 0 || !rest;
    if (!rest || this.slip > 0) return true;
    this.nod = { x: 0, v: 0 };
    this.size = { x: 1, v: 0 };
    return false;
  }

  /** Taut ribbon is drawn out of the bow; let go, it runs back in. */
  private pull(dt: number) {
    if (!this.hold) {
      this.slip = Math.max(0, this.slip - dt * (1.2 + this.slip * 4));
      return;
    }
    const over = Math.hypot(this.hold.x - KNOT[0], this.hold.y - KNOT[1]) - END_LENGTH[this.side] - 1;
    const want = clamp(over / GIVE);
    const was = this.slip;
    this.slip = this.auto >= 1 || this.still ? want : mix(this.slip, want, 1 - Math.exp(-dt * 26));
    if (want >= 1 && this.slip > 0.985) this.slip = 1;
    this.nod.v += (this.slip - was) * (this.side ? 1.6 : -1.6);
  }

  /** One step of an end that is tied. Returns how much it moves. */
  private sway(side: Side): number {
    const { x, y, px, py } = this.ends[side];
    const held = this.side === side ? this.hold : null;
    const rest = REST[side]!;
    const grown = (this.side === side ? this.slip * GIVE : this.slip * 10) * Math.min(1, this.size.x);
    const long = clamp(this.size.x, 0.1) + grown / END_LENGTH[side];
    const keep = held ? 0.93 : 0.945;
    for (let i = 1; i < LINKS; i++) {
      const [vx, vy] = [clamp((x[i]! - px[i]!) * keep, -14, 14), clamp((y[i]! - py[i]!) * keep, -14, 14)];
      px[i] = x[i]!;
      py[i] = y[i]!;
      x[i]! += vx;
      y[i]! += vy;
      if (held) y[i]! += 1150 * STEP * STEP;
      else {
        // It remembers how it was laid.
        x[i]! += (rest[i]![0] - x[i]!) * 150 * STEP * STEP;
        y[i]! += (rest[i]![1] - y[i]!) * 150 * STEP * STEP;
      }
    }
    for (let k = 0; k < 14; k++) {
      x[0] = KNOT[0];
      y[0] = KNOT[1];
      if (held) {
        x[LINKS - 1] = held.x;
        y[LINKS - 1] = held.y;
      }
      this.keep(x, y, (i) => CHORDS[side]![i]! * long, 0, held ? LINKS - 1 : -1, !!held);
    }
    x[0] = KNOT[0];
    y[0] = KNOT[1];
    let move = 0;
    for (let i = 1; i < LINKS; i++) move = Math.max(move, Math.hypot(x[i]! - px[i]!, y[i]! - py[i]!));
    return move;
  }

  private keep(x: Float64Array, y: Float64Array, link: (i: number) => number, pinA: number, pinB: number, even: boolean) {
    const n = x.length - 1;
    for (let i = 0; i < n; i++) {
      const [dx, dy] = [x[i + 1]! - x[i]!, y[i + 1]! - y[i]!];
      const d = Math.hypot(dx, dy) || 1;
      const e = (d - link(i)) / d;
      const a = i === pinA || i === pinB ? 0 : i + 1 === pinB ? 1 : 0.5;
      x[i]! += dx * e * a;
      y[i]! += dy * e * a;
      x[i + 1]! -= dx * e * (i + 1 === pinB ? 0 : 1 - a);
      y[i + 1]! -= dy * e * (i + 1 === pinB ? 0 : 1 - a);
    }
    // Ribbon does not kink. An end at rest keeps the folds it was laid in.
    if (!even) return;
    for (let i = 1; i < n; i++) {
      if (i === pinA || i === pinB) continue;
      x[i]! += ((x[i - 1]! + x[i + 1]!) / 2 - x[i]!) * 0.05;
      y[i]! += ((y[i - 1]! + y[i + 1]!) / 2 - y[i]!) * 0.05;
    }
  }

  private fall() {
    const r = this.one;
    if (!r) return;
    const last = r.x.length - 1;
    const pin = this.hold ? (this.side ? last : 0) : -1;
    if (!this.hold) this.free += STEP;
    this.turned += STEP * (this.hold ? 1.4 : 4.4);
    if (this.free > 0.8) {
      this.mode = "gone";
      this.one = null;
      return;
    }
    for (let i = 0; i <= last; i++) {
      const [vx, vy] = [clamp((r.x[i]! - r.px[i]!) * 0.985, -14, 14), clamp((r.y[i]! - r.py[i]!) * 0.985, -14, 14)];
      r.px[i] = r.x[i]!;
      r.py[i] = r.y[i]!;
      r.x[i]! += vx + Math.sin(this.turned * 2 + i * 0.5) * 0.025;
      r.y[i]! += vy + 1150 * STEP * STEP;
    }
    for (let k = 0; k < 14; k++) {
      if (this.hold) {
        r.x[pin] = this.hold.x;
        r.y[pin] = this.hold.y;
      }
      this.keep(r.x, r.y, () => this.link, -1, pin, true);
    }
  }

  /* ── Drawing ── */

  private paint(name: string, quads: readonly Quad[]) {
    this.all(name).forEach((el, i) => {
      const q = quads[i];
      el.setAttribute("d", q?.d ?? "");
      if (q) el.style.fill = el.style.stroke = TONES[q.level]!;
    });
  }

  private ribbon(strips: readonly Strip[]) {
    this.paint("ribbon", strips.flatMap((s) => s.quads));
    this.part("ribbon-shadow").setAttribute("d", strips.map((s) => s.outline).join(""));
  }

  draw() {
    const { t, box } = this;
    const tied = this.mode === "tied";
    // A ribbon in the hand passes over what comes after the present on the page.
    this.stage.style.zIndex = this.hold || this.one || (t > 0 && t < END) ? "10" : "";

    // The bow: the loop on the pulled side goes first.
    const near = this.size.x * (1 - 0.97 * Math.min(1, this.slip * 1.18) ** 1.1);
    const far = this.size.x * (1 - 0.97 * this.slip ** 1.7);
    this.part("bow").style.display = tied ? "" : "none";
    this.part("ends").style.opacity = this.mode === "loose" ? String(1 - clamp((this.free - 0.36) / 0.44)) : "";
    if (tied) {
      this.paint("loop-l", loop(-1, this.side ? far : near, this.nod.x));
      this.paint("loop-r", loop(1, this.side ? near : far, this.nod.x));
      this.part("knot").setAttribute("transform", `scale(${(mix(0.3, 1, clamp(this.size.x)) * (1 - 0.2 * this.slip)).toFixed(3)})`);
      this.ribbon([strip(points(this.ends[0]), { cut: [false, true], gather: true, flip: -1 }), strip(points(this.ends[1]), { cut: [false, true], gather: true })]);
    } else if (this.one) {
      const face = (i: number) => Math.cos(this.turned * 0.8 + (i - LINKS) * 0.24 * Math.min(1, this.turned));
      this.ribbon([strip(points(this.one), { cut: [true, true], turn: face })]);
    } else this.ribbon([]);
    this.part("bow-shadow").style.opacity = tied ? String(0.9 * clamp(this.size.x) * (1 - this.slip * 0.8)) : "0";
    ([0, 1] as const).forEach((i) => {
      const grip = this.part(`grip-${i}`);
      grip.style.display = tied || this.hold ? "" : "none";
      if (!tied) return;
      const p = points(this.ends[i]);
      grip.setAttribute("d", `M${p.filter((_, k) => k > 3 && (k % 3 === 0 || k === LINKS - 1)).map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L")}`);
    });

    // The bands run off from the knot, over the edges and down.
    const bands = { top: part(t, 0, 0.13), rim: part(t, 0.1, 0.2), wall: part(t, 0.16, 0.34) };
    (Object.keys(bands) as (keyof typeof bands)[]).forEach((name) => this.all(`band-${name}`).forEach((el) => (el.style.transform = bands[name] ? `scaleY(${(1 - bands[name]).toFixed(3)})` : "")));
    this.all("tag").forEach((el) => {
      const gone = part(t, 0, 0.42);
      el.style.transform = gone ? `translate(${(-gone * 16).toFixed(1)}px, ${(gone * gone * 130).toFixed(1)}px) rotate(${(-gone * 46).toFixed(1)}deg)` : "";
      el.style.opacity = gone ? String(1 - part(gone, 0.45, 1)) : "";
    });

    // The lid is over everything until it has cleared the box; then it goes behind it.
    const over = t < 0.52;
    const faces = lid(t ? lidAt(t, box.high) : LID_ON);
    this.part("lid-top").style.display = over ? "" : "none";
    this.part("lid-back").style.display = over ? "none" : "";
    for (const name of LID_FACES) {
      const el = this.part(`${over ? "lid-top" : "lid-back"}-${name}`);
      const f = faces[name];
      el.style.display = f.seen > 0 ? "" : "none";
      if (f.seen <= 0) continue;
      el.setAttribute("transform", f.matrix);
      const shade = el.querySelector<SVGElement>("[data-shade]")!;
      shade.setAttribute("fill", f.light > 0.6 ? "white" : "black");
      shade.setAttribute("opacity", shadeOf(f.light));
    }
    this.part("lid-shadow").style.opacity = String(1 - part(t, 0.2, 0.34));
    this.part("lean-shadow").style.opacity = String(part(t, 0.74, 0.96));
    const paper = ease(part(t, 0.3, 0.62));
    this.all("tissue").forEach((el) => {
      el.style.transform = `scaleY(${mix(0.25, 1, paper).toFixed(3)})`;
      el.style.visibility = t > 0.2 ? "visible" : "hidden";
    });

    // The box makes room: down to the bottom of the stage and a little smaller.
    const go = ease(part(t, 0.1, 0.86));
    const size = mix(1, Math.min(1, OPEN_SCALE / box.scale), go);
    const floor = mix(box.floor, box.h - UNDER_FLOOR, go);
    const dip = t ? Math.exp(-t * 5) * Math.sin(t * 24) * 0.035 : 0;
    const shift = t ? `translateY(${(floor - box.floor).toFixed(2)}px) scale(${(size * (1 + dip)).toFixed(4)}, ${(size * (1 - dip)).toFixed(4)})` : "";
    this.part("under").style.transform = shift;
    this.part("over").style.transform = shift;

    const el = this.content;
    // Open, it can have the focus before it can be seen.
    el.style.visibility = this.open || t > 0.3 ? "visible" : "hidden";
    el.style.opacity = t > 0.3 ? "" : "0";
    const k = box.scale * size;
    const rise = ease(part(t, 0.36, 0.86));
    const settle = spring(t - 0.74, 11, 0.74);
    if (t >= END || !t) el.style.transform = "";
    else {
      const small = Math.min(1, (118 * k) / box.cw, (72 * k) / box.ch);
      const scale = mix(small, mix(small, 1, 0.42), rise);
      // Its lower edge clears the highest corner of the box before it comes forward.
      const y = mix(floor - 48 * k, floor - 116 * k - (box.ch * scale) / 2, rise);
      el.style.transform = `translate(${(mix(box.w / 2 - box.cx, 0, settle)).toFixed(2)}px, ${mix(y - box.cy, 0, settle).toFixed(2)}px) scale(${mix(scale, 1, settle).toFixed(4)}) rotate(${(mix(-5 * (1 - rise), 0, clamp(settle))).toFixed(2)}deg)`;
    }
    el.style.zIndex = t > 0.8 ? "3" : "1";
  }
}

/** How much white or black lies over a face that gets this much light. */
export const shadeOf = (light: number) => (light > 0.6 ? (light - 0.6) * 0.5 : (0.6 - light) * 0.3).toFixed(3);
