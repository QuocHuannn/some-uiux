/** @registry part-of="template-band" */
/* The rules of the tour, without React: how far, what is left, what a basket costs, and what the band sounds like from a spot on the floor. */
import { wallTime, zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import { dateText } from "@/lib/some-uiux/utils";
import type { CalendarEvent } from "@/components/ui/some-uiux/add-to-calendar/calendar-file";
import type { Band, Item, Line, Room, Show, Town } from "./band-data";
import type { Mix, Part } from "./music";

/* ── Days ── */

const utc = (day: string) => {
  const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
export const addDays = (day: string, n: number) => new Date(utc(day) + n * 86400000).toISOString().slice(0, 10);
export const weekdayOf = (day: string) => new Date(utc(day)).getUTCDay();
export const dayText = (day: string, locale: string, opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) => dateText(new Intl.DateTimeFormat(locale, { ...opts, timeZone: "UTC" }), new Date(utc(day)));
export function dayIn(timeZone: string, at: Date): string {
  const w = wallTime(at, timeZone);
  return `${w.year}-${String(w.month).padStart(2, "0")}-${String(w.day).padStart(2, "0")}`;
}
export function instantOf(show: Pick<Show, "day" | "timeZone">, time: string): Date {
  const [y = 0, m = 1, d = 1] = show.day.split("-").map(Number);
  const [h = 0, min = 0] = time.split(":").map(Number);
  return zonedInstant(show.timeZone, y, m, d, h, min);
}

/* ── Where ── */

/** Kilometres as the crow flies. */
export function kilometres(a: Pick<Town, "lat" | "lon">, b: Pick<Town, "lat" | "lon">): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** By date, or by distance when somebody said where they are. Shows that are over are left out, and equal distances go by date. */
export function arrange(shows: readonly Show[], from: Pick<Town, "lat" | "lon"> | null, now: Date): { show: Show; km: number | null }[] {
  return shows
    .filter((s) => ticketState(s, now).is !== "over")
    .map((show) => ({ show, km: from ? Math.round(kilometres(from, show.town)) : null }))
    .sort((a, b) => (a.km ?? 0) - (b.km ?? 0) || a.show.day.localeCompare(b.show.day) || a.show.on.localeCompare(b.show.on));
}

/* ── Tickets ── */

export type TicketState = { is: "sale" | "low"; left: number } | { is: "full" | "cancelled" | "over"; left: 0 } | { is: "soon"; left: number; from: Date };
/** Few enough to say so: a tenth of the room, but never more than twenty. */
export const lowAt = (capacity: number) => Math.min(20, Math.ceil(capacity / 10));
export function ticketState(s: Show, now: Date): TicketState {
  // Tickets are sold until an hour after the band starts: people do come late.
  if (now.getTime() > instantOf(s, s.on).getTime() + 3600000) return { is: "over", left: 0 };
  if (s.cancelled) return { is: "cancelled", left: 0 };
  const left = Math.max(0, s.capacity - s.sold);
  if (s.saleFrom && now < new Date(s.saleFrom)) return { is: "soon", left, from: new Date(s.saleFrom) };
  if (!left) return { is: "full", left: 0 };
  return { is: left <= lowAt(s.capacity) ? "low" : "sale", left };
}

/** The show the page opens on: the one asked for, else the nearest that goes ahead, else the first with tickets. */
export function openShow(list: readonly { show: Show }[], picked: string | null, near: boolean, now: Date): Show | null {
  const by = (test: (s: Show) => boolean) => list.find((x) => test(x.show))?.show;
  const is = (s: Show) => ticketState(s, now).is;
  return by((s) => s.id === picked) ?? (near ? by((s) => is(s) !== "cancelled") : undefined) ?? by((s) => is(s) === "sale" || is(s) === "low") ?? list[0]?.show ?? null;
}

/* ── The basket ── */

export const isTicket = (line: Pick<Line, "id">) => line.id.startsWith("show:");
export interface Priced extends Line {
  name: string;
  detail: string;
  each: number;
  sum: number;
  /** The most of it that can be had now; 0 when it is gone. */
  most: number;
  show?: Show;
  item?: Item;
}
/** Lines with names and prices. What no longer exists is dropped; what ran out stays, with `most` 0, so it can be said. */
export function priced(band: Pick<Band, "items" | "tickets" | "locale">, shows: readonly Show[], lines: readonly Line[], now: Date): Priced[] {
  return lines.flatMap((l): Priced[] => {
    if (isTicket(l)) {
      const show = shows.find((s) => `show:${s.id}` === l.id);
      if (!show) return [];
      const state = ticketState(show, now);
      const most = state.is === "sale" || state.is === "low" ? Math.min(band.tickets.perOrder, state.left) : 0;
      return [{ ...l, name: `${show.town.name}, ${show.venue}`, detail: dayText(show.day, band.locale, { weekday: "short", day: "numeric", month: "short" }), each: show.price, sum: show.price * l.count, most, show }];
    }
    const [itemId, variantId] = l.id.split(":");
    const item = band.items.find((i) => i.id === itemId);
    const variant = item?.variants.find((v) => v.id === variantId);
    if (!item || !variant) return [];
    return [{ ...l, name: item.name, detail: item.variants.length > 1 ? variant.name : "", each: item.price, sum: item.price * l.count, most: Math.min(item.most, variant.stock), item }];
  });
}
/** One line more, or a line made bigger, never past `most`. A count of zero takes it out. */
export function setLine(lines: readonly Line[], id: string, count: number, most = Infinity): Line[] {
  const n = Math.max(0, Math.min(count, most));
  if (!n) return lines.filter((l) => l.id !== id);
  return lines.some((l) => l.id === id) ? lines.map((l) => (l.id === id ? { ...l, count: n } : l)) : [...lines, { id, count: n }];
}
export interface Sums {
  goods: number;
  /** null while nobody has said where to. */
  post: number | null;
  total: number;
  /** Something has to travel. */
  parcel: boolean;
  /** Shows in the basket where it could be picked up instead. */
  collect: Show[];
}
export function sums(band: Pick<Band, "post">, lines: readonly Priced[], delivery: string | null): Sums {
  const goods = lines.reduce((a, l) => a + l.sum, 0);
  const parcel = lines.some((l) => l.item);
  const collect = lines.flatMap((l) => (l.show && l.most ? [l.show] : []));
  const post = !parcel ? 0 : delivery === "collect" && collect.length ? 0 : (band.post.find((p) => p.id === delivery)?.price ?? null);
  return { goods, post, total: goods + (post ?? 0), parcel, collect };
}

export function showEvent(band: Pick<Band, "name">, s: Show): CalendarEvent {
  const [h = 0, m = 0] = s.on.split(":").map(Number);
  const end = h * 60 + m + 90;
  return {
    id: s.id,
    title: `${band.name}, ${s.town.name}`,
    start: `${s.day}T${s.doors}`,
    end: `${end >= 1440 ? addDays(s.day, 1) : s.day}T${String(Math.floor(end / 60) % 24).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`,
    timeZone: s.timeZone,
    location: `${s.venue}, ${s.address}, ${s.town.name}`,
    description: `Doors ${s.doors}${s.support ? `, first ${s.support}` : ""}, ${band.name} at ${s.on}.`,
    remind: 180,
  };
}

/* ── The floor ── */

export interface Spot {
  x: number;
  y: number;
}
export const stageBox = (r: Room) => ({ x: (r.width - r.stage[0]) / 2, y: 0, w: r.stage[0], h: r.stage[1] });
/** Where a player stands, in metres from the left wall and the stage wall. */
export function standsAt(r: Room, at: readonly [number, number]): Spot {
  const s = stageBox(r);
  return { x: s.x + at[0] * s.w, y: at[1] * s.h };
}
const inBox = (p: Spot, [x, y, w, h]: readonly number[], pad = 0) => p.x > x! - pad && p.x < x! + w! + pad && p.y > y! - pad && p.y < y! + h! + pad;
export const onFloor = (r: Room, p: Spot, pad = 0.3) => {
  const s = stageBox(r);
  return p.x >= pad && p.x <= r.width - pad && p.y >= pad && p.y <= r.depth - pad && !inBox(p, [s.x, s.y, s.w, s.h], pad) && !(r.bar && inBox(p, r.bar, pad)) && !(r.pillars ?? []).some(([x, y, q]) => Math.hypot(p.x - x, p.y - y) < q + pad);
};
/** The nearest place a person can stand: walls, stage, bar and pillars push you off. */
export function settle(r: Room, p: Spot): Spot {
  const near = { x: Math.min(r.width - 0.35, Math.max(0.35, p.x)), y: Math.min(r.depth - 0.35, Math.max(0.35, p.y)) };
  if (onFloor(r, near)) return near;
  for (let q = 0.1; q < Math.max(r.width, r.depth); q += 0.1) {
    for (let a = 0; a < 24; a++) {
      const t = { x: near.x + q * Math.sin((a * Math.PI) / 12), y: near.y + q * Math.cos((a * Math.PI) / 12) };
      if (onFloor(r, t)) return t;
    }
  }
  return near;
}
/** A good first place: a third of the way back, a little off the middle. */
export const firstSpot = (r: Room): Spot => settle(r, { x: r.width * 0.46, y: r.stage[1] + (r.depth - r.stage[1]) * 0.36 });
/** Outside, along the wall from the door, behind `ahead` people. */
export const queueSpot = (r: Room, ahead: number): Spot => ({ x: r.width * r.door + 0.75 + (ahead % 12) * 0.52, y: r.depth + 0.62 + Math.floor(ahead / 12) * 0.62 });

const jitter = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
/** Everybody who bought a ticket, standing: thick at the front, thinner towards the door. */
export function crowdIn(r: Room, count: number): Spot[] {
  const step = 0.6;
  const all: (Spot & { rank: number })[] = [];
  let n = 0;
  for (let row = 0; row * step * 0.87 < r.depth; row++) {
    for (let col = 0; col * step < r.width; col++) {
      n++;
      const p = { x: col * step + (row % 2) * step * 0.5 + 0.3 + (jitter(n) - 0.5) * 0.2, y: row * step * 0.87 + 0.3 + (jitter(n + 999) - 0.5) * 0.2 };
      if (!onFloor(r, p, 0.24)) continue;
      const off = Math.hypot((p.x - r.width / 2) * 0.7, p.y - r.stage[1]);
      all.push({ ...p, rank: off + jitter(n + 5000) * 5 });
    }
  }
  return all.sort((a, b) => a.rank - b.rank).slice(0, count);
}

/** The band from one spot: whoever is near is loud, whoever is on the left is on the left, and the back wall answers. */
export function mixAt(r: Room, members: Band["members"], spot: Spot | null, outside = false): Mix {
  const parts: Mix["parts"] = {};
  const at = spot ?? { x: r.width / 2, y: r.depth };
  const back = Math.min(1, Math.max(0, (at.y - r.stage[1]) / 16));
  for (const m of members) {
    const p = standsAt(r, m.at);
    const far = Math.hypot(p.x - at.x, p.y - at.y);
    // The amplifier on stage falls off with distance; the loudspeakers carry everybody evenly to the back.
    const near = 1.15 / (1 + (far / 2.3) ** 1.9);
    const pa = 0.34 / (1 + Math.max(0, at.y - r.stage[1]) / 26);
    const gain = Math.min(1.1, near + pa);
    parts[m.part] = outside ? { gain: 0.34, pan: 0, cut: 18000 } : { gain, pan: Math.max(-0.85, Math.min(0.85, (p.x - at.x) / Math.max(2.4, far))), cut: 17000 - 11500 * back };
  }
  return { parts, wet: outside ? 0.5 : Math.min(0.6, 0.12 + back * 0.36 + Math.max(0, r.tail - 0.6) * 0.14), tail: r.tail, wall: outside };
}

/** What that is like, in a sentence. */
export function hearing(r: Room, members: Band["members"], spot: Spot): string {
  const mix = mixAt(r, members, spot);
  const by = members.map((m) => ({ m, gain: mix.parts[m.part as Part]?.gain ?? 0 })).sort((a, b) => b.gain - a.gain);
  const first = by[0];
  const second = by[1];
  if (!first) return "";
  const what = first.m.plays.toLowerCase();
  const metres = Math.max(1, Math.round(spot.y - r.stage[1]));
  if (spot.y < r.stage[1]) return `Beside the stage: ${what} in one ear, wall in the other.`;
  if (first.gain > 0.7) return `Right in front of ${first.m.name}. Mostly ${what}.`;
  if (metres > (r.depth - r.stage[1]) * 0.72) return `${metres} m back, by the door: more room than band.`;
  if (metres <= 4 || (second && first.gain - second.gain > 0.07)) return `${metres} m from the stage, ${what} on top.`;
  return `${metres} m from the stage. Everybody about even, which is where the sound desk would be.`;
}
