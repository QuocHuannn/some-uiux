/** @registry part-of="template-job-board" */
/* The clock, the pay, the search in the address and the kept drafts of JobBoardTemplate. No React. */
import type { Board, Job, Weekday } from "./job-board-data";

/* ── The clock ── */

const DAY = 1440;
export const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
export const clock = (m: number) => `${String(Math.floor((((m % DAY) + DAY) % DAY) / 60)).padStart(2, "0")}:${String(Math.round((((m % DAY) + DAY) % DAY) % 60)).padStart(2, "0")}`;

export interface Axis {
  from: number;
  to: number;
}
export function axisOf(b: Board): Axis {
  const from = minutes(b.axis.from);
  const to = minutes(b.axis.to);
  return { from, to: to <= from ? to + DAY : to };
}
/** A clock time on the axis, counted in minutes that may pass midnight. */
export const onAxis = (hhmm: string, axis: Axis) => {
  const m = minutes(hhmm);
  return m < axis.from ? m + DAY : m;
};
export const share = (m: number, axis: Axis) => (m - axis.from) / (axis.to - axis.from);
/** The first time the clock says `hhmm` at or after `from`. */
export const following = (hhmm: string, from: number) => from + ((((minutes(hhmm) - from) % DAY) + DAY) % DAY);
export function hoursOf(j: Pick<Job, "start" | "end">, axis: Axis): [start: number, end: number] {
  const at = onAxis(j.start, axis);
  // A shift that starts before the clock does is on its left, not a day later.
  const s = at >= axis.to ? at - DAY : at;
  const e = following(j.end, s);
  return [s, e === s ? e + DAY : e];
}
export function lengthLabel(min: number): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return [h ? `${h} h` : "", m || !h ? `${m} min` : ""].filter(Boolean).join(" ");
}

/* ── Days ── */

export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const shiftsAWeek = (j: Job) => ("fixed" in j.days ? j.days.fixed.length : j.days.perWeek);
/** Monday to Friday; Friday, Saturday and Sunday. */
/** Today, yesterday, 4 days ago, last week. */
export function postedLabel(days: number, locale: string): string {
  const f = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  return days < 7 ? f.format(-days, "day") : f.format(-Math.floor(days / 7), "week");
}
export function daysLabel(j: Job): string {
  if (!("fixed" in j.days)) return j.days.rota;
  const list: Weekday[] = j.days.fixed;
  // A run may cross the weekend: Sunday to Thursday is written in that order in the data.
  const run = list.length > 2 && list.every((d, i) => i === 0 || d === (list[i - 1]! + 1) % 7);
  if (run) return `${DAY_NAMES[list[0]!]} to ${DAY_NAMES[list[list.length - 1]!]}`;
  const names = list.map((d) => DAY_NAMES[d]);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : (names[0] ?? "");
}

/* ── Pay ── */

