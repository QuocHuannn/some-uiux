/** @registry part-of="prowling-letters" */

/**
 * What the heron does. It has one body and a list of things it can want; every want only names where the body, the head
 * and the eye should be, and springs take them there from wherever they are. So each mood flows out of the pose before
 * it. Lengths are in em of the headline, y goes down. Nothing here touches the page.
 */
import { stepSpring, type SpringConfig, type SpringState } from "@/lib/some-uiux/motion-utils";
import { EYE, TIP, neckRoot, type HeronPose } from "./heron-draw";

export interface RigLetter {
  index: number;
  row: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  base: number;
}

export interface RigWorld {
  letters: readonly RigLetter[];
  rows: readonly { left: number; right: number; top: number; base: number }[];
  holes: readonly { x: number; y: number; r: number; row: number }[];
  /** Where it waits, and which way it looks there. */
  home: number;
  homeDir: 1 | -1;
  /** How far the picture goes to the sides. */
  min: number;
  max: number;
}

export interface RigPointer {
  x: number;
  y: number;
  /** em per second. */
  speed: number;
  /** Seconds since it last moved. */
  idle: number;
}

export type HeronMood = "sleeping" | "resting" | "watching" | "peeking" | "striking";

/* Adapted from kyh/uicapsule (MIT, Copyright (c) 2023 Kaiyu Hsu) references/cat-lettering/ at 00caacd.
   Only the idea of an animal that walks behind letters and strikes them; the animal, its behaviour, the drawing and the
   letters, cut from any font, are written anew. */
const SOFT: SpringConfig = { stiffness: 64, damping: 15, rest: 0.002 };
const KEEN: SpringConfig = { stiffness: 190, damping: 24, rest: 0.002 };
const COIL: SpringConfig = { stiffness: 620, damping: 44, rest: 0.002 };
const TURN: SpringConfig = { stiffness: 260, damping: 27, rest: 0.004 };
/** From the baseline up to the middle of the body. */
const STAND = 0.86;
/** The body stands this far from the letter it is after. */
const AWAY = 0.95;
const INTEREST = 2.4;
const THRUST = 0.075;
/** A letter leans this far at most, in radians. */
const MOST = 0.3;
/** The first show: it wakes, looks round, walks a little, looks through a gap and tries a letter. Under five seconds. */
const SHOW = { look: 0.45, walk: 0.95, peek: 1.5, strike: 2.25 };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const sign = (n: number): 1 | -1 => (n < 0 ? -1 : 1);

interface Order {
  letter: number;
  hurry: boolean;
}

interface Strike {
  letter: number;
  side: 1 | -1;
  t: number;
  phase: "coil" | "thrust" | "hold";
  from: { x: number; y: number; angle: number };
}

export class HeronRig {
  mood: HeronMood = "sleeping";
  /** The head is in front of the letters. */
  front = false;
  /** How far each letter leans, in radians, and how fast. */
  lean: number[] = [];
  private spin: number[] = [];
  private world: RigWorld = { letters: [], rows: [], holes: [], home: 0, homeDir: 1, min: 0, max: 0 };
  private x = 0;
  private vx = 0;
  private goal = 0;
  private row = 0;
  private y: SpringState = { x: 0, v: 0 };
  private dir: SpringState = { x: 1, v: 0 };
  private dirTo: 1 | -1 = 1;
  private pitch: SpringState = { x: -0.14, v: 0 };
  private hx: SpringState = { x: 0, v: 0 };
  private hy: SpringState = { x: 0, v: 0 };
  private angle: SpringState = { x: 0, v: 0 };
  private hdir: SpringState = { x: 1, v: 0 };
  private hdirTo: 1 | -1 = 1;
  private crest: SpringState = { x: 0, v: 0 };
  private lid = 1;
  private open = 0;
  private gaze = { x: 0.4, y: 0.2 };
  private feet = [
    { x: 0, from: 0, to: 0, t: 1 },
    { x: 0, from: 0, to: 0, t: 1 },
  ];
  private order: Order | null = null;
  private strike: Strike | null = null;
  private since = 9;
  private turned = 9;
  private want = 0;
  private curious = 0;
  private show = -1;
  private woken = false;
  private brief = false;
  private blink = 2.2;
  private after = 0;
  private seen = { x: 0, y: 0 };
  private had: number[] = [];
  private target = { x: 0, y: 0, angle: 0 };
  private onHit: (letter: number) => void;

