/** @registry part-of="flashcards" */
/** Pure parts of Flashcards: when a card comes back, and which card is next. No React and no clock: the time is always passed in. */

export type Rating = "again" | "hard" | "good" | "easy";
export const RATINGS: readonly Rating[] = ["again", "hard", "good", "easy"];

const MINUTE = 60_000;
export const DAY = 86_400_000;

/** What is remembered about a card between sessions. A card without one is new. Plain JSON: store it as it is. */
export interface CardProgress {
  /** When it comes back, ms since epoch. */
  due: number;
  /** When it was last rated, ms since epoch. */
  last: number;
  /** Days until it comes back. 0 while it is still being learned. */
  days: number;
  /** How fast the days grow: 2.5 means two and a half times as long after each Good. */
  ease: number;
  /** Place in the short steps while learning, null once it has left them. */
  step: number | null;
  /** Ratings so far, and how often it was forgotten after it had been learned. */
  reviews: number;
  lapses: number;
}

export interface StudySettings {
  /** Minutes between the first looks at a new card. */
  steps: readonly number[];
  /** Minutes until a forgotten card is shown again. */
  relearn: number;
  /** Days after the last step, and after Easy on a new card. */
  graduate: number;
  easy: number;
  /** Longest wait in days. */
  longest: number;
}
export const STUDY_SETTINGS: StudySettings = { steps: [1, 10], relearn: 10, graduate: 1, easy: 4, longest: 365 * 3 };

const START_EASE = 2.5;
const LOWEST_EASE = 1.3;

/** The progress of a card after a rating. The same input always gives the same date, so what a button says is what happens. */
export function rate(was: CardProgress | undefined, rating: Rating, now: number, settings: Partial<StudySettings> = {}): CardProgress {
  const s = { ...STUDY_SETTINGS, ...settings };
  const steps = s.steps.length ? s.steps : [1];
  const ease = was?.ease ?? START_EASE;
  const base = { last: now, ease, reviews: (was?.reviews ?? 0) + 1, lapses: was?.lapses ?? 0 };
  const soon = (minutes: number, step: number, days = 0): CardProgress => ({ ...base, step, days, due: now + minutes * MINUTE });
  const later = (days: number, nextEase = ease): CardProgress => {
    const d = Math.min(s.longest, Math.max(1, Math.round(days)));
    return { ...base, ease: Math.max(LOWEST_EASE, nextEase), step: null, days: d, due: now + d * DAY };
  };

  if (!was || was.step !== null) {
    // Learning, or learning again after it was forgotten (then `days` still holds how long it had lasted).
    const step = was?.step ?? 0;
    const again = !!was && was.days > 0;
    const here = again ? s.relearn : steps[Math.min(step, steps.length - 1)]!;
    if (rating === "again") return soon(again ? s.relearn : steps[0]!, 0, was?.days);
    // Hard: between this step and the next, or half as long again on the last one.
    if (rating === "hard") return soon(!again && step + 1 < steps.length ? (here + steps[step + 1]!) / 2 : here * 1.5, step, was?.days);
    if (again) return later(Math.max(s.graduate, was.days * (rating === "easy" ? 0.5 : 0.25)));
    if (rating === "easy") return later(Math.max(s.easy, s.graduate + 1));
    return step + 1 < steps.length ? soon(steps[step + 1]!, step + 1) : later(s.graduate);
  }

  if (rating === "again") return { ...soon(s.relearn, 0, was.days), ease: Math.max(LOWEST_EASE, ease - 0.2), lapses: base.lapses + 1 };
  // Known after a longer wait than planned counts for more; looked at early counts only for the days that passed.
  const waited = Math.max(0, (now - was.last) / DAY);
  const early = waited < was.days - 0.5;
  const over = Math.max(0, waited - was.days);
  const hard = early ? was.days : was.days * 1.2;
  const good = early ? Math.max(was.days, waited * ease) : (was.days + over / 2) * ease;
  const easy = early ? Math.max(was.days, waited * ease) * 1.3 : (was.days + over) * ease * 1.3;
  const h = Math.max(1, Math.round(hard));
  if (rating === "hard") return later(h, ease - 0.15);
  // Every button is at least a day further than the one before it.
  const g = Math.max(h + 1, Math.round(good));
  return rating === "good" ? later(g) : later(Math.max(g + 1, Math.round(easy)), ease + 0.15);
}

