/** @registry part-of="goo-share" */

/**
 * The matter under GooShare, without a picture: drops that press together around a middle, pull out threads when one is
 * taken away, and pass their mass on in beads when the shares change. Lengths are in units of the whole: one drop of
 * 100% has the radius 1, so a drop's radius is the square root of its share and its area is its share, always.
 */

export interface GooPart {
  key: string;
  /** Its part of the whole, 0 to 1. */
  share: number;
  /** Any CSS colour. */
  color: string;
}

export interface GooDrop extends GooPart {
  /** What it holds now. Drops, beads and threads together always hold the whole. */
  mass: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Drawn radius: its mass less what it has lent to threads. */
  r: number;
  /** Stretch along a direction; the area stays the same. */
  sx: number;
  sy: number;
  /** 0 in full colour, 1 held back because another one is being read. */
  dim: number;
}

/** A bead of mass on its way from one drop to another. */
export interface GooBead {
  from: GooDrop;
  to: GooDrop;
  mass: number;
  /** Seconds since it left; below 0 it waits. */
  t: number;
  given: number;
  taken: number;
  /** Which way it goes round what is between them. */
  out: [number, number] | null;
  x: number;
  y: number;
  r: number;
}

/** A thread between two drops, thinner in the middle. Below 0 the middle has torn. */
export interface GooThread {
  a: GooDrop;
  b: GooDrop;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  waist: number;
}

export interface GooReading {
  drops: readonly GooDrop[];
  beads: readonly GooBead[];
  threads: readonly GooThread[];
  /** How much of the whole is there, 0 without data. */
  fill: number;
}

export interface Goo {
  setParts: (parts: readonly GooPart[]) => void;
  /** The stage's half width and height, in units. */
  setRoom: (w: number, h: number) => void;
  /** Moves everything on by `seconds`. False once it lies still. */
  advance: (seconds: number) => boolean;
  /** Everything where it ends up, at once: nothing moves and nothing is on its way. */
  settle: () => void;
  /** Takes one drop out of the rest, or puts it back. */
  pull: (key: string | null) => void;
  /** The drop that is being read; the others step back. */
  light: (key: string | null) => void;
  /** The drop at a point, with some slack around small ones. */
  hit: (x: number, y: number, slack?: number) => string | null;
  grab: (key: string, x: number, y: number) => void;
  drag: (x: number, y: number) => void;
  release: () => void;
  read: () => GooReading;
}

interface Bond {
  a: GooDrop;
  b: GooDrop;
  stuck: boolean;
  waist: number;
}

export const MAX_DROPS = 16;
export const MAX_BEADS = 16;
export const MAX_THREADS = 6;
/** Room the sim needs around the middle, in units: half the stage's width and height. */
export const ROOM_X = 1.78;
export const ROOM_Y = 1.3;

const STEP = 1 / 120;
/** How much two touching drops overlap: what the joint between them adds in area, the overlap takes away. */
const PRESS = 0.035;
/** Space between a drop that was taken out and the rest. */
const APART = 0.3;
/** How long a thread gets before it tears: short when a drop leaves by itself, long in the hand. */
const TEAR = 0.2;
const TEAR_HELD = 1.05;
const TORN = -1.1;
const EDGE = 0.1;
/** Slower than this, in units a second, a drop comes to a stop. */
const CREEP = 0.11;
const BEAD_SECONDS = 1.05;
const BEAD_GAP = 0.11;
const BEAD_MASS = 0.03;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (v: number) => {
  const t = clamp(v, 0, 1);
  return t * t * (3 - 2 * t);
};

const pairKey = (a: GooDrop, b: GooDrop) => (a.key < b.key ? `${a.key}\n${b.key}` : `${b.key}\n${a.key}`);