  constructor(onHit: (letter: number) => void) {
    this.onHit = onHit;
  }

  /** New letters, or the same ones somewhere else. `keep`: it walks over to its new place. */
  place(world: RigWorld, keep: boolean): void {
    const was = this.world;
    this.world = world;
    const n = world.letters.length;
    this.lean = Array.from({ length: n }, (_, i) => this.lean[i] ?? 0);
    this.spin = Array.from({ length: n }, (_, i) => this.spin[i] ?? 0);
    if (this.strike && this.strike.letter >= n) this.strike = null;
    if (this.order && this.order.letter >= n) this.order = null;
    this.row = Math.min(this.row, Math.max(0, world.rows.length - 1));
    if (keep && was.rows.length) {
      // Asleep since the page opened: it never moved, so it sleeps where the letters are now. Later it gets up and walks.
      if (this.mood === "sleeping" && !this.woken) return this.sit(true);
      if (this.mood === "sleeping" && Math.abs(this.x - world.home) > 0.1) this.mood = "resting";
      if (this.mood === "sleeping" || this.mood === "resting") this.goal = world.home;
      // Out of the picture: it cannot walk in from there.
      if (this.x < world.min || this.x > world.max || Math.abs(this.y.x - this.stand()) > 1.2) this.sit(this.mood === "sleeping");
      return;
    }
    this.sit(true);
  }

  /** At its place at once, asleep or awake. */
  private sit(asleep: boolean): void {
    const w = this.world;
    this.row = 0;
    this.x = this.goal = w.home;
    this.vx = 0;
    this.y = { x: this.stand(), v: 0 };
    this.dirTo = this.hdirTo = w.homeDir;
    this.dir = { x: w.homeDir, v: 0 };
    this.hdir = { x: w.homeDir, v: 0 };
    this.strike = this.order = null;
    this.front = false;
    this.show = -1;
    this.mood = asleep ? "sleeping" : "resting";
    this.lid = asleep ? 1 : 0;
    this.crest = { x: asleep ? 0 : 0.15, v: 0 };
    this.pitch = { x: asleep ? -0.1 : -0.2, v: 0 };
    this.feet.forEach((f, i) => (f.x = f.from = f.to = this.foot(i)));
    this.feet.forEach((f) => (f.t = 1));
    this.aim(null);
    this.hx = { x: this.target.x, v: 0 };
    this.hy = { x: this.target.y, v: 0 };
    this.angle = { x: this.target.angle, v: 0 };
  }

  /** The one picture for a page without motion: bent over a letter it has just tipped, looking at it. */
  still(): void {
    this.lean.fill(0);
    this.spin.fill(0);
    this.sit(false);
    const w = this.world;
    const d = w.homeDir;
    this.pitch.x = 0.02;
    const root = this.root();
    const near = w.letters.filter((l) => l.row === 0 && (this.mid(l) - root.x) * d > 0.5 && l.right - l.left > 0.25).sort((a, b) => Math.abs(this.mid(a) - root.x) - Math.abs(this.mid(b) - root.x))[0];
    this.crest.x = 0.55;
    if (!near) return;
    this.lean[near.index] = d * 0.085;
    const angle = 0.86;
    const tip = this.tip(angle, d);
    this.hx.x = clamp(this.mid(near) - tip.x, root.x - 0.62, root.x + 0.62);
    this.hy.x = near.top - 0.07 - tip.y;
    this.angle.x = angle;
    this.gaze = { x: d * 0.55, y: 0.75 };
  }

  /** Strike this letter as soon as it can be reached. */
  call(letter: number): void {
    if (!this.world.letters[letter]) return;
    this.show = -1;
    this.order = { letter, hurry: true };
    this.rouse();
  }

  /** A letter near its beak that it has not had lately. */
  next(): number {
    const x = this.root().x + this.dirTo * 0.6;
    const all = this.world.letters.filter((l) => l.right - l.left > 0.18 && l.row <= this.row + 1);
    const fresh = all.filter((l) => !this.had.includes(l.index));
    const pick = (fresh.length ? fresh : all).sort((a, b) => Math.abs(this.mid(a) - x) + a.row * 0.8 - Math.abs(this.mid(b) - x) - b.row * 0.8)[0];
    return pick ? pick.index : -1;
  }