const midnight = (at: number) => new Date(at).setHours(0, 0, 0, 0);

/** Whether a card is up. One that waits for days is up from the morning of its day, not from the minute it was rated at. */
export const isDue = (p: CardProgress | undefined, now: number) => !p || (p.step === null ? midnight(p.due) <= now : p.due <= now);

/** "1 min", "10 min", "3 days", "2 weeks", "5 months", "1.2 years". */
export function waitText(ms: number): string {
  const n = (v: number, unit: string) => `${v} ${unit}${v === 1 ? "" : "s"}`;
  const minutes = ms / MINUTE;
  if (minutes < 1) return "< 1 min";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  if (ms < DAY - MINUTE) return n(Math.round(minutes / 60), "hour");
  const days = Math.round(ms / DAY);
  if (days < 14) return n(days, "day");
  if (days < 60) return n(Math.round(days / 7), "week");
  if (days < 365) return n(Math.round(days / 30.4), "month");
  return n(Number((days / 365).toFixed(1)), "year");
}

/* ── A session ── */

export interface StudySession {
  /** Cards not looked at yet, in order. The first is on the table unless a card from `soon` is. */
  waiting: readonly string[];
  /** Cards that come back in this session, with their time. */
  soon: readonly { id: string; due: number }[];
  current: string | null;
  /** What has changed since the session began. */
  progress: Readonly<Record<string, CardProgress>>;
  log: readonly { id: string; rating: Rating; first: boolean }[];
}

/** The next card: one whose minutes are up, else a new one, else the one that is up soonest, so nobody waits for a clock. */
function deal(session: Omit<StudySession, "current">, now: number, not: string | null): StudySession {
  const soon = [...session.soon].sort((a, b) => a.due - b.due);
  const up = soon.find((s) => s.due <= now && s.id !== not) ?? (session.waiting.length ? undefined : (soon.find((s) => s.id !== not) ?? soon[0]));
  if (up) return { ...session, soon: session.soon.filter((s) => s.id !== up.id), current: up.id };
  return { ...session, waiting: session.waiting.slice(1), current: session.waiting[0] ?? null };
}

/** Starts a session with the cards that are up. `all` takes every card, for studying ahead. */
export function startSession(ids: readonly string[], progress: Readonly<Record<string, CardProgress>>, now: number, all = false): StudySession {
  return deal({ waiting: ids.filter((id) => all || isDue(progress[id], now)), soon: [], progress: {}, log: [] }, now, null);
}

/** Rates the card on the table and deals the next one. */
export function rateCurrent(session: StudySession, was: CardProgress | undefined, rating: Rating, now: number, settings?: Partial<StudySettings>): StudySession {
  const id = session.current;
  if (id === null) return session;
  const next = rate(was, rating, now, settings);
  return deal(
    {
      waiting: session.waiting,
      soon: next.step === null ? session.soon : [...session.soon, { id, due: next.due }],
      progress: { ...session.progress, [id]: next },
      log: [...session.log, { id, rating, first: !session.log.some((l) => l.id === id) }],
    },
    now,
    id,
  );
}

/** Cards that came in or went away while a session is running: new ones go to the end, gone ones leave. */
export function syncSession(session: StudySession, ids: readonly string[], added: readonly string[], now: number): StudySession {
  const has = new Set(ids);
  const next = { ...session, waiting: [...session.waiting.filter((id) => has.has(id)), ...added], soon: session.soon.filter((s) => has.has(s.id)) };
  return session.current !== null && has.has(session.current) ? next : deal(next, now, null);
}
