/** @registry part-of="template-property-listings" */
/* Matching, running costs, viewing times and the kept list of PropertyListingsTemplate. No React. */
import { buildSlots, type TimeSlot } from "@/components/ui/some-uiux/time-slots/slots";
import { dateText } from "@/lib/some-uiux/utils";
import type { Agency, Home } from "./property-listings-data";

/* ── What someone is looking for ── */

export interface Wish {
  deal: Home["deal"];
  /** Lowest and highest monthly cost (rent) or price (buy). Null: any. */
  range: [number, number] | null;
  /** At least this many bedrooms. 0 lets studios in. */
  beds: number;
  places: string[];
  needs: string[];
}
export const ANY: Wish = { deal: "rent", range: null, beds: 0, places: [], needs: [] };

export const bedrooms = (h: Home) => h.plan.flatMap((f) => f.rooms).filter((r) => r.kind === "bedroom").length;
export const area = (h: Home) => Math.round(h.plan.flatMap((f) => f.rooms).reduce((sum, r) => sum + (r.kind === "outside" ? 0 : r.at[2] * r.at[3]), 0));
export const bedsLabel = (n: number) => (n === 0 ? "Studio" : `${n} ${n === 1 ? "bedroom" : "bedrooms"}`);
export function floorLabel(h: Home): string {
  const { own, storeys, roof } = h.building;
  if (own[0] === 0 && own[1] >= storeys - 1) return "Whole house";
  if (own[0] === 0) return "Ground floor";
  if (own[0] >= storeys && roof === "mansard") return "Under the roof";
  if (own[0] === 1 && storeys === 2 && roof !== "mansard") return "Upstairs";
  const nth = ["Ground", "First", "Second", "Third", "Fourth", "Fifth", "Sixth"][own[0]] ?? `${own[0]}th`;
  return `${nth} floor of ${storeys - 1 + (roof === "mansard" ? 1 : 0)}`;
}

/* ── Money ── */

export interface Living {
  people: number;
  /** Degrees Celsius indoors. */
  warmth: number;
  /** Share of the price paid in cash, for a home that is for sale. */
  down: number;
}
export const ORDINARY: Living = { people: 2, warmth: 20, down: 0.3 };

export function monthly(h: Home, living: Living, loan: Agency["loan"]): { id: string; label: string; value: number }[] {
  // One degree is worth about six percent of a heating bill.
  const heating = h.costs.heating * (1 + (living.warmth - 20) * 0.06);
  const r = loan.rate / 100 / 12;
  const n = loan.years * 12;
  const borrowed = h.price * (1 - living.down);
  const parts = [
    h.deal === "rent" ? { id: "rent", label: "Rent", value: h.price } : { id: "loan", label: "Loan", value: r ? (borrowed * r) / (1 - (1 + r) ** -n) : borrowed / n },
    { id: "charges", label: "Building charges", value: h.costs.charges },
    { id: "heating", label: "Heating", value: heating },
    { id: "water", label: "Water and waste", value: h.costs.water * living.people },
    { id: "tax", label: "Property tax", value: h.costs.tax ?? 0 },
  ];
  return parts.filter((p) => p.value > 0).map((p) => ({ ...p, value: Math.round(p.value) }));
}
export const total = (parts: { value: number }[]) => parts.reduce((s, p) => s + p.value, 0);
/** The number the filter, the list and the map use: everything in an ordinary month, or the asking price. */
export const headline = (h: Home, loan: Agency["loan"]) => (h.deal === "rent" ? total(monthly(h, ORDINARY, loan)) : h.price);

export const money = (n: number, a: Pick<Agency, "locale" | "currency">) => new Intl.NumberFormat(a.locale, { style: "currency", currency: a.currency, maximumFractionDigits: 0 }).format(n);
/** Short enough for a map: €1,262 or €412k. */
export const shortMoney = (n: number, a: Pick<Agency, "locale" | "currency">) => (n >= 100000 ? `${money(Math.round(n / 1000), a)}k` : money(n, a));

/* ── Matching ── */

export function fits(h: Home, w: Wish, loan: Agency["loan"]): boolean {
  if (h.deal !== w.deal) return false;
  const v = headline(h, loan);
  if (w.range && (v < w.range[0] || v > w.range[1])) return false;
  if (bedrooms(h) < w.beds) return false;
  if (w.places.length && !w.places.includes(h.place)) return false;
  return w.needs.every((n) => h.needs.includes(n));
}

export interface WayOut {
  id: string;
  /** What to change, as an instruction. */
  label: string;
  wish: Wish;
  count: number;
}
/** For a wish nothing answers: every single change that brings at least one home back, the smallest change first. */
export function waysOut(w: Wish, a: Agency): WayOut[] {
  const count = (next: Wish) => a.homes.filter((h) => fits(h, next, a.loan)).length;
  const out: WayOut[] = [];
  const add = (id: string, label: string, wish: Wish) => {
    const n = count(wish);
    if (n) out.push({ id, label, wish, count: n });
  };
  if (w.range) {
    const values = a.homes.filter((h) => fits(h, { ...w, range: null }, a.loan)).map((h) => headline(h, a.loan));
    const [lo, hi] = w.range;
    const above = Math.min(...values.filter((v) => v > hi));
    const below = Math.max(...values.filter((v) => v < lo));
    if (Number.isFinite(above)) add("range-up", `Go up to ${money(above, a)}${w.deal === "rent" ? " a month" : ""}`, { ...w, range: [lo, above] });
    if (Number.isFinite(below)) add("range-down", `Start from ${money(below, a)}`, { ...w, range: [below, hi] });
  }
  for (let b = w.beds - 1; b >= 0; b--) {
    if (!count({ ...w, beds: b })) continue;
    add("beds", b === 0 ? "Look at studios too" : `Make do with ${bedsLabel(b)}`, { ...w, beds: b });
    break;
  }
  if (w.places.length) add("places", w.places.length === 1 ? `Look beyond ${a.places.find((p) => p.id === w.places[0])?.name}` : "Look in every village", { ...w, places: [] });
  for (const n of w.needs) add(`need-${n}`, `Do without: ${a.needs.find((x) => x.id === n)?.label.toLowerCase()}`, { ...w, needs: w.needs.filter((x) => x !== n) });
  return out;
}