  /** The first show. */
  greet(): void {
    if (!this.world.rows.length || this.order) return;
    this.show = 0;
    this.rouse();
  }

  /** Go to sleep, if nothing is going on. */
  doze(): void {
    if (this.mood === "resting") this.mood = "sleeping";
  }

  /** Let go of everything: the pointer has gone for good, or the page is hidden. */
  calm(): void {
    this.show = -1;
    this.order = null;
  }

  private rouse(): void {
    this.woken = true;
    if (this.mood === "sleeping") this.mood = "watching";
  }

  private stand(): number {
    return (this.world.rows[this.row]?.base ?? 0) - STAND;
  }

  private foot(i: number): number {
    return this.x + this.dirTo * (i ? 0.13 : -0.09);
  }

  private mid(l: RigLetter): number {
    return (l.left + l.right) / 2;
  }

  private root(): { x: number; y: number } {
    const [x, y] = neckRoot({ x: this.x, y: this.y.x, dir: this.dir.x, pitch: this.pitch.x });
    return { x, y };
  }

  /** From the middle of the head to the tip of the beak. */
  private tip(angle: number, side: number): { x: number; y: number } {
    return { x: (TIP[0] * Math.cos(angle) - TIP[1] * Math.sin(angle)) * side, y: TIP[0] * Math.sin(angle) + TIP[1] * Math.cos(angle) };
  }

  /** Where it has to stand for this letter, and on which side of it. */
  private stance(l: RigLetter): { x: number; side: 1 | -1 } {
    const c = this.mid(l);
    let side = Math.abs(c - this.x) < 0.3 ? this.dirTo : sign(c - this.x);
    const at = (s: number) => c - s * AWAY;
    const fits = (s: number) => at(s) >= this.world.min + 0.35 && at(s) <= this.world.max - 0.35;
    if (!fits(side) && fits(-side)) side = -side as 1 | -1;
    return { x: clamp(at(side), this.world.min + 0.35, this.world.max - 0.35), side };
  }

  private aim(point: { x: number; y: number } | null): void {
    const r = this.root();
    const d = this.dirTo;
    if (this.mood === "sleeping") {
      this.target = { x: r.x - d * 0.03, y: r.y - 0.25, angle: 0.46 };
      this.hdirTo = d;
      return;
    }
    if (!point) {
      this.target = { x: r.x + d * 0.07, y: r.y - 0.47, angle: 0.05 };
      this.hdirTo = d;
      return;
    }
    const dx = point.x - r.x;
    const dy = point.y - r.y;
    const x = r.x + d * 0.08 + clamp(dx * 0.3, -0.22, 0.34);
    const y = r.y - 0.6 + clamp(dy * 0.16, -0.12, 0.16) + Math.min(0.12, Math.abs(dx) * 0.05);
    const off = point.x - this.hx.x;
    if (Math.abs(off) > 0.16) this.hdirTo = sign(off);
    this.target = { x, y, angle: clamp(Math.atan2(point.y - y, Math.max(0.5, Math.abs(point.x - x))) * 0.8, -0.5, 0.75) };
  }

  private hole(point: { x: number; y: number }): { x: number; y: number } | null {
    const r = this.root();
    let best = 0.9;
    let found = null;
    for (const h of this.world.holes) {
      if (h.row < this.row || h.row > this.row + 1 || Math.hypot(h.x - r.x, h.y - r.y) > 1.15 || (h.x - r.x) * this.dirTo < 0.3) continue;
      const d = Math.hypot(h.x - point.x, (h.y - point.y) * 0.5) - h.r * 3;
      if (d < best) [best, found] = [d, h];
    }
    return found;
  }

  /** The letter under a point, or a hair beside it; -1 for none. */
  letterAt(p: { x: number; y: number }): number {
    let best = 0.12;
    let found = -1;
    for (const l of this.world.letters) {
      const row = this.world.rows[l.row];
      if (!row || p.y < Math.min(l.top, row.top) - 0.06 || p.y > Math.max(l.bottom, row.base) + 0.1) continue;
      const d = Math.max(l.left - p.x, p.x - l.right, 0);
      if (d < best) [best, found] = [d, l.index];
    }
    return found;
  }