export interface Pay {
  /** Everything, divided by the paid hours. */
  hour: number;
  week: number;
  paidHours: number;
  /** Hours of the shift that earn the extra. */
  extraHours: number;
}
/** The one number to compare: base plus the extra for the hours it covers, unpaid breaks left out. */
export function payOf(j: Job, axis: Axis): Pay {
  const [s, e] = hoursOf(j, axis);
  const paid = e - s - j.unpaid;
  let extra = 0;
  if (j.extra) {
    const a = minutes(j.extra.from);
    const length = (minutes(j.extra.to) - a + DAY) % DAY || DAY;
    // The stretch comes round every day: look at the evening before, this one and the next.
    for (const start of [a - DAY, a, a + DAY]) extra += Math.max(0, Math.min(e, start + length) - Math.max(s, start));
    // An unpaid break takes its share of the extra hours with it.
    extra *= paid / (e - s);
  }
  const shift = (j.base * paid) / 60 + ((j.extra?.share ?? 0) * j.base * extra) / 60;
  return { hour: (shift * 60) / paid, week: shift * shiftsAWeek(j), paidHours: paid / 60, extraHours: extra / 60 };
}
/** As many decimals as the currency has, unless told otherwise. */
export const money = (n: number, b: Pick<Board, "locale" | "currency">, digits?: number) => new Intl.NumberFormat(b.locale, { style: "currency", currency: b.currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);

/* ── The search, kept in the address ── */

export interface Search {
  q: string;
  trades: string[];
  area: string;
  /** Minutes on the axis; null means the end of it. */
  from: number | null;
  until: number | null;
  pay: number;
  taught: boolean;
  view: "open" | "saved" | "sent";
  sort: "start" | "pay" | "new";
}
export const EMPTY: Search = { q: "", trades: [], area: "", from: null, until: null, pay: 0, taught: false, view: "open", sort: "start" };

const compact = (m: number) => clock(m).replace(":", "");
export function toAddress(s: Search, job: string | null): string {
  const p = new URLSearchParams();
  if (s.q.trim()) p.set("q", s.q.trim());
  if (s.trades.length) p.set("trade", s.trades.join("."));
  if (s.area) p.set("area", s.area);
  if (s.from !== null) p.set("from", compact(s.from));
  if (s.until !== null) p.set("until", compact(s.until));
  if (s.pay) p.set("pay", String(s.pay));
  if (s.taught) p.set("taught", "1");
  if (s.view !== "open") p.set("view", s.view);
  if (s.sort !== "start") p.set("sort", s.sort);
  if (job) p.set("job", job);
  const text = p.toString();
  return text ? `?${text}` : "";
}
/** Reads an address back. Anything that is not on this board is dropped, so an old link still opens; `gone` is a job that left it. */
export function fromAddress(text: string, b: Board): { search: Search; job: string | null; gone: boolean } {
  const p = new URLSearchParams(text.replace(/^[#?]+/, ""));
  const axis = axisOf(b);
  const time = (k: string) => {
    const v = p.get(k);
    if (!v || !/^([01]\d|2[0-3])[0-5]\d$/.test(v)) return null;
    const m = onAxis(`${v.slice(0, 2)}:${v.slice(2)}`, axis);
    return m > axis.from && m < axis.to ? m : null;
  };
  const from = time("from");
  const until = time("until");
  const pay = Number(p.get("pay"));
  const job = p.get("job");
  return {
    search: {
      q: p.get("q") ?? "",
      trades: b.trades.map((t) => t.id).filter((t) => (p.get("trade") ?? "").split(".").includes(t)),
      area: b.areas.some((x) => x.id === p.get("area")) ? p.get("area")! : "",
      from,
      until: until !== null && from !== null && until <= from ? null : until,
      pay: Number.isFinite(pay) && pay > 0 ? pay : 0,
      taught: p.get("taught") === "1",
      view: p.get("view") === "saved" ? "saved" : p.get("view") === "sent" ? "sent" : "open",
      sort: p.get("sort") === "pay" ? "pay" : p.get("sort") === "new" ? "new" : "start",
    },
    job: b.jobs.some((j) => j.id === job) ? job : null,
    gone: !!job && !b.jobs.some((j) => j.id === job),
  };
}

/* Letters that no accent can be taken off. */
const LETTERS: Record<string, string> = { ł: "l", ø: "o", đ: "d", ð: "d", þ: "th", ß: "ss", æ: "ae", œ: "oe", ı: "i" };
/** Accents and punctuation do not count: "O'Neill" is found by "oneill", "Vuković" by "vukovic". */
const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\p{M}'’]/gu, "")
    .replace(/[łøđðþßæœı]/g, (c) => LETTERS[c]!)
    .replace(/[^\p{L}\p{N}]+/gu, " ");
/** Everything but the hours and the pay, which have near misses. */
export function matches(j: Job, s: Search, b: Board): boolean {
  if (s.trades.length && !s.trades.includes(j.trade)) return false;
  if (s.area && j.area !== s.area) return false;
  if (s.taught && !j.taught) return false;
  const words = plain(s.q).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const label = (list: { id: string; label: string }[], id: string) => list.find((x) => x.id === id)?.label ?? "";
  const text = plain([j.title, j.employer, j.where, j.line, j.contract, label(b.trades, j.trade), label(b.areas, j.area)].join(" "));
  return words.every((w) => text.includes(w));
}

export interface Near {
  job: Job;
  /** How it misses, in words. */
  why: string;
  by: number;
}
const NEAR_MINUTES = 90;
const NEAR_PAY = 0.1;
/** Jobs that fit, and those that miss on one thing by a little: up to an hour and a half, or up to a tenth of the pay. */
export function sift(b: Board, s: Search): { fit: Job[]; near: Near[] } {
  const axis = axisOf(b);
  const fit: Job[] = [];
  const near: Near[] = [];
  for (const j of b.jobs) {
    if (!matches(j, s, b)) continue;
    const [start, end] = hoursOf(j, axis);
    const early = s.from === null ? 0 : Math.max(0, s.from - start);
    const late = s.until === null ? 0 : Math.max(0, end - s.until);
    const short = s.pay ? Math.max(0, s.pay - payOf(j, axis).hour) : 0;
    const misses = [early, late, short].filter((x) => x > 0.004).length;
    if (!misses) fit.push(j);
    else if (misses === 1 && !j.closed) {
      if (early && early <= NEAR_MINUTES) near.push({ job: j, by: early, why: `Starts ${lengthLabel(early)} earlier than you want` });
      if (late && late <= NEAR_MINUTES) near.push({ job: j, by: late, why: `Ends ${lengthLabel(late)} later than you want` });
      if (short && short <= s.pay * NEAR_PAY) near.push({ job: j, by: (short / s.pay) * 600, why: `Pays ${money(short, b)} an hour less than you want` });
    }
  }
  const order: Record<Search["sort"], (x: Job, y: Job) => number> = {
    start: (x, y) => hoursOf(x, axis)[0] - hoursOf(y, axis)[0],
    pay: (x, y) => payOf(y, axis).hour - payOf(x, axis).hour,
    new: (x, y) => x.posted - y.posted,
  };
  // Closed jobs keep their place on the board for a week, after everything that is open.
  fit.sort((x, y) => Number(!!x.closed) - Number(!!y.closed) || order[s.sort](x, y));
  near.sort((x, y) => x.by - y.by);
  return { fit, near };
}

/* ── Kept on this device ── */

export interface Application {
  name: string;
  phone: string;
  email: string;
  /** Weekdays the person can work, for a job with fixed days. */
  days: string[];
  start: string;
  text: string;
}
export interface Sent {
  reference: string;
  name: string;
  email: string;
}
export interface Kept {
  saved: string[];
  drafts: Record<string, Application>;
  sent: Record<string, Sent>;
}
export const NOTHING: Kept = { saved: [], drafts: {}, sent: {} };

const listeners = new Set<() => void>();
const memory = new Map<string, string>();
/** Keys the browser refused to write: what it still holds is older than the page. */
const refused = new Set<string>();
export function subscribeKept(cb: () => void) {
  listeners.add(cb);
  addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    removeEventListener("storage", cb);
  };
}
export function readKept(key: string, stored: boolean): string | null {
  try {
    if (stored && !refused.has(key)) return localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    // Storage is blocked: drafts last as long as the page.
  }
  return memory.get(key) ?? null;
}
/** Returns false when the browser would not keep it, so the form can say so. */
export function writeKept(key: string, stored: boolean, value: Kept): boolean {
  const text = JSON.stringify(value);
  memory.set(key, text);
  let kept = true;
  try {
    if (stored) localStorage.setItem(key, text);
    refused.delete(key);
  } catch {
    kept = false;
    refused.add(key);
  }
  listeners.forEach((l) => l());
  return kept;
}
export function parseKept(text: string | null, fallback: Kept, jobs: Job[]): Kept {
  if (!text) return fallback;
  try {
    const v = JSON.parse(text) as Partial<Kept>;
    const known = (id: string) => jobs.some((j) => j.id === id);
    const only = <T>(o: Record<string, T> | undefined) => Object.fromEntries(Object.entries(o ?? {}).filter(([id]) => known(id)));
    return { saved: (Array.isArray(v.saved) ? v.saved : []).filter(known), drafts: only(v.drafts), sent: only(v.sent) };
  } catch {
    return fallback;
  }
}