/** The wish in words, for the line over the list. */
export function wishWords(w: Wish, a: Agency): string {
  const bits: string[] = [];
  if (w.beds) bits.push(`${w.beds} or more bedrooms`);
  if (w.range) bits.push(`${money(w.range[0], a)} to ${money(w.range[1], a)}${w.deal === "rent" ? " all in" : ""}`);
  if (w.places.length) bits.push(w.places.map((p) => a.places.find((x) => x.id === p)?.name).join(", "));
  bits.push(...w.needs.map((n) => a.needs.find((x) => x.id === n)?.label.toLowerCase() ?? n));
  return bits.join("; ");
}
export const sameWish = (a: Wish, b: Wish) => JSON.stringify(a) === JSON.stringify(b);

/* ── Viewing times ── */

export interface ViewingDay {
  /** ISO day on the agency's calendar. */
  day: string;
  slots: TimeSlot[];
}
export interface ViewingRequest {
  homeId: string;
  start: Date;
  how: "there" | "video";
  name: string;
  email: string;
  note: string;
}
export interface Viewing {
  /** ISO instant. */
  start: string;
  how: "there" | "video";
  name: string;
  email: string;
  reference: string;
}

export const isoDay = (at: Date, timeZone: string) => dateText(new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }), at);
export const localDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};
export const dayText = (iso: string, locale: string, o: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) => dateText(new Intl.DateTimeFormat(locale, o), localDay(iso));
export const timeText = (at: Date, a: Pick<Agency, "locale" | "timeZone">) => dateText(new Intl.DateTimeFormat(a.locale, { timeZone: a.timeZone, hour: "2-digit", minute: "2-digit", hour12: false }), at);

const seed = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/** A made-up diary: six working days, half-hour viewings on the hour, some already given away. The same home always has the same gaps. */
export async function demoViewings(homeId: string, now: Date, timeZone: string, wait = 700): Promise<ViewingDay[]> {
  await new Promise((done) => setTimeout(done, wait));
  const out: ViewingDay[] = [];
  const today = localDay(isoDay(now, timeZone));
  for (let i = 1; out.length < 6 && i < 14; i++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    if (day.getDay() === 0) continue;
    const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    const s = seed(`${homeId}${iso}`);
    const slots = buildSlots({ day, timeZone, from: "09:30", to: day.getDay() === 6 ? "13:00" : "17:00", step: 60, duration: 30 }).map((slot, n) => ((s >> n) & 3) === 1 ? { ...slot, disabled: true, note: "Taken" } : slot);
    out.push({ day: iso, slots });
  }
  return out;
}

/** Over, once its last minute has gone. `now` in milliseconds. */
export const isOver = (v: Viewing, a: Agency, now: number) => new Date(v.start).getTime() + a.visit.minutes * 60000 <= now;

/** An .ics file for the calendar app, times in UTC. */
export function calendarFile(home: Home, v: Viewing, a: Agency): string {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const start = new Date(v.start);
  const place = a.places.find((p) => p.id === home.place)?.name ?? "";
  const text = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
  // One event per home, so a viewing that was moved replaces the old one in the calendar.
  return ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${text(a.name)}//Viewings//EN`, "BEGIN:VEVENT", `UID:${home.id}@viewings`, `DTSTAMP:${stamp(new Date())}`, `SEQUENCE:${Math.floor(Date.now() / 60000) % 1e8}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(start.getTime() + a.visit.minutes * 60000))}`, `SUMMARY:${text(`Viewing: ${home.title}`)}`, `LOCATION:${text(v.how === "video" ? "Video call" : `${home.title}, ${place}`)}`, `DESCRIPTION:${text(`${a.agent.name}, ${a.phone}. Reference ${v.reference}`)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}

/* ── Kept on this device ── */

export interface Kept {
  saved: string[];
  /** Saved homes put side by side, at most three. */
  side: string[];
  viewings: Record<string, Viewing>;
  /** Homes under offer that someone waits for, with the address to write to. */
  waiting: Record<string, string>;
}
export const NOTHING: Kept = { saved: [], side: [], viewings: {}, waiting: {} };
export const MOST_SIDE = 3;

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
    // Storage is blocked: the list lasts as long as the page.
  }
  return memory.get(key) ?? null;
}
export function writeKept(key: string, stored: boolean, value: Kept) {
  const text = JSON.stringify(value);
  memory.set(key, text);
  try {
    if (stored) localStorage.setItem(key, text);
    refused.delete(key);
  } catch {
    // As above, and a full storage must not bring the old list back.
    refused.add(key);
  }
  listeners.forEach((l) => l());
}
export function parseKept(text: string | null, fallback: Kept, homes: Home[]): Kept {
  if (!text) return fallback;
  try {
    const v = JSON.parse(text) as Partial<Kept>;
    const known = (x: unknown) => (Array.isArray(x) ? x.filter((i): i is string => homes.some((h) => h.id === i)) : []);
    const saved = known(v.saved);
    return { saved, side: known(v.side).filter((i) => saved.includes(i)).slice(0, MOST_SIDE), viewings: v.viewings && typeof v.viewings === "object" ? v.viewings : {}, waiting: v.waiting && typeof v.waiting === "object" ? v.waiting : {} };
  } catch {
    return fallback;
  }
}