  /** One frame of `dt` seconds. False once everything stands still. */
  step(dt: number, pointer: RigPointer | null): boolean {
    const w = this.world;
    if (!w.rows.length) return false;
    const ms = dt * 1000;
    this.since += dt;
    this.after = Math.max(0, this.after - dt);

    // What does it want?
    let look: { x: number; y: number } | null = null;
    let through: { x: number; y: number } | null = null;
    let pace = 0.75;
    const keen = pointer && pointer.idle < INTEREST ? pointer : null;
    if (keen) {
      this.show = -1;
      this.woken = true;
    }
    if (this.order) {
      const l = w.letters[this.order.letter] as RigLetter;
      look = { x: this.mid(l), y: l.top + 0.15 };
      const s = this.stance(l);
      this.goal = s.x;
      pace = this.order.hurry ? 4.6 : 1.5;
      this.row = clamp(this.row, l.row - 1, l.row);
      const root = this.root();
      const far = Math.abs(this.mid(l) - root.x);
      if (!this.strike && this.since > 0.45 && Math.abs(this.y.x - this.stand()) < 0.12 && ((Math.abs(this.x - s.x) < 0.14 && this.dir.x * s.side > 0.7) || (this.dir.x * sign(this.mid(l) - root.x) > 0.7 && far > 0.3 && far < 0.95))) this.begin(this.order.letter);
      this.mood = "watching";
    } else if (keen) {
      look = keen;
      this.mood = "watching";
      const over = this.letterAt(keen);
      const l = w.letters[over];
      if (l) this.row = clamp(this.row, l.row - 1, l.row);
      const d = keen.x - this.x;
      // It stalks: slow steps, until the pointer is within reach of its neck.
      if (Math.abs(d) > 1.2) this.goal = clamp(keen.x - sign(d) * AWAY, w.min + 0.35, w.max - 0.35);
      const slow = keen.speed < 5;
      this.curious = slow && keen.y > (w.rows[this.row]?.top ?? 0) - 0.1 ? this.curious + dt : Math.max(0, this.curious - dt * 2);
      this.want = l && this.since > 1 ? this.want + dt * (slow ? 0.45 : 70) : Math.max(0, this.want - dt * 0.8);
      if (this.curious > 0.4 && this.since > 0.9) through = this.hole(keen);
      if (this.want >= 1 && l) {
        this.want = 0;
        this.order = { letter: over, hurry: !slow };
      }
    } else if (this.show >= 0) {
      this.show += dt;
      const t = this.show;
      const d = w.homeDir;
      const r = w.rows[0] as RigWorld["rows"][number];
      this.mood = t < 0.15 ? "sleeping" : "watching";
      if (t < SHOW.look) look = null;
      else if (t < SHOW.walk) look = { x: this.x - d * 2, y: r.top - 0.6 };
      else {
        look = { x: clamp(this.x + d * 1.3, r.left, r.right), y: r.base - 0.2 };
        this.goal = clamp(w.home + d * 0.6, w.min + 0.35, w.max - 0.35);
        if (t > SHOW.peek) through = this.hole({ x: this.root().x + d * 0.45, y: r.base - 0.3 });
        if (t > SHOW.strike) {
          const c = this.root().x + d * 0.6;
          const near = w.letters.filter((l) => l.row === 0 && l.right - l.left > 0.2).sort((a, b) => Math.abs(this.mid(a) - c) - Math.abs(this.mid(b) - c))[0];
          this.show = -1;
          this.brief = true;
          if (near) this.order = { letter: near.index, hurry: false };
        }
      }
    } else if (this.mood !== "sleeping") {
      // It looks after what it has done for a moment, then loses interest and goes back.
      if (this.after > 0) look = this.seen;
      else {
        this.mood = "resting";
        this.row = 0;
        this.goal = w.home;
        pace = 0.6;
      }
      this.want = this.curious = 0;
    }
    // Too close to look through without a knot in its neck: it takes a step back.
    if (through && Math.abs(through.x - this.x) < 0.8) this.goal = clamp(through.x - this.dirTo * 0.86, w.min + 0.35, w.max - 0.35);
    if (look) this.seen = { x: look.x, y: look.y };

    // The body.
    const gap = this.goal - this.x;
    const still = Math.abs(gap) < 0.012;
    if (still && Math.abs(this.vx) < 0.05) this.vx = 0;
    else {
      const aim = this.strike ? 0 : clamp(gap * 5, -pace, pace);
      this.vx = aim + (this.vx - aim) * Math.exp(-dt * 12);
      this.x += this.vx * dt;
    }
    this.turned += dt;
    if (!this.strike) {
      // A long way it walks forwards; a step or two it takes backwards, with its eye on the thing.
      let face: 1 | -1 = this.dirTo;
      if (this.order) face = Math.abs(gap) > 0.9 ? sign(gap) : this.stance(w.letters[this.order.letter] as RigLetter).side;
      else if (look) {
        if (Math.abs(look.x - this.x) > 0.45 && !(this.show >= 0 && this.show < SHOW.walk)) face = sign(look.x - this.x);
      } else if (Math.abs(gap) > 0.3) face = sign(gap);
      else if (still) face = w.homeDir;
      // It makes up its mind before it turns again.
      if (face !== this.dirTo && this.turned > 0.4) {
        this.dirTo = face;
        this.turned = 0;
      }
    }
    this.dir = stepSpring(this.dir, this.dirTo, ms, TURN);
    this.y = stepSpring(this.y, this.stand(), ms, KEEN);
    const lean = this.strike && this.strike.phase !== "coil" ? 0.2 : this.mood === "sleeping" ? -0.1 : through ? 0.06 : look ? -0.12 - 0.12 * clamp((this.root().x - look.x) * this.dirTo, -1, 0.6) : -0.2;
    this.pitch = stepSpring(this.pitch, lean, ms, this.strike ? COIL : SOFT);
    const walks = this.walk(dt);

    // The head.
    this.aim(look);
    if (through && !this.strike && !this.order) {
      const a = 0.16;
      if (Math.abs(through.x - this.root().x) > 0.1) this.hdirTo = sign(through.x - this.root().x);
      const d = this.hdirTo;
      this.target = { x: through.x - (EYE[0] * Math.cos(a) - EYE[1] * Math.sin(a)) * d, y: through.y - (EYE[0] * Math.sin(a) + EYE[1] * Math.cos(a)), angle: a };
      this.mood = "peeking";
    }
    if (this.strike) this.lunge(dt);
    else {
      // In a turn the head comes along at once, or the neck would be left behind across the back.
      const cfg = this.turned < 0.4 ? COIL : this.mood === "sleeping" || this.mood === "resting" ? SOFT : this.mood === "peeking" ? { stiffness: 90, damping: 18 } : KEEN;
      this.hx = stepSpring(this.hx, this.target.x, ms, cfg);
      this.hy = stepSpring(this.hy, this.target.y, ms, cfg);
      this.angle = stepSpring(this.angle, this.target.angle, ms, cfg);
      // Back behind the letters once it is clear of them.
      if (this.front && (this.hy.x < (w.rows[this.row]?.top ?? 0) - 0.16 || this.since > 0.7)) this.front = false;
    }
    this.hdir = stepSpring(this.hdir, this.hdirTo, ms, { stiffness: 700, damping: 50 });
    const crest = this.strike ? (this.strike.phase === "coil" ? 1 : 0.1) : this.mood === "sleeping" ? 0 : look ? 0.6 : 0.15;
    this.crest = stepSpring(this.crest, crest, ms, KEEN);
    this.open += ((this.strike?.phase === "hold" ? 1 : 0) - this.open) * (1 - Math.exp(-dt * 22));
    if (this.open < 0.01) this.open = 0;

    // The eye.
    this.blink -= dt;
    if (this.blink < -0.16) this.blink = 2.4 + Math.abs(Math.sin(this.x * 91)) * 2.2;
    const shut = this.mood === "sleeping" ? 1 : this.blink < 0 && !this.strike ? Math.sin((-this.blink / 0.16) * Math.PI) : 0;
    this.lid += (shut - this.lid) * (1 - Math.exp(-dt * (this.mood === "sleeping" ? 3.5 : this.blink < 0 ? 60 : 9)));
    if (Math.abs(this.lid - shut) < 0.01) this.lid = shut;
    const ex = this.hx.x + EYE[0] * this.hdir.x;
    const ey = this.hy.x + EYE[1];
    const gx = look ? look.x - ex : this.hdirTo * 0.5;
    const gy = look ? look.y - ey : 0.1;
    const far = Math.max(0.35, Math.hypot(gx, gy));
    const e = 1 - Math.exp(-dt * 20);
    this.gaze.x += (gx / far - this.gaze.x) * e;
    this.gaze.y += (gy / far - this.gaze.y) * e;

    const shakes = this.sway(dt);
    if (keen || this.order || this.strike || this.show >= 0 || this.after > 0 || walks || shakes || this.vx !== 0 || !still || this.open || this.lid !== shut || this.blink < 0) return true;
    const near = (s: SpringState, to: number, d = 0.002) => Math.abs(s.x - to) < d && Math.abs(s.v) < 0.02;
    return !(near(this.hx, this.target.x) && near(this.hy, this.target.y) && near(this.angle, this.target.angle) && near(this.dir, this.dirTo, 0.01) && near(this.hdir, this.hdirTo, 0.01) && near(this.pitch, lean) && near(this.crest, crest, 0.01) && near(this.y, this.stand()));
  }

