// The drawing of Phase Ledger: where every block of time sits in the day, week and month views, and how the blocks
// travel from one to the other. No React.

import { onPaper } from "@/lib/some-uiux/utils";

export interface PhaseBlock {
  /** Id of a phase. */
  phase: string;
  /** Minutes from the midnight that starts the day; below 0 is the evening before, above 1440 the morning after. */
  start: number;
  end: number;
}

export interface PhaseDay {
  /** "YYYY-MM-DD". */
  date: string;
  blocks: readonly PhaseBlock[];
}

/** 0 is Sunday, 6 is Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type LedgerView = "day" | "week" | "month";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One rectangle on the canvas. `n` is its place among the blocks of its phase that day, or -1 for the whole phase. */
interface Mark extends Rect {
  date: string;
  slot: number;
  phase: number;
  n: number;
}

export interface LedgerState {
  view: LedgerView;
  /** The day in day view, and the one whose blocks travel when the view changes. */
  date: string;
  /** Days in view, left to right. One in day view. */
  slots: readonly string[];
  days: ReadonlyMap<string, PhaseDay>;
  phases: readonly { id: string; color: string }[];
  /** Hours on show in day view, in minutes. */
  from: number;
  to: number;
  /** Top of the scale in week and month view, in minutes. */
  max: number;
}

/* Adapted from educlopez/smoothui (MIT, Copyright (c) 2024 Eduardo Calvo) packages/smoothui/components/phase-ledger at dae24ee. */

const DAY = 86_400_000;
export const dayNumber = (key: string) => Math.round(Date.parse(`${key}T00:00:00Z`) / DAY);
export const dayKey = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);

/** The days a view shows around `date`. */
export function slotsOf(view: LedgerView, date: string, weekStartsOn: Weekday): string[] {
  if (view === "day") return [date];
  if (view === "week") {
    const n = dayNumber(date);
    const first = n - ((new Date(`${date}T00:00:00Z`).getUTCDay() - weekStartsOn + 7) % 7);
    return Array.from({ length: 7 }, (_, i) => dayKey(first + i));
  }
  const [y, m] = date.split("-").map(Number) as [number, number];
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => `${date.slice(0, 8)}${String(i + 1).padStart(2, "0")}`);
}

/** `date` moved by one screen of `view`, on the same weekday or day of the month where there is one. */
export function turnPage(view: LedgerView, date: string, by: 1 | -1): string {
  if (view !== "month") return dayKey(dayNumber(date) + by * (view === "day" ? 1 : 7));
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const last = new Date(Date.UTC(y, m - 1 + by + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + by, Math.min(d, last))).toISOString().slice(0, 10);
}

const lengthOf = (b: PhaseBlock) => Math.max(0, b.end - b.start);
export const minutesOf = (day: PhaseDay | undefined, phase: string) => day?.blocks.reduce((n, b) => n + (b.phase === phase ? lengthOf(b) : 0), 0) ?? 0;

/** Whole minutes for `values` that add up to their rounded sum, largest remainder first, so the parts match the total. */
export function wholeMinutes(values: readonly number[]): number[] {
  const out = values.map(Math.floor);
  const left = Math.round(values.reduce((a, b) => a + b, 0)) - out.reduce((a, b) => a + b, 0);
  const order = values.map((v, i) => ({ i, rest: v - Math.floor(v) })).sort((a, b) => b.rest - a.rest);
  for (const { i } of order.slice(0, left)) out[i]!++;
  return out;
}

/** Steps for an axis of `span` minutes that give `most` marks or fewer. */
export const axisStep = (span: number, most: number) => [30, 60, 120, 180, 240, 360, 480, 720, 1440].find((s) => span / s <= most) ?? 1440;

const GAP = 1.5;

/** Day view: a lane for each phase, the blocks laid out along the hours. */
function laneMarks(s: LedgerState, w: number, h: number): Mark[] {
  const lane = h / Math.max(1, s.phases.length);
  const tall = Math.min(20, lane * 0.56);
  const px = w / Math.max(1, s.to - s.from);
  const seen = s.phases.map(() => 0);
  return [...(s.days.get(s.date)?.blocks ?? [])]
    .sort((a, b) => a.start - b.start)
    .flatMap((b) => {
      const phase = s.phases.findIndex((p) => p.id === b.phase);
      if (phase < 0 || lengthOf(b) <= 0) return [];
      return { date: s.date, slot: 0, phase, n: seen[phase]!++, x: (b.start - s.from) * px, y: lane * phase + (lane - tall) / 2, w: Math.max(2, lengthOf(b) * px), h: tall };
    });
}

