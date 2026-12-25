/** @registry part-of="event-schedule" */
/* The programme without React: days, the grid of rooms and times, clashes, filters and times in two zones. */

import { wallTime, zonedInstant } from "../calendar/calendar-zone";

export interface ScheduleRoom {
  id: string;
  name: string;
  /** Under the name: a floor, a number of seats. */
  note?: string;
}

export interface ScheduleTrack {
  id: string;
  name: string;
  /** Any CSS colour. Default the theme's chart colours in turn. */
  color?: string;
}

export interface ScheduleSpeaker {
  id: string;
  name: string;
  /** A role, a town, a company. */
  detail?: string;
  avatar?: string;
}

export interface ScheduleSession {
  id: string;
  title: string;
  /** "2026-06-04T09:30": the clock on the wall at the venue. */
  start: string;
  end: string;
  /** Id of the room. Left out: it is for everybody and runs across all rooms. */
  room?: string;
  track?: string;
  /** Ids of speakers. */
  speakers?: readonly string[];
  description?: string;
  /** "break": lunch, coffee, doors. It cannot be starred. */
  kind?: "session" | "break";
  /** What changed or what to know, said on the session: "Moved from the Loft", "Bring a laptop". */
  notice?: string;
  cancelled?: boolean;
}

export interface Span {
  from: number;
  to: number;
}

const MIN = 60000;
const WALL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

/** The instant a wall clock time at the venue is. */
export function venueInstant(wall: string, timeZone: string): number {
  const m = WALL.exec(wall);
  if (!m) throw new RangeError(`"${wall}" is not a time like 2026-06-04T09:30`);
  return zonedInstant(timeZone, Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])).getTime();
}

/** Whether a time can be read: written as above, and a day that exists. */
function canRead(wall: string): boolean {
  const m = WALL.exec(wall ?? "");
  const t = m ? Date.parse(`${m[0]}:00Z`) : NaN;
  return !!m && !Number.isNaN(t) && new Date(t).toISOString().startsWith(m[0]);
}

/** Whether a session has a time yet. */
export const hasTime = (s: Pick<ScheduleSession, "start">) => canRead(s.start);

/** The sessions that have a time, with an id of their own each: a second "a" becomes "a-2". An end nobody can read is left to the start. */
export function timedSessions(sessions: readonly ScheduleSession[]): readonly ScheduleSession[] {
  const list = sessions.filter(hasTime).map((s) => (canRead(s.end) ? s : { ...s, end: s.start }));
  const taken = new Set(list.map((s) => s.id));
  if (taken.size === list.length) return list;
  const used = new Set<string>();
  return list.map((s) => {
    let id = s.id;
    for (let n = 2; used.has(id) || (id !== s.id && taken.has(id)); n++) id = `${s.id}-${n}`;
    used.add(id);
    return id === s.id ? s : { ...s, id };
  });
}

/** From when to when a session runs. An end that is not after the start counts as five minutes. */
export function sessionSpan(s: Pick<ScheduleSession, "start" | "end">, timeZone: string): Span {
  const from = venueInstant(s.start, timeZone);
  return { from, to: Math.max(from + 5 * MIN, venueInstant(s.end, timeZone)) };
}

/** The programme day a session belongs to. With `dayStart` 5 a set at 01:30 is still part of the evening before. */
export function programmeDay(start: string, dayStart = 0): string {
  const day = start.slice(0, 10);
  if (Number(start.slice(11, 13)) >= dayStart) return day;
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! - 1)).toISOString().slice(0, 10);
}

export const programmeDays = (sessions: readonly ScheduleSession[], dayStart = 0) => [...new Set(sessions.map((s) => programmeDay(s.start, dayStart)))].sort();

/** The day an instant falls on in a zone, "2026-06-04". */
export function dayIn(t: number, timeZone: string): string {
  const w = wallTime(t, timeZone);
  return `${w.year}-${String(w.month).padStart(2, "0")}-${String(w.day).padStart(2, "0")}`;
}

/** Whole days from ISO day `a` to `b`. */
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/* ── Clashes ── */

export interface ScheduleClash {
  a: string;
  b: string;
  /** When both run. */
  from: number;
  to: number;
  minutes: number;
}

const timed = (sessions: readonly ScheduleSession[], timeZone: string) =>
  sessions
    .filter((s) => !s.cancelled)
    .map((s) => ({ s, ...sessionSpan(s, timeZone) }))
    .sort((a, b) => a.from - b.from || a.to - b.to);

/** Every pair of sessions that run at the same time. One that ends as the next begins does not clash. */
export function findClashes(sessions: readonly ScheduleSession[], timeZone: string): ScheduleClash[] {
  const list = timed(sessions, timeZone);
  const out: ScheduleClash[] = [];
  list.forEach((a, i) => {
    for (const b of list.slice(i + 1)) {
      if (b.from >= a.to) break;
      const to = Math.min(a.to, b.to);
      out.push({ a: a.s.id, b: b.s.id, from: b.from, to, minutes: Math.round((to - b.from) / MIN) });
    }
  });
  return out;
}

export interface ScheduleRush {
  a: string;
  b: string;
  /** Minutes between them, and how many the way takes. */
  gap: number;
  need: number;
}