  private begin(letter: number): void {
    const l = this.world.letters[letter] as RigLetter;
    this.strike = { letter, side: sign(this.mid(l) - this.root().x), t: 0, phase: "coil", from: { x: 0, y: 0, angle: 0 } };
    this.dirTo = this.strike.side;
    this.goal = this.x;
    this.order = null;
  }

  /** Draw back, shoot forward, hold for a blink. */
  private lunge(dt: number): void {
    const s = this.strike as Strike;
    const l = this.world.letters[s.letter] as RigLetter;
    const r = this.root();
    const row = this.world.rows[this.row];
    this.mood = "striking";
    this.hdirTo = s.side;
    s.t += dt;
    // The near shoulder of the letter, a little inside the paper.
    const hit = { x: this.mid(l) - s.side * (l.right - l.left) * 0.18, y: l.top + Math.min(0.1, (l.bottom - l.top) * 0.4) };
    const angle = clamp(Math.atan2(hit.y - (r.y - 0.42), Math.max(0.25, Math.abs(hit.x - r.x))), 0.3, 1.25);
    if (s.phase === "coil") {
      const ms = dt * 1000;
      this.hx = stepSpring(this.hx, r.x - s.side * 0.1, ms, COIL);
      this.hy = stepSpring(this.hy, r.y - 0.52, ms, COIL);
      this.angle = stepSpring(this.angle, angle * 0.8, ms, COIL);
      if ((s.t > 0.15 && this.hy.x < (row?.top ?? 0) - 0.1) || s.t > 0.34) {
        s.phase = "thrust";
        s.t = 0;
        s.from = { x: this.hx.x, y: this.hy.x, angle: this.angle.x };
        this.front = true;
      }
      return;
    }
    const tip = this.tip(angle, s.side);
    const k = s.phase === "hold" ? 1 : Math.min(1, s.t / THRUST) ** 1.7;
    this.hx = { x: s.from.x + (hit.x - tip.x - s.from.x) * k, v: 0 };
    this.hy = { x: s.from.y + (hit.y - tip.y - s.from.y) * k, v: 0 };
    this.angle = { x: s.from.angle + (angle - s.from.angle) * k, v: 0 };
    if (s.phase === "thrust" && k === 1) {
      s.phase = "hold";
      s.t = 0;
      const wide = l.right - l.left;
      this.spin[s.letter] = (this.spin[s.letter] ?? 0) * 0.3 + s.side * 5.5 * clamp(0.55 / Math.max(0.3, wide), 0.6, 1.25);
      this.had = [s.letter, ...this.had].slice(0, Math.min(6, Math.floor(this.world.letters.length / 2)));
      this.onHit(s.letter);
    } else if (s.phase === "hold" && s.t > 0.07) {
      this.strike = null;
      this.since = 0;
      this.after = this.brief ? 0.35 : 1.1;
      this.brief = false;
      this.mood = "watching";
      this.seen = { x: this.mid(l), y: l.top };
    }
  }

