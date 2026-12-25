/** @registry part-of="template-wedding" */
/* The rules of the page, without React: who is still unanswered, whether answers are still taken, which boat arrives in time. */
import { wallTime, zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { dateText } from "@/lib/some-uiux/utils";
import type { Dish, Found, Guest, Household, Reply, Stay, Wedding, WeddingEvent } from "./wedding-data";

/* ── Days and clocks at the venue ── */

export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const clock = (m: number) => {
  const t = ((m % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};
const parts = (iso: string) => iso.split("-").map(Number) as [number, number, number];
const utc = (iso: string) => {
  const [y, m, d] = parts(iso);
  return Date.UTC(y, m - 1, d);
};
export const addDays = (iso: string, n: number) => new Date(utc(iso) + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((utc(to) - utc(from)) / 86400000);
export const dayLabel = (iso: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) => dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), new Date(utc(iso)));

export function todayAt(timeZone: string, now: Date): string {
  const w = wallTime(now, timeZone);
  return `${w.year}-${String(w.month).padStart(2, "0")}-${String(w.day).padStart(2, "0")}`;
}

/** An event time as an instant; minutes past 1440 are the next day. */
export function instantOf(day: string, minute: number, timeZone: string): Date {
  const [y, m, d] = parts(addDays(day, Math.floor(minute / 1440)));
  const t = minute % 1440;
  return zonedInstant(timeZone, y, m, d, Math.floor(t / 60), t % 60);
}

export interface Window {
  open: boolean;
  /** Whole days left on the venue's calendar; 0 on the last day. Negative once it has passed. */
  daysLeft: number;
}

/** Answers are taken until midnight at the venue at the end of the deadline day. */
export function answerWindow(w: Pick<Wedding, "deadline" | "timeZone">, now: Date): Window {
  return { open: now.getTime() < instantOf(w.deadline, 1440, w.timeZone).getTime(), daysLeft: daysBetween(todayAt(w.timeZone, now), w.deadline) };
}

/* ── Finding an invitation ── */

/** Case, accents, punctuation and double spaces do not matter in a name. */
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/ø/g, "o")
    .replace(/æ/g, "ae")
    .replace(/ß/g, "ss")
    .replace(/đ/g, "d")
    .replace(/ł/g, "l")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const tight = (s: string) => fold(s).replace(/ /g, "");

/** Whether the text can be looked up at all: a code has a digit, a name has two words. */
export const canLookUp = (query: string) => /\d/.test(query) || fold(query).split(" ").filter(Boolean).length > 1;

/**
 * Exact full names or the code only. A near miss must not list who else is invited, and one name on two invitations
 * must not say where either of them lives, so both cases ask for the code instead.
 */
export function lookUp(households: readonly Household[], query: string): Found {
  const name = fold(query);
  if (!name) return { status: "none" };
  const byCode = households.find((h) => tight(h.code) === tight(query));
  if (byCode) return { status: "found", household: byCode };
  const hits = households.filter((h) => h.guests.some((g) => !g.open && fold(g.name) === name));
  if (hits.length > 1) return { status: "several" };
  return hits[0] ? { status: "found", household: hits[0] } : { status: "none" };
}

/* ── The reply ── */

export const emptyReply = (): Reply => ({ answers: {}, dishes: {}, needs: {}, names: {}, email: "", note: "" });

export const eventsOf = (w: Wedding, h: Household) => w.events.filter((e) => h.events.includes(e.id));
export const answerOf = (r: Reply, guest: string, event: string) => r.answers[guest]?.[event];
export const comesTo = (r: Reply, h: Household, event: string) => h.guests.filter((g) => answerOf(r, g.id, event) === "yes");
export const comes = (r: Reply, h: Household, guest: string) => h.events.some((e) => answerOf(r, guest, e) === "yes");
export const nameOf = (r: Reply, g: Guest) => (g.open && r.names[g.id]?.trim()) || g.short;
/** The event at which somebody chooses a plate, if they come to it. */
export const platedFor = (w: Wedding, h: Household, r: Reply, g: Guest) => eventsOf(w, h).find((e) => e.dishes && answerOf(r, g.id, e.id) === "yes");
export const dishesFor = (e: WeddingEvent, g: Guest) => (e.dishes ?? []).filter((d) => !d.child || g.child);

/** The needs somebody ticked that their plate does not suit. */
export const clashes = (w: Wedding, dish: Dish | undefined, tags: readonly string[]) => w.needs.filter((n) => tags.includes(n.id) && dish?.notFor?.includes(n.id)).map((n) => n.label);

export function setAnswer(r: Reply, guest: string, event: string, answer: "yes" | "no"): Reply {
  return { ...r, answers: { ...r.answers, [guest]: { ...r.answers[guest], [event]: answer } } };
}
export function setAll(r: Reply, h: Household, answer: "yes" | "no"): Reply {
  return { ...r, answers: Object.fromEntries(h.guests.map((g) => [g.id, Object.fromEntries(h.events.map((e) => [e, answer]))])) };
}

export type Gap =
  | { kind: "answer"; guest: string; event: string }
  /** A child on their own. */
  | { kind: "alone"; guest: string; event: string }
  | { kind: "name"; guest: string }
  | { kind: "dish"; guest: string }
  | { kind: "email" };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Everything that stops a reply from being sent, in the order it stands on the page. */
export function gaps(w: Wedding, h: Household, r: Reply): Gap[] {
  const out: Gap[] = [];
  for (const e of eventsOf(w, h)) {
    const grownUp = h.guests.some((g) => !g.child && answerOf(r, g.id, e.id) === "yes");
    const waiting = h.guests.some((g) => !g.child && !answerOf(r, g.id, e.id));
    for (const g of h.guests) {
      const a = answerOf(r, g.id, e.id);
      if (!a) out.push({ kind: "answer", guest: g.id, event: e.id });
      else if (a === "yes" && g.child && !grownUp && !waiting) out.push({ kind: "alone", guest: g.id, event: e.id });
    }
  }
  for (const g of h.guests) {
    if (g.open && comes(r, h, g.id) && !r.names[g.id]?.trim()) out.push({ kind: "name", guest: g.id });
    const plated = platedFor(w, h, r, g);
    if (plated && !dishesFor(plated, g).some((d) => d.id === r.dishes[g.id])) out.push({ kind: "dish", guest: g.id });
  }
  if (!EMAIL.test(r.email.trim())) out.push({ kind: "email" });
  return out;
}

/** What is sent: a plate only for those who sit down, needs only for those who come, no name for a plus-one who stays home. */
export function settle(w: Wedding, h: Household, r: Reply): Reply {
  const coming = h.guests.filter((g) => comes(r, h, g.id));
  const clean = <T,>(list: Guest[], of: (g: Guest) => T | undefined) => Object.fromEntries(list.flatMap((g) => (of(g) === undefined ? [] : [[g.id, of(g) as T]])));
  return {
    answers: Object.fromEntries(h.guests.map((g) => [g.id, Object.fromEntries(h.events.map((e) => [e, answerOf(r, g.id, e)]))])),
    dishes: clean(
      coming.filter((g) => platedFor(w, h, r, g)),
      (g) => r.dishes[g.id],
    ),
    needs: clean(coming, (g) => {
      const n = r.needs[g.id];
      return n && (n.tags.length || n.other.trim()) ? { tags: n.tags, other: n.other.trim() } : undefined;
    }),
    names: clean(
      coming.filter((g) => g.open),
      (g) => r.names[g.id]?.trim(),
    ),
    email: r.email.trim(),
    note: r.note.trim(),
  };
}

/* ── Getting there ── */

export interface Sailing {
  time: string;
  /** When it lands. */
  lands: string;
  /** Minutes between walking in and the start; negative is late. For a boat home, minutes between the end and leaving the party. */
  spare: number;
  /** The last one that still works, out; or the last of the night, home. */
  last: boolean;
  works: boolean;
}

/** Fewer minutes than this to spare is too close to count on. */
export const MARGIN = 10;

const after = (time: string, day0: number) => {
  const m = minutes(time);
  return m < 300 && day0 > 300 ? m + 1440 : m;
};

export function outbound(w: Wedding, e: WeddingEvent): Sailing[] {
  const list = w.travel.days.find((d) => d.event === e.id)?.out ?? [];
  const all = list.map((time) => {
    const lands = minutes(time) + w.travel.minutes;
    const spare = minutes(e.start) - lands - e.walk;
    return { time, lands: clock(lands), spare, works: spare >= MARGIN, last: false };
  });
  const last = all.filter((s) => s.works).at(-1);
  return all.map((s) => ({ ...s, last: s === last }));
}

/** Boats home from an hour after the start. `spare` counts from the end of the event: negative leaves early. */
export function homeward(w: Wedding, e: WeddingEvent): Sailing[] {
  const list = w.travel.days.find((d) => d.event === e.id)?.back ?? [];
  const start = minutes(e.start);
  const end = minutes(e.end) + (minutes(e.end) < start ? 1440 : 0);
  return list.map((time, i) => {
    const leaves = after(time, start);
    return { time, lands: clock(leaves + w.travel.minutes), spare: leaves - e.walk - end, works: true, last: i === list.length - 1 };
  });
}

/** What a house can say about its rooms today. */
export function stayState(s: Stay, today: string | null): { is: "full" } | { is: "held"; until: string; days: number } | { is: "lapsed"; until: string } | { is: "open" } {
  if (s.full) return { is: "full" };
  if (!s.held) return { is: "open" };
  const days = today ? daysBetween(today, s.held.until) : 1;
  return days < 0 ? { is: "lapsed", until: s.held.until } : { is: "held", until: s.held.until, days };
}

/** An .ics file with every event somebody of the household comes to. The same code replaces entries a calendar already has. */
export function calendarFile(w: Wedding, h: Household, r: Reply, made: Date): string {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d+/g, "");
  const text = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
  const events = eventsOf(w, h).filter((e) => comesTo(r, h, e.id).length);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${text(w.names.join(" and "))}//Wedding//EN`,
    ...events.flatMap((e) => {
      const from = minutes(e.start);
      const to = minutes(e.end) + (minutes(e.end) < from ? 1440 : 0);
      return ["BEGIN:VEVENT", `UID:${e.id}-${tight(h.code)}@${w.contact.email.split("@")[1] ?? "wedding"}`, `DTSTAMP:${stamp(made)}`, `DTSTART:${stamp(instantOf(e.day, from, w.timeZone))}`, `DTEND:${stamp(instantOf(e.day, to, w.timeZone))}`, `SUMMARY:${text(`${w.names.join(" and ")}: ${e.name}`)}`, `LOCATION:${text(e.place)}`, `DESCRIPTION:${text(`${comesTo(r, h, e.id).map((g) => nameOf(r, g)).join(", ")}. ${e.wear}`)}`, "END:VEVENT"];
    }),
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
