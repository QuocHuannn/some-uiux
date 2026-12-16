/**
 * Types, sample studios and the clock maths for the Offices Map. The sample company is invented. Everything that
 * depends on time (clock faces, open or closed, the day and night shading) is worked out from the current time and
 * each office's IANA zone.
 */

export interface OfficePerson {
  name: string;
  /** A photo URL; initials show without one. */
  src?: string;
}

export interface Office {
  id: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  /** IANA time zone, such as "America/Bogota". */
  timeZone: string;
  address: string;
  headcount: number;
  /** A few faces for the card; the headcount says how many there are in all. */
  team?: OfficePerson[];
  /** Which side of the marker the label sits on, for offices close together. Default "right". */
  labelSide?: "left" | "right";
}

export const sampleOffices: Office[] = [
  {
    id: "vancouver",
    city: "Vancouver",
    country: "Canada",
    lat: 49.28,
    lon: -123.12,
    timeZone: "America/Vancouver",
    address: "Unit 4, 210 Wharf Lane",
    headcount: 19,
    team: [{ name: "Maren Holt" }, { name: "Dev Okafor" }, { name: "Lucía Paz" }],
  },
  {
    id: "bogota",
    city: "Bogotá",
    country: "Colombia",
    lat: 4.71,
    lon: -74.07,
    timeZone: "America/Bogota",
    address: "Carrera 9 #71-18, piso 3",
    headcount: 11,
    team: [{ name: "Andrés Vela" }, { name: "Ruth Ojo" }],
  },
  {
    id: "reykjavik",
    city: "Reykjavík",
    country: "Iceland",
    lat: 64.15,
    lon: -21.94,
    timeZone: "Atlantic/Reykjavik",
    address: "Hafnargata 12",
    headcount: 6,
    team: [{ name: "Sigrún Ás" }, { name: "Tom Ferris" }],
  },
  {
    id: "nairobi",
    city: "Nairobi",
    country: "Kenya",
    lat: -1.29,
    lon: 36.82,
    timeZone: "Africa/Nairobi",
    address: "Block C, 44 Riverside Drive",
    headcount: 23,
    team: [{ name: "Wanjiru Kibet" }, { name: "Hamid Saleh" }, { name: "Ines Moura" }],
  },
  {
    id: "saigon",
    city: "Ho Chi Minh City",
    country: "Vietnam",
    lat: 10.82,
    lon: 106.63,
    timeZone: "Asia/Ho_Chi_Minh",
    address: "Floor 7, 88 Lê Lợi",
    headcount: 31,
    team: [{ name: "Ngọc Trâm" }, { name: "Bảo Lâm" }, { name: "Kenji Ando" }],
  },
  {
    id: "auckland",
    city: "Auckland",
    country: "New Zealand",
    lat: -36.85,
    lon: 174.76,
    timeZone: "Pacific/Auckland",
    address: "Level 2, 5 Quay Street",
    headcount: 8,
    team: [{ name: "Aroha Tane" }, { name: "Pete Lindgren" }],
    labelSide: "left",
  },
];

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const fmtCache = new Map<string, Intl.DateTimeFormat>();
function partsFormat(timeZone: string) {
  let f = fmtCache.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", weekday: "short", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
    fmtCache.set(timeZone, f);
  }
  return f;
}

export interface LocalClock {
  /** "14:05". */
  time: string;
  hour: number;
  minute: number;
  /** 0 is Sunday. */
  weekday: number;
  /** Minutes ahead of UTC. */
  offset: number;
}

/** The wall clock in `timeZone` at `ms` (epoch milliseconds). */
export function localClock(ms: number, timeZone: string): LocalClock {
  const p: Record<string, string> = {};
  for (const x of partsFormat(timeZone).formatToParts(ms)) p[x.type] = x.value;
  const hour = Number(p.hour) % 24;
  const minute = Number(p.minute);
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday ?? "Sun");
  const asUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), hour, minute);
  const offset = Math.round((asUtc - Math.floor(ms / 60000) * 60000) / 60000);
  return { time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`, hour, minute, weekday, offset };
}

/** Open on weekdays from `hours[0]` (inclusive) to `hours[1]` (exclusive), in local time. */
export const isOpen = (c: LocalClock, hours: [number, number]) => c.weekday >= 1 && c.weekday <= 5 && c.hour >= hours[0] && c.hour < hours[1];

/** "until 18:00", or when it opens next: "at 09:00", "tomorrow at 09:00", "Monday at 09:00". */
export function hoursNote(c: LocalClock, hours: [number, number]): string {
  const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;
  if (isOpen(c, hours)) return `At their desks until ${hours[1] >= 24 ? "midnight" : hh(hours[1])}`;
  const weekdayNow = c.weekday >= 1 && c.weekday <= 5;
  if (weekdayNow && c.hour < hours[0]) return `Back at ${hh(hours[0])}`;
  // Next weekday after today.
  const next = c.weekday >= 5 || c.weekday === 0 ? 1 : c.weekday + 1;
  const tomorrow = (c.weekday + 1) % 7 === next;
  return `Back ${tomorrow ? "tomorrow" : `on ${WEEKDAYS[next]}`} at ${hh(hours[0])}`;
}

/** "3 h later than you", "5 h 30 min earlier than you" or "Your time zone". */
export function offsetNote(office: number, viewer: number): string {
  const d = office - viewer;
  if (d === 0) return "Your time zone";
  const a = Math.abs(d);
  const text = `${Math.floor(a / 60) ? `${Math.floor(a / 60)} h` : ""}${a % 60 ? ` ${a % 60} min` : ""}`.trim();
  return `${text} ${d > 0 ? "later" : "earlier"} than you`;
}

/**
 * Where the sun is overhead at `ms`: latitude from the day of the year, longitude from the UTC time of day (to within
 * a degree or two, which is plenty for shading a map).
 */
export function subsolar(ms: number): [lat: number, lon: number] {
  const d = new Date(ms);
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const day = (ms - start) / 86_400_000;
  const decl = -23.44 * Math.cos(((2 * Math.PI) / 365) * (day + 10));
  const hours = d.getUTCHours() + d.getUTCMinutes() / 60;
  const lon = (((-15 * (hours - 12) + 180) % 360) + 360) % 360 - 180;
  return [decl, lon];
}

const RAD = Math.PI / 180;
/** The sine of the sun's height over the horizon at a point: above 0 is day. */
export function sunHeight(lat: number, lon: number, sun: [number, number]): number {
  return Math.sin(lat * RAD) * Math.sin(sun[0] * RAD) + Math.cos(lat * RAD) * Math.cos(sun[0] * RAD) * Math.cos((lon - sun[1]) * RAD);
}