/** Week and month view: a stack for each day, the phases in the order of the lanes. */
function stackMarks(s: LedgerState, w: number, h: number): Mark[] {
  const slot = w / Math.max(1, s.slots.length);
  const wide = Math.min(36, slot * 0.62);
  return s.slots.flatMap((date, i) => {
    let y = h;
    const out: Mark[] = [];
    for (let phase = s.phases.length - 1; phase >= 0; phase--) {
      const minutes = minutesOf(s.days.get(date), s.phases[phase]!.id);
      if (!minutes) continue;
      const tall = (minutes / s.max) * h;
      y -= tall;
      out.push({ date, slot: i, phase, n: -1, x: i * slot + (slot - wide) / 2, y: y + (phase ? GAP : 0), w: wide, h: Math.max(1, tall - GAP) });
    }
    return out;
  });
}

/** A phase of one day cut into its blocks, first block on top, so they can come apart. */
function sliced(mark: Mark, day: PhaseDay | undefined, id: string): Mark[] {
  const blocks = [...(day?.blocks ?? [])].filter((b) => b.phase === id && lengthOf(b) > 0).sort((a, b) => a.start - b.start);
  const total = blocks.reduce((n, b) => n + lengthOf(b), 0);
  let y = mark.y;
  return blocks.map((b, n) => {
    const h = (lengthOf(b) / total) * mark.h;
    const out = { ...mark, n, y, h };
    y += h;
    return out;
  });
}

interface Tween {
  mark: Mark;
  from: Rect;
  delay: number;
  leaves: boolean;
}

export interface LedgerPlot {
  show(state: LedgerState): void;
  /** Keeps one block (day view) or one day (week and month) at full strength and fades the rest. */
  point(index: number | null): void;
  destroy(): void;
}

const RUN = 520;
const ease = (t: number) => 1 - (1 - t) ** 4;