  /** One foot at a time. True while one is in the air. */
  private walk(dt: number): boolean {
    const busy = this.feet.some((f) => f.t < 1);
    if (!busy) {
      const off = this.feet.map((f, i) => Math.abs(this.foot(i) - f.x));
      const i = (off[0] ?? 0) > (off[1] ?? 0) ? 0 : 1;
      const f = this.feet[i];
      if (f && (off[i] ?? 0) > (Math.abs(this.vx) > 0.05 ? 0.17 : 0.03)) {
        f.from = f.x;
        f.t = 0;
      }
    }
    let up = false;
    this.feet.forEach((f, i) => {
      if (f.t >= 1) return;
      f.to = this.foot(i) + this.vx * 0.16;
      f.t = Math.min(1, f.t + dt / clamp(0.34 - Math.abs(this.vx) * 0.06, 0.09, 0.34));
      const k = f.t * f.t * (3 - 2 * f.t);
      f.x = f.from + (f.to - f.from) * k;
      up = true;
    });
    return up || this.feet.some((f, i) => Math.abs(this.foot(i) - f.x) > 0.03);
  }

  /** The letters rock on their feet. One that meets its neighbour pushes it along instead of sliding over it. */
  private sway(dt: number): boolean {
    const { letters } = this.world;
    const { lean, spin } = this;
    const steps = Math.max(1, Math.ceil(dt * 240));
    const h = dt / steps;
    let alive = false;
    for (let i = 0; i < lean.length; i++) if (lean[i] || spin[i]) alive = true;
    if (!alive) return false;
    for (let n = 0; n < steps; n++) {
      for (let i = 0; i < lean.length; i++) {
        spin[i] = (spin[i] ?? 0) + (-150 * (lean[i] ?? 0) - 4.6 * (spin[i] ?? 0)) * h;
        lean[i] = clamp((lean[i] ?? 0) + (spin[i] ?? 0) * h, -MOST, MOST);
      }
      for (let i = 1; i < lean.length; i++) this.meet(letters[i - 1] as RigLetter, letters[i] as RigLetter);
      for (let i = lean.length - 1; i > 0; i--) this.meet(letters[i - 1] as RigLetter, letters[i] as RigLetter);
    }
    alive = false;
    for (let i = 0; i < lean.length; i++) if (Math.abs(lean[i] ?? 0) > 0.0025 || Math.abs(spin[i] ?? 0) > 0.03) alive = true;
    if (!alive) {
      lean.fill(0);
      spin.fill(0);
    }
    return alive;
  }