/** Sessions in different rooms, one after the other, with less time between them than the way takes. */
export function findRushes(sessions: readonly ScheduleSession[], timeZone: string, walkMinutes: number): ScheduleRush[] {
  if (!walkMinutes) return [];
  const list = timed(sessions, timeZone).filter((x) => x.s.room);
  return list.flatMap((b, i) => {
    // The one that ended last before this one starts.
    const a = list
      .slice(0, i)
      .filter((x) => x.to <= b.from)
      .sort((x, y) => y.to - x.to)[0];
    const gap = a ? Math.round((b.from - a.to) / MIN) : Infinity;
    return a && a.s.room !== b.s.room && gap < walkMinutes ? [{ a: a.s.id, b: b.s.id, gap, need: walkMinutes }] : [];
  });
}

/* ── Filter ── */

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Sessions of the picked tracks whose title or speakers hold every word of `text`. Accents do not matter. */
export function filterSessions(sessions: readonly ScheduleSession[], { tracks, text, speakers }: { tracks: readonly string[]; text: string; speakers: ReadonlyMap<string, ScheduleSpeaker> }): ScheduleSession[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (!tracks.length && !words.length) return [...sessions];
  return sessions.filter((s) => {
    if (s.kind === "break" || (tracks.length && !tracks.includes(s.track ?? ""))) return false;
    const hay = plain([s.title, ...(s.speakers ?? []).map((id) => speakers.get(id)?.name ?? "")].join(" "));
    return words.every((w) => hay.includes(w));
  });
}

/* ── The grid of one day ── */

export interface GridColumn {
  /** Id of the room; null for what is for everybody but runs beside the rooms. */
  room: string | null;
  /** Lines of the grid the column spans, first and last. */
  from: number;
  to: number;
}

export interface GridCell {
  /** Grid lines, counted from 1. */
  row: [number, number];
  column: [number, number];
}

export interface DayGrid {
  columns: GridColumn[];
  /** Instants of the row lines, one more than there are rows. */
  times: number[];
  /** Whether anything runs in a row. */
  busy: boolean[];
  cells: Map<string, GridCell>;
}

/** Puts overlapping things in one room side by side: a lane for each, and how many lanes their group needs. */
function lanes(list: { id: string; from: number; to: number }[]) {
  const out = new Map<string, { lane: number; of: number }>();
  let group: { id: string; lane: number }[] = [];
  let ends: number[] = [];
  let until = -Infinity;
  const close = () => {
    for (const g of group) out.set(g.id, { lane: g.lane, of: ends.length });
    group = [];
    ends = [];
  };
  for (const x of [...list].sort((a, b) => a.from - b.from || b.to - a.to)) {
    if (x.from >= until) close();
    let lane = ends.findIndex((e) => e <= x.from);
    if (lane < 0) lane = ends.length;
    ends[lane] = x.to;
    until = Math.max(until, x.to);
    group.push({ id: x.id, lane });
  }
  close();
  return out;
}

/** Rooms across, time down. Rooms without a session that day are left out; a row starts wherever something starts or ends. */
export function layoutDay(sessions: readonly ScheduleSession[], rooms: readonly ScheduleRoom[], timeZone: string): DayGrid {
  const all = sessions.map((s) => ({ id: s.id, room: s.room && rooms.some((r) => r.id === s.room) ? s.room : null, ...sessionSpan(s, timeZone) }));
  const times = [...new Set(all.flatMap((s) => [s.from, s.to]))].sort((a, b) => a - b);
  const line = new Map(times.map((t, i) => [t, i + 1]));
  const cells = new Map<string, GridCell>();
  const columns: GridColumn[] = [];

  const inRooms = all.filter((s) => s.room);
  const open = all.filter((s) => !s.room);
  // What is for everybody runs across all rooms, unless something in a room is on at the same time. Then it gets a column.
  const meets = (a: Span, b: Span) => a.from < b.to && b.from < a.to;
  const beside = open.filter((s) => inRooms.some((o) => meets(s, o)));
  for (let grew = true; grew; ) {
    const more = open.filter((s) => !beside.includes(s) && beside.some((o) => meets(s, o)));
    beside.push(...more);
    grew = more.length > 0;
  }
  let at = 1;
  const add = (room: string | null, list: typeof all) => {
    const l = lanes(list);
    const n = Math.max(1, ...[...l.values()].map((x) => x.of));
    columns.push({ room, from: at, to: at + n });
    for (const s of list) {
      const { lane, of } = l.get(s.id)!;
      // The last lane of a group takes the room that is left.
      cells.set(s.id, { row: [line.get(s.from)!, line.get(s.to)!], column: [at + lane, lane === of - 1 ? at + n : at + lane + 1] });
    }
    at += n;
  };
  for (const r of rooms) {
    const list = inRooms.filter((s) => s.room === r.id);
    if (list.length) add(r.id, list);
  }
  if (beside.length) add(null, beside);
  if (!columns.length && open.length) {
    columns.push({ room: null, from: 1, to: 2 });
    at = 2;
  }
  const across = open.filter((s) => !beside.includes(s));
  const split = lanes(across);
  // Two things for everybody at once share the width. With fewer columns than things, columns are added.
  const most = Math.max(1, ...[...split.values()].map((x) => x.of));
  const last = columns.at(-1)!;
  if (last && at - 1 < most) at = last.to = most + 1;
  for (const s of across) {
    const { lane, of } = split.get(s.id)!;
    cells.set(s.id, { row: [line.get(s.from)!, line.get(s.to)!], column: [1 + Math.floor((lane * (at - 1)) / of), 1 + Math.floor(((lane + 1) * (at - 1)) / of)] });
  }
  const busy = times.slice(1).map((t, i) => all.some((s) => s.from < t && s.to > times[i]!));
  return { columns, times, busy, cells };
}
