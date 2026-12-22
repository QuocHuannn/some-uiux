/** @registry part-of="template-learning-app" */
/* The course as rules, without React: the steps of a lesson, whether an answer is right, and what it does to the learner's progress. */
import type { Bird, Course } from "./course-data";

export type Step =
  | { kind: "meet"; bird: string }
  /** Hear a song, name the bird. */
  | { kind: "who"; bird: string; options: string[] }
  /** Hear a song, find its picture. */
  | { kind: "picture"; bird: string; options: string[] }
  /** Put the phrases of a song in order. `start` is the order they are handed out in. */
  | { kind: "order"; bird: string; start: number[] }
  /** Set each note high or low. */
  | { kind: "tune"; bird: string }
  /** Four songs in a row: mark the places where this bird sings. */
  | { kind: "spot"; bird: string; line: string[] };

export type Asked = Exclude<Step, { kind: "meet" }>;
export type Answer = { kind: "one"; id: string | null } | { kind: "order"; order: number[] } | { kind: "tune"; tune: (0 | 1)[] } | { kind: "places"; places: number[] };

/** One thing that was answered wrong and waits to be asked again. */
export interface Missed {
  kind: Asked["kind"];
  bird: string;
  /** The bird it was taken for, when there was one. */
  took?: string;
}

export interface Progress {
  /** Ids of finished lessons. */
  done: string[];
  /** A lesson that was left half way. */
  at: { lesson: string; step: number; missed: Missed[]; right: number } | null;
  review: Missed[];
  /** ISO days with something finished. */
  days: string[];
  /** The last answers for each bird, newest last. */
  record: Record<string, boolean[]>;
  finishedOn: string | null;
  /** The last day a new lesson was finished. A review or a practice counts for the streak, not as the day's lesson. */
  lessonOn?: string | null;
}

export const EMPTY: Progress = { done: [], at: null, review: [], days: [], record: {}, finishedOn: null, lessonOn: null };

const KINDS: readonly string[] = ["who", "picture", "order", "tune", "spot"] satisfies Asked["kind"][];
const isDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x));

/**
 * Progress from outside (storage, an account, an older version of the course), or null when it is not progress at all.
 * Each field is read on its own, so one damaged part does not cost the rest, and lessons and birds that are gone are left out.
 */
export function readProgress(saved: unknown, c: Course): Progress | null {
  if (!saved || typeof saved !== "object") return null;
  const s = saved as { [K in keyof Progress]?: unknown };
  if (!Array.isArray(s.done)) return null;
  const bird = (id: unknown): id is string => c.birds.some((b) => b.id === id);
  const whole = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0);
  const missed = (list: unknown): Missed[] =>
    (Array.isArray(list) ? (list as (Partial<Missed> | null)[]) : []).flatMap((m) => (m && KINDS.includes(m.kind ?? "") && bird(m.bird) ? [{ kind: m.kind as Missed["kind"], bird: m.bird, ...(bird(m.took) ? { took: m.took } : {}) }] : []));
  const at = s.at && typeof s.at === "object" ? (s.at as Record<string, unknown>) : null;
  const record = s.record && typeof s.record === "object" ? Object.entries(s.record) : [];
  return {
    done: c.lessons.map((l) => l.id).filter((id) => (s.done as unknown[]).includes(id)),
    at: at && c.lessons.some((l) => l.id === at.lesson) ? { lesson: String(at.lesson), step: whole(at.step), missed: missed(at.missed), right: whole(at.right) } : null,
    review: missed(s.review),
    days: Array.isArray(s.days) ? [...new Set(s.days.filter(isDay))] : [],
    record: Object.fromEntries(record.flatMap(([id, list]) => (bird(id) && Array.isArray(list) ? [[id, list.map(Boolean).slice(-6)]] : []))),
    finishedOn: isDay(s.finishedOn) ? s.finishedOn : null,
    lessonOn: isDay(s.lessonOn) ? s.lessonOn : null,
  };
}

/** Repeatable, so a lesson that is left and opened again asks the same things in the same places. */
function shuffled<T>(list: readonly T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) ^ (h >>> 13);
    const j = (h >>> 0) % (i + 1);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export const birdOf = (c: Course, id: string): Bird => c.birds.find((b) => b.id === id) ?? (c.birds[0] as Bird);
/** A bird's name inside a sentence: "the wood pigeon". */
export const plainOf = (b: Bird) => b.plain ?? b.name.toLowerCase();
/** Birds of the lessons that are done, in lesson order. */
export const knownBirds = (c: Course, done: readonly string[]) => c.lessons.filter((l) => done.includes(l.id)).flatMap((l) => l.birds);

/** The bird it is most often taken for: the other one of its lesson. */
export const twinOf = (c: Course, id: string) => c.lessons.find((l) => l.birds.includes(id))?.birds.find((b) => b !== id);

const others = (c: Course, id: string, count: number, from: readonly string[], seed: string) => {
  const twin = twinOf(c, id);
  const rest = shuffled(
    from.filter((x) => x !== id && x !== twin),
    seed,
  );
  return [...(twin ? [twin] : []), ...rest].slice(0, count);
};