  private meet(a: RigLetter, b: RigLetter): void {
    if (a.row !== b.row) return;
    const { lean, spin } = this;
    const [l, r] = a.left < b.left ? [a, b] : [b, a];
    const tall = Math.max(0.2, Math.min(l.base - l.top, r.base - r.top));
    const over = (lean[l.index] ?? 0) - (lean[r.index] ?? 0) - (Math.max(0, r.left - l.right) + 0.02) / tall;
    if (over <= 0) return;
    const share = (r.right - r.left) / (r.right - r.left + l.right - l.left || 1);
    lean[l.index] = (lean[l.index] ?? 0) - over * share;
    lean[r.index] = (lean[r.index] ?? 0) + over * (1 - share);
    const push = (spin[l.index] ?? 0) - (spin[r.index] ?? 0);
    if (push <= 0) return;
    spin[l.index] = (spin[l.index] ?? 0) - push * share;
    spin[r.index] = (spin[r.index] ?? 0) + push * (1 - share);
  }

  pose(): HeronPose {
    const y = this.y.x + STAND;
    const feet = this.feet.map((f) => ({ x: f.x, y: y - Math.sin(Math.min(1, f.t) * Math.PI) * 0.1 }));
    return {
      x: this.x,
      y: this.y.x,
      dir: this.dir.x,
      pitch: this.pitch.x,
      head: { x: this.hx.x, y: this.hy.x, dir: this.hdir.x, angle: this.angle.x },
      feet: [feet[0] as { x: number; y: number }, feet[1] as { x: number; y: number }],
      crest: this.crest.x,
      lid: this.lid,
      open: this.open,
      gaze: [this.gaze.x, this.gaze.y],
    };
  }
}