/** Draws the ledger into `canvas` and runs frames only while blocks travel. */
export function createLedgerPlot(canvas: HTMLCanvasElement, reduced: () => boolean): LedgerPlot {
  const ctx = canvas.getContext("2d");
  let state: LedgerState | null = null;
  let tweens: Tween[] = [];
  let started = 0;
  /** The last change went between the day and a longer view. */
  let crossed = false;
  let raf = 0;
  let w = 0;
  let h = 0;
  let pointed: number | null = null;
  let ink: string[] = [];
  let line = "";

  const probe = document.createElement("span");
  probe.hidden = true;
  canvas.parentElement?.append(probe);
  const resolve = (value: string) => {
    probe.style.color = "";
    probe.style.color = value;
    return getComputedStyle(probe).color;
  };
  const readColors = () => {
    ink = state?.phases.map((p) => resolve(p.color)) ?? [];
    line = resolve("color-mix(in srgb, var(--foreground) 22%, transparent)");
  };

  const scene = (s: LedgerState) => (s.view === "day" ? laneMarks(s, w, h) : stackMarks(s, w, h));
  /** Where a tween is drawn right now. */
  const at = (t: Tween, now: number): Rect => {
    const k = ease(Math.min(1, Math.max(0, (now - started - t.delay) / RUN)));
    const m = t.mark;
    return { x: t.from.x + (m.x - t.from.x) * k, y: t.from.y + (m.y - t.from.y) * k, w: t.from.w + (m.w - t.from.w) * k, h: t.from.h + (m.h - t.from.h) * k };
  };

  const draw = (now: number): boolean => {
    if (!ctx || !state) return false;
    ctx.clearRect(0, 0, w, h);
    let busy = false;
    const day = state.view === "day";
    const dim = (t: Tween, i: number) => pointed !== null && (day ? i !== pointed : t.mark.slot !== pointed);
    // Day view joins each block to the next, the way a step chart does, once the blocks are in their lanes.
    const settled = ease(Math.min(1, Math.max(0, (now - started - 180) / RUN)));
    if (day && settled > 0) {
      const blocks = tweens.filter((t) => !t.leaves).map((t) => t.mark);
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      ctx.globalAlpha = reduced() ? 1 : settled;
      ctx.beginPath();
      blocks.forEach((b, i) => {
        const next = blocks[i + 1];
        if (!next || Math.abs(next.x - (b.x + b.w)) > 3 || next.phase === b.phase) return;
        const x = Math.round(next.x) + 0.5;
        const [a, z] = b.y < next.y ? [b.y + b.h, next.y] : [next.y + next.h, b.y];
        ctx.moveTo(x, a);
        ctx.lineTo(x, z);
      });
      ctx.stroke();
    }
    tweens.forEach((t, i) => {
      const r = at(t, now);
      const done = now - started - t.delay >= RUN;
      if (!done) busy = true;
      if ((t.leaves && done) || r.w <= 0.2 || r.h <= 0.2) return;
      ctx.globalAlpha = dim(t, i) ? 0.32 : 1;
      ctx.fillStyle = ink[t.mark.phase] ?? line;
      ctx.beginPath();
      // Blocks that gather into one bar lose their corners and the seams between them on the way in.
      const k = ease(Math.min(1, Math.max(0, (now - started - t.delay) / RUN)));
      const joined = t.mark.n < 0 || t.leaves ? 0 : day ? (crossed ? 1 - k : 0) : k;
      ctx.roundRect(r.x, r.y, r.w, r.h + joined * 0.6, Math.min(3, r.w / 2, r.h / 2) * (1 - joined));
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (!busy && tweens.some((t) => t.leaves || (!day && t.mark.n >= 0))) {
      // Everyone has arrived: the blocks of the day that travelled become plain phases again.
      settle();
      return draw(now);
    }
    return busy;
  };
  const settle = () => {
    if (!state) return;
    started = -1e9;
    tweens = scene(state).map((mark) => ({ mark, from: mark, delay: 0, leaves: false }));
  };
  const tick = (now: number) => {
    raf = 0;
    if (draw(now)) raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };

  /** Pairs what is on screen with what comes next. */
  const travel = (prev: LedgerState, next: LedgerState) => {
    const now = performance.now();
    let was: Mark[] = tweens.filter((t) => !t.leaves).map((t) => ({ ...t.mark, ...at(t, now) }));
    let will = scene(next);
    const crossing = (prev.view === "day") !== (next.view === "day");
    crossed = crossing;
    if (crossing) {
      // The day view's day comes apart into its blocks, or its blocks gather into the day.
      const date = next.view === "day" ? next.date : prev.date;
      const cut = (marks: Mark[], phases: LedgerState) => marks.flatMap((m) => (m.date === date && m.n < 0 ? sliced(m, next.days.get(date) ?? prev.days.get(date), phases.phases[m.phase]?.id ?? "") : m));
      if (next.view === "day") was = cut(was, prev);
      else will = cut(will, next);
    }
    const key = (m: Mark) => (crossing || prev.view !== next.view ? `${m.date}:${m.phase}:${m.n}` : prev.view === "day" ? `${m.phase}:${m.n}` : `${m.slot}:${m.phase}`);
    const from = new Map(was.map((m) => [key(m), m]));
    const origin = next.view === "day" ? 0 : Math.max(0, next.slots.indexOf(prev.date));
    const floor = (m: Mark): Rect => (crossing || prev.view !== "day" ? { ...m, y: h, h: 0 } : { ...m, x: m.x + m.w / 2, w: 0 });
    tweens = will.map((mark) => {
      const old = from.get(key(mark));
      from.delete(key(mark));
      return { mark, from: old ?? floor(mark), delay: old ? (crossing ? Math.min(120, mark.n * 10) : 0) : crossing ? 60 + Math.min(240, Math.abs(mark.slot - origin) * 24) : 0, leaves: false };
    });
    for (const gone of from.values()) tweens.push({ mark: { ...gone, ...floor(gone) }, from: gone, delay: 0, leaves: true });
    started = now;
  };

  const measure = () => {
    const nw = canvas.clientWidth;
    const nh = canvas.clientHeight;
    if (!nw || !nh) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(nw * dpr);
    canvas.height = Math.round(nh * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    w = nw;
    h = nh;
    settle();
    draw(performance.now());
  };
  const ro = new ResizeObserver(() => {
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) measure();
  });
  ro.observe(canvas);
  const offPaper = onPaper(measure, () => canvas);
  const retint = () => {
    readColors();
    wake();
  };
  const mo = new MutationObserver(retint);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
  const scheme = window.matchMedia("(prefers-color-scheme: dark)");
  scheme.addEventListener("change", retint);

  return {
    show(next) {
      const prev = state;
      state = next;
      readColors();
      pointed = null;
      if (!w) measure();
      if (!prev || reduced() || (prev.view === next.view && prev.slots[0] === next.slots[0] && prev.days === next.days)) settle();
      else travel(prev, next);
      wake();
    },
    point(index) {
      pointed = index;
      wake();
    },
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
      offPaper();
      mo.disconnect();
      scheme.removeEventListener("change", retint);
      probe.remove();
    },
  };
}