/** One question about one bird. `pool` is what the learner has met, so nobody is asked to rule out a stranger. */
export function ask(c: Course, kind: Asked["kind"], id: string, pool: readonly string[], seed: string, options = 3): Asked {
  const b = birdOf(c, id);
  if (kind === "order" && b.phrases.length >= 3) {
    const right = b.phrases.map((_, i) => i);
    let start = shuffled(right, seed);
    if (start.every((x, i) => x === i)) start = [...right.slice(1), 0];
    return { kind, bird: id, start };
  }
  if (kind === "tune" && b.tune) return { kind, bird: id };
  if (kind === "spot") {
    const [a = id, z = a] = others(c, id, 2, pool, seed);
    return { kind, bird: id, line: shuffled([id, id, a, z], `${seed}line`) };
  }
  return { kind: kind === "picture" ? "picture" : "who", bird: id, options: shuffled([id, ...others(c, id, options - 1, pool, seed)], `${seed}options`) };
}

/** Eight steps: meet both birds, tell them apart five ways, then one from an earlier morning. */
export function lessonSteps(c: Course, index: number): Step[] {
  const lesson = c.lessons[index];
  if (!lesson) return [];
  const [a, b] = lesson.birds;
  const before = c.lessons.slice(0, index).flatMap((l) => l.birds);
  const pool = [...before, a, b];
  // A song of a few clear notes is asked as a tune, one with phrases as an order; the second bird first.
  const how = (id: string): Asked["kind"] => (birdOf(c, id).tune ? "tune" : birdOf(c, id).phrases.length >= 3 ? "order" : "picture");
  const built = how(b) === "picture" ? a : b;
  const old = before.length ? (shuffled(before, lesson.id)[0] ?? a) : a;
  return [
    { kind: "meet", bird: a },
    { kind: "meet", bird: b },
    ask(c, "who", a, pool, `${lesson.id}2`),
    ask(c, "picture", b, pool, `${lesson.id}3`),
    ask(c, how(built), built, pool, `${lesson.id}4`),
    ask(c, "spot", a, pool, `${lesson.id}5`),
    ask(c, "who", b, pool, `${lesson.id}6`, 4),
    ask(c, "picture", old, pool, `${lesson.id}7`),
  ];
}

/** A missed question asked again, with its answers in other places. */
export const askAgain = (c: Course, m: Missed, pool: readonly string[], round: number) => ask(c, m.kind, m.bird, pool, `${m.kind}${m.bird}${round}`);

export function blank(s: Asked, c: Course): Answer {
  if (s.kind === "order") return { kind: "order", order: s.start };
  if (s.kind === "tune") return { kind: "tune", tune: (birdOf(c, s.bird).tune ?? []).map(() => 0) };
  if (s.kind === "spot") return { kind: "places", places: [] };
  return { kind: "one", id: null };
}

/** Whether there is anything to check yet. */
export const answered = (a: Answer) => (a.kind === "one" ? a.id !== null : a.kind === "places" ? a.places.length > 0 : true);

export function isRight(s: Asked, a: Answer, c: Course): boolean {
  if (a.kind === "one") return a.id === s.bird;
  if (a.kind === "order") return a.order.every((x, i) => x === i);
  if (a.kind === "tune") return (birdOf(c, s.bird).tune ?? []).every((x, i) => x === a.tune[i]);
  return s.kind === "spot" && s.line.every((id, i) => (id === s.bird) === a.places.includes(i));
}

const same = (a: Missed, b: Missed) => a.kind === b.kind && a.bird === b.bird;

/** What one answer changes: the bird's record, and the list of things to hear again. `settles` is true in a review, where a right answer takes it off. */
export function afterAnswer(p: Progress, m: Missed, right: boolean, settles: boolean): Progress {
  const review = right ? (settles ? p.review.filter((x) => !same(x, m)) : p.review) : [...p.review.filter((x) => !same(x, m)), m];
  return { ...p, review, record: { ...p.record, [m.bird]: [...(p.record[m.bird] ?? []), right].slice(-6) } };
}

/** What finishing something changes: today counts, and a lesson is done. */
export function afterFinish(p: Progress, c: Course, lesson: string | null, today: string): Progress {
  const done = lesson && !p.done.includes(lesson) ? [...p.done, lesson] : p.done;
  const all = c.lessons.every((l) => done.includes(l.id));
  return { ...p, done, at: null, days: p.days.includes(today) ? p.days : [...p.days, today], finishedOn: p.finishedOn ?? (all ? today : null), lessonOn: done === p.done ? (p.lessonOn ?? null) : today };
}

/** Days in a row up to today, or up to yesterday while today is still open. */
export function streakOf(days: readonly string[], today: string): number {
  let n = 0;
  let d = days.includes(today) ? today : shiftDay(today, -1);
  while (days.includes(d)) {
    n++;
    d = shiftDay(d, -1);
  }
  return n;
}

export function shiftDay(iso: string, by: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}

/** The made-up learner of the demo: three lessons in, stopped in the middle of the fourth, four mornings in a row. */
export function demoProgress(today: string): Progress {
  return {
    done: ["l1", "l2", "l3"],
    at: { lesson: "l4", step: 3, missed: [], right: 1 },
    review: [
      { kind: "picture", bird: "song-thrush", took: "blackbird" },
      { kind: "who", bird: "chiffchaff", took: "great-tit" },
      { kind: "tune", bird: "wood-pigeon" },
    ],
    days: [1, 2, 3, 4, 6].map((n) => shiftDay(today, -n)),
    record: { "great-tit": [true, true, false, true], chiffchaff: [true, false, true, false], "wood-pigeon": [true, false], "collared-dove": [true, true, true], blackbird: [true, true], "song-thrush": [true, false, false], robin: [true] },
    finishedOn: null,
  };
}