// Adapted from kyh/uicapsule (MIT, Copyright (c) 2023 Kaiyu Hsu) references/gooey-chart/goo-simulation.ts at 00caacd.
export function createGoo(): Goo {
  let drops: GooDrop[] = [];
  let beads: GooBead[] = [];
  let threads: GooThread[] = [];
  let known: readonly GooPart[] | null = null;
  /** Some mass could not be sent yet, because there are enough beads on the way. */
  let owing = false;
  const bonds = new Map<string, Bond>();
  /** How much of the whole is there: 0 without data. */
  let fill = 0;
  let fillTo = 0;
  let halfW = ROOM_X;
  let halfH = ROOM_Y;
  let spare = 0;
  let quiet = 0;
  let busy = 0;
  let pulled: string | null = null;
  let lit: string | null = null;
  let grip: { key: string; dx: number; dy: number; x: number; y: number } | null = null;

  const find = (key: string | null) => (key === null ? undefined : drops.find((d) => d.key === key));
  const stir = () => {
    quiet = 0;
    busy = 0;
  };

  /** Puts new drops where they will lie close together: the largest in the middle, the others around it. */
  const seat = (list: GooDrop[]) => {
    const order = [...list].sort((a, b) => b.share - a.share);
    order.forEach((d, i) => {
      const angle = 0.5 + i * 2.4;
      const far = i === 0 ? 0 : 0.5;
      d.x = Math.cos(angle) * far;
      d.y = Math.sin(angle) * far * 0.7;
    });
  };

  const setParts = (parts: readonly GooPart[]) => {
    // A parent that renders again with the same numbers does not stir anything.
    if (known?.length === parts.length && known.every((p, i) => p.key === parts[i]?.key && p.share === parts[i]?.share && p.color === parts[i]?.color)) return;
    known = parts;
    stir();
    const whole = parts.reduce((s, p) => s + p.share, 0);
    const old = drops;
    const fresh: GooDrop[] = [];
    const next = parts.map((p) => {
      const had = old.find((d) => d.key === p.key);
      if (had) {
        had.color = p.color;
        if (whole > 0) had.share = p.share;
        return had;
      }
      const made: GooDrop = { ...p, mass: 0, x: 0, y: 0, vx: 0, vy: 0, r: 0, sx: 0, sy: 0, dim: 0 };
      fresh.push(made);
      return made;
    });
    fillTo = whole > 0 ? 1 : 0;
    // No data: what is there dries up as it is.
    if (whole <= 0) return;
    const gone = old.filter((d) => !next.includes(d) && (d.mass > 1e-9 || beads.some((b) => b.from === d || b.to === d)));
    for (const d of gone) d.share = 0;
    // One set of parts after another in no time: the smallest left over runs into its neighbour, so that all can be drawn.
    while (next.length + gone.length > MAX_DROPS && gone.length > 1) {
      const small = gone.reduce((a, b) => (b.mass < a.mass ? b : a));
      gone.splice(gone.indexOf(small), 1);
      const into = gone.reduce((a, b) => (Math.hypot(b.x - small.x, b.y - small.y) < Math.hypot(a.x - small.x, a.y - small.y) ? b : a));
      into.mass += small.mass;
      for (const b of beads) {
        if (b.from === small) b.from = into;
        if (b.to === small) b.to = into;
      }
    }
    if (fill < 0.02) {
      // Out of nothing there is nobody to take from.
      beads = [];
      bonds.clear();
      drops = next;
      lay();
      // They swell up close to where they will lie.
      fill = 0;
      for (const d of drops) {
        d.x *= 0.55;
        d.y *= 0.55;
        d.r = 0;
      }
      stir();
      return;
    }
    drops = [...next, ...gone];
    // A new drop starts as a bead's landing place at the edge of the rest.
    fresh.forEach((d, i) => {
      const angle = 0.9 + i * 2.4;
      d.x = Math.cos(angle) * 0.9;
      d.y = Math.sin(angle) * 0.65;
    });
    pass();
  };

  /** Puts every drop with a share where it comes to lie. Always from the same start, so the same shares give the same picture. */
  const lay = () => {
    fill = 1;
    bonds.clear();
    seat(drops);
    for (const d of drops) {
      d.mass = d.share;
      d.r = Math.sqrt(d.share);
      d.vx = d.vy = d.sx = d.sy = 0;
    }
    const was = pulled;
    const hand = grip;
    pulled = grip = null;
    stir();
    for (let i = 0; i < 900 && quiet < 0.12 && drops.length; i++) step();
    pulled = was;
    grip = hand;
  };

  /** Plans who gives how much to whom, nearest first, in beads. */
  const pass = () => {
    // Beads that have not left yet are planned again; the ones on their way arrive.
    beads = beads.filter((b) => b.t > 0);
    owing = false;
    const due = new Map(drops.map((d) => [d, d.share - d.mass]));
    for (const b of beads) {
      due.set(b.to, (due.get(b.to) ?? 0) - b.mass * (1 - b.taken));
      due.set(b.from, (due.get(b.from) ?? 0) + b.mass * (1 - b.given));
    }
    const moves: { from: GooDrop; to: GooDrop; mass: number }[] = [];
    for (let guard = 0; guard < 64; guard++) {
      let best: { from: GooDrop; to: GooDrop; far: number } | null = null;
      for (const [from, a] of due) {
        if (a > -1e-7) continue;
        for (const [to, b] of due) {
          if (b < 1e-7) continue;
          const far = Math.hypot(to.x - from.x, to.y - from.y);
          if (!best || far < best.far) best = { from, to, far };
        }
      }
      if (!best) break;
      const mass = Math.min(-(due.get(best.from) ?? 0), due.get(best.to) ?? 0);
      due.set(best.from, (due.get(best.from) ?? 0) + mass);
      due.set(best.to, (due.get(best.to) ?? 0) - mass);
      moves.push({ from: best.from, to: best.to, mass });
    }
    const space = Math.max(0, MAX_BEADS - beads.length);
    if (moves.length > space) {
      owing = true;
      moves.length = space;
    }
    let room = space - moves.length;
    const flying = [...beads];
    moves.forEach((m, i) => {
      const n = 1 + clamp(Math.round(m.mass / BEAD_MASS) - 1, 0, Math.min(room, 4));
      room -= n - 1;
      // Numbers that change all the time, as under a slider, leave as a string of beads too and not as a smear.
      const wait = flying.reduce((s, b) => (b.from === m.from ? Math.max(s, BEAD_GAP - b.t) : s), 0);
      for (let k = 0; k < n; k++) beads.push({ from: m.from, to: m.to, mass: m.mass / n, t: -(wait + k * BEAD_GAP + i * 0.07) - 1e-6, given: 0, taken: 0, out: null, x: m.from.x, y: m.from.y, r: 0 });
    });
  };

  const moveBeads = () => {
    for (const b of beads) {
      if (b.t <= 0) {
        const owed = beads.reduce((s, o) => s + (o.from === b.from && o.t > 0 ? o.mass * (1 - o.given) : 0), 0);
        // It waits until its drop holds enough: part of it may still be on the way there.
        if (b.t + STEP > 0 && b.from.mass - owed < b.mass - 1e-6) continue;
      }
      b.t += STEP;
      if (b.t <= 0) continue;
      const k = clamp(b.t / BEAD_SECONDS, 0, 1);
      const given = smooth(k / 0.24);
      const taken = smooth((k - 0.76) / 0.24);
      b.from.mass = Math.max(0, b.from.mass - b.mass * (given - b.given));
      b.to.mass += b.mass * (taken - b.taken);
      b.given = given;
      b.taken = taken;
      if (!b.out) {
        // Away from the middle of everything, where it can be seen.
        const dx = b.to.x - b.from.x;
        const dy = b.to.y - b.from.y;
        const len = Math.hypot(dx, dy) || 1;
        const side = (b.from.x + b.to.x) * -dy + (b.from.y + b.to.y) * dx >= 0 ? 1 : -1;
        b.out = [(-dy / len) * side, (dx / len) * side];
      }
      const e = smooth(k);
      const mx = (b.from.x + b.to.x) / 2;
      const my = (b.from.y + b.to.y) / 2;
      const [ox, oy] = b.out;
      const far = Math.hypot(b.to.x - b.from.x, b.to.y - b.from.y);
      const own = Math.sqrt(b.mass);
      // Between two drops that touch it rolls through the notch of their joint; past others it goes round them.
      const s1 = b.from.r + own;
      const s2 = b.to.r + own;
      const half = (far + s1 + s2) / 2;
      let peak = far > 0 ? (2 * Math.sqrt(Math.max(0, half * (half - far) * (half - s1) * (half - s2)))) / far : own;
      for (const d of drops) {
        if (d === b.from || d === b.to || Math.hypot(d.x - mx, d.y - my) > far / 2 + d.r) continue;
        peak = Math.max(peak, (d.x - mx) * ox + (d.y - my) * oy + d.r + own * 0.7);
      }
      const lift = Math.min(peak, 1.5) * 2;
      const cx = mx + ox * lift;
      const cy = my + oy * lift;
      const u = 1 - e;
      b.r = Math.sqrt(Math.max(0, b.mass * (given - taken) * fill));
      b.x = clamp(u * u * b.from.x + 2 * u * e * cx + e * e * b.to.x, -halfW + b.r + EDGE, halfW - b.r - EDGE);
      b.y = clamp(u * u * b.from.y + 2 * u * e * cy + e * e * b.to.y, -halfH + b.r + EDGE, halfH - b.r - EDGE);
    }
    beads = beads.filter((b) => b.t < BEAD_SECONDS);
    if (owing && beads.length < MAX_BEADS / 2) pass();
    if (beads.length || fillTo === 0) return;
    // The last crumbs of rounding, and drops that have given everything away.
    for (const d of drops) d.mass = d.share;
    drops = drops.filter((d) => d.share > 0 || d.r > 0.001 || d.mass > 0);
  };

  const bondOf = (a: GooDrop, b: GooDrop) => {
    const key = pairKey(a, b);
    let bond = bonds.get(key);
    if (!bond || (bond.a !== a && bond.a !== b)) {
      bond = { a, b, stuck: false, waist: TORN };
      bonds.set(key, bond);
    }
    return bond;
  };

  const step = () => {
    const lack = fillTo - fill;
    fill = Math.abs(lack) < 0.003 ? fillTo : fill + (lack * 5.5 + Math.sign(lack) * 0.25) * STEP;
    if (fill === 0) {
      drops = [];
      beads = [];
      bonds.clear();
      return;
    }
    moveBeads();

    const held = find(grip?.key ?? null);
    const lead = held ? undefined : find(pulled);
    const rest = lead && lead.mass > 0 ? drops.filter((d) => d !== lead && d.mass > 0) : [];
    let own = { x: 0, y: 0 };
    let middle = { x: 0, y: 0 };
    let split = false;
    if (lead && rest.length) {
      split = true;
      const mass = rest.reduce((s, d) => s + d.mass, 0);
      const cx = rest.reduce((s, d) => s + d.x * d.mass, 0) / mass;
      const cy = rest.reduce((s, d) => s + d.y * d.mass, 0) / mass;
      const side = lead.x >= cx ? 1 : -1;
      const reach = (way: number) => Math.max(...rest.map((d) => (d.x - cx) * way + d.r));
      const back = reach(-side);
      const half = Math.min((lead.r * 2 + APART + reach(side) + back) / 2, halfW - EDGE);
      const lean = clamp((lead.y - cy) * 0.6, -0.3, 0.3);
      own = { x: side * (half - lead.r), y: lean };
      middle = { x: -side * (half - back), y: -lean * 0.4 };
    } else if (held) {
      middle = { x: -held.x * held.r * 0.35, y: -held.y * held.r * 0.25 };
    }

    for (const d of drops) {
      const goal = held === d && grip ? { x: grip.x, y: grip.y } : d === lead && split ? own : middle;
      const inHand = held === d;
      const k = inHand ? 190 : 46;
      const drag = inHand ? 24 : 9.5;
      // The rest stands taller when one was taken out, so that there is room beside it.
      const kx = inHand ? k : split && d !== lead ? k * 1.5 : k * 0.8;
      const ky = inHand ? k : split && d !== lead ? k * 0.9 : k * 1.3;
      d.vx += ((goal.x - d.x) * kx - d.vx * drag) * STEP;
      d.vy += ((goal.y - d.y) * ky - d.vy * drag) * STEP;
    }

    // Threads: who touches sticks, and is pulled along until the thread tears.
    for (let i = 0; i < drops.length; i++) {
      for (let j = i + 1; j < drops.length; j++) {
        const a = drops[i] as GooDrop;
        const b = drops[j] as GooDrop;
        const bond = bondOf(a, b);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1e-4;
        const gap = len - a.r - b.r;
        const inHand = a === held || b === held;
        const limit = inHand ? TEAR_HELD : TEAR;
        if (Math.min(a.r, b.r) < 0.01) bond.stuck = false;
        else if (gap < 0.02) bond.stuck = true;
        else if (gap > limit) bond.stuck = false;
        if (bond.stuck) bond.waist = 1 - 0.84 * Math.sqrt(clamp(gap / limit, 0, 1));
        else bond.waist = Math.max(TORN, bond.waist - (5 + (1 - bond.waist) * 5) * STEP);
        if (gap <= 0 || !bond.stuck) continue;
        const f = Math.min(gap, 0.5) * (inHand ? 16 : 9) * STEP;
        const share = b.mass / (a.mass + b.mass || 1);
        a.vx += (dx / len) * f * share * 2;
        a.vy += (dy / len) * f * share * 2;
        b.vx -= (dx / len) * f * (1 - share) * 2;
        b.vy -= (dy / len) * f * (1 - share) * 2;
      }
    }

    // A drop that is waiting for its mass keeps some room, or it would fill up inside another one.
    const room = drops.map((d) => (d.mass < d.share ? Math.max(d.r, Math.sqrt(d.share) * 0.55 * fill) : d.r));
    const before = drops.map((d) => [d.x, d.y] as const);
    for (const d of drops) {
      d.x += d.vx * STEP;
      d.y += d.vy * STEP;
    }
    // Drops cannot stand in each other: they are pushed apart, the lighter one further.
    for (let round = 0; round < 6; round++) {
      for (let i = 0; i < drops.length; i++) {
        for (let j = i + 1; j < drops.length; j++) {
          const a = drops[i] as GooDrop;
          const b = drops[j] as GooDrop;
          const ra = room[i] ?? 0;
          const rb = room[j] ?? 0;
          const small = Math.min(ra, rb);
          if (small <= 0) continue;
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let len = Math.hypot(dx, dy);
          if (len < 1e-4) {
            dx = 1e-4 * (j + 1);
            dy = 1e-4;
            len = Math.hypot(dx, dy);
          }
          const over = ra + rb - Math.min(PRESS, small * 0.5) - len;
          if (over <= 0) continue;
          const share = (b === held ? 9 : b.mass) / ((a === held ? 9 : a.mass) + (b === held ? 9 : b.mass) || 1);
          // Softly, so that mass arriving between two drops moves them without a jolt.
          const push = (over / len) * 0.5;
          a.x -= dx * push * share;
          a.y -= dy * push * share;
          b.x += dx * push * (1 - share);
          b.y += dy * push * (1 - share);
        }
      }
      for (const d of drops) {
        const w = Math.max(0, halfW - d.r - EDGE);
        const h = Math.max(0, halfH - d.r - EDGE);
        d.x = clamp(d.x, -w, w);
        d.y = clamp(d.y, -h, h);
      }
    }

    let speed = 0;
    drops.forEach((d, i) => {
      const [x, y] = before[i] as readonly [number, number];
      d.vx = (d.x - x) / STEP;
      d.vy = (d.y - y) / STEP;
      let v = Math.hypot(d.vx, d.vy);
      // What only creeps sticks: two drops would slide along each other for seconds. The longer it takes, the tougher it gets.
      const creep = CREEP + Math.max(0, busy - 1) * 0.35;
      if (busy > 0.5 && v < creep && d !== held) {
        const k = v / creep;
        d.x = x + (d.x - x) * k;
        d.y = y + (d.y - y) * k;
        d.vx *= k;
        d.vy *= k;
        v *= k;
      }
      speed = Math.max(speed, v);
      const k = v > 1e-4 ? Math.min(v * 0.05, 0.16) / v : 0;
      d.sx += (d.vx * k - d.sx) * 0.1;
      d.sy += (d.vy * k - d.sy) * 0.1;
      const dim = lit !== null && lit !== d.key && find(lit) ? 1 : 0;
      d.dim += (dim - d.dim) * (1 - Math.exp(-STEP * 12));
      if (Math.abs(dim - d.dim) < 0.004) d.dim = dim;
      speed = Math.max(speed, Math.abs(dim - d.dim));
    });
    weave();
    const moving = beads.length > 0 || fill !== fillTo || grip !== null || speed > 0.012 || threads.some((t) => !bonds.get(pairKey(t.a, t.b))?.stuck);
    quiet = moving ? 0 : quiet + STEP;
    busy = beads.length || grip || fill !== fillTo ? 0 : busy + STEP;
    if (quiet > 0.12 || busy > 5) {
      quiet = 1;
      for (const d of drops) d.vx = d.vy = d.sx = d.sy = 0;
    }
  };

  /** Draws the threads, and sets each drop's radius from what the threads leave it. */
  const weave = () => {
    threads = [];
    const lent = new Map<GooDrop, number>();
    for (const [key, bond] of bonds) {
      const { a, b, waist } = bond;
      if (!drops.includes(a) || !drops.includes(b)) {
        bonds.delete(key);
        continue;
      }
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1e-4;
      const gap = len - a.r - b.r;
      if (gap <= 0 || waist <= TORN || threads.length >= MAX_THREADS) continue;
      const fade = clamp((waist - TORN) / -TORN, 0, 1);
      const width = Math.min(a.r, b.r, 0.5) * 0.5 * fade * fade * smooth(gap / 0.1);
      if (width < 0.002) continue;
      const n1 = (a.r * 0.7) / len;
      const n2 = (b.r * 0.7) / len;
      threads.push({ a, b, x1: a.x + dx * n1, y1: a.y + dy * n1, x2: b.x - dx * n2, y2: b.y - dy * n2, width, waist });
      // The thread is made of the two drops: its area between them is taken off both.
      let area = 0;
      for (let i = 0; i < 12; i++) {
        const at = (a.r + (gap * (i + 0.5)) / 12 - a.r * 0.7) / (len * (1 - n1 - n2));
        const u = Math.abs(at * 2 - 1);
        area += (Math.max(0, width * (waist + (1 - waist) * u * u)) * 2 * gap) / 12;
      }
      for (const d of [a, b]) lent.set(d, (lent.get(d) ?? 0) + area / 2 / Math.PI);
    }
    for (const d of drops) d.r = Math.sqrt(Math.max(0, d.mass * fill - Math.min(lent.get(d) ?? 0, d.mass * 0.3)));
  };

  return {
    setParts,

    setRoom(w: number, h: number) {
      if (Math.abs(w - halfW) < 1e-3 && Math.abs(h - halfH) < 1e-3) return;
      halfW = w;
      halfH = h;
      stir();
    },

    advance(seconds: number): boolean {
      spare = Math.min(spare + seconds, 0.1);
      while (spare >= STEP) {
        spare -= STEP;
        step();
      }
      return quiet < 0.12 && !(fill === 0 && fillTo === 0);
    },

    settle() {
      beads = [];
      grip = null;
      fill = fillTo;
      if (!fill) drops = [];
      drops = drops.filter((d) => d.share > 0);
      if (drops.length) lay();
      for (const d of drops) d.dim = lit !== null && lit !== d.key && find(lit) ? 1 : 0;
      quiet = 1;
    },

    pull(key: string | null) {
      if (key === pulled) return;
      pulled = key;
      stir();
    },

    light(key: string | null) {
      if (key === lit) return;
      lit = key;
      stir();
    },

    hit(x: number, y: number, slack = 0.05): string | null {
      let best: string | null = null;
      let near = slack;
      for (const d of drops) {
        const far = Math.hypot(x - d.x, y - d.y) - d.r;
        if (d.r > 0 && far < near) {
          near = far;
          best = d.key;
        }
      }
      return best;
    },

    grab(key: string, x: number, y: number) {
      const d = find(key);
      if (!d) return;
      grip = { key, dx: d.x - x, dy: d.y - y, x: d.x, y: d.y };
      stir();
    },

    drag(x: number, y: number) {
      if (!grip) return;
      grip.x = x + grip.dx;
      grip.y = y + grip.dy;
      stir();
    },

    release() {
      if (!grip) return;
      grip = null;
      stir();
    },

    read: () => ({ drops, beads, threads, fill }),
  };
}

