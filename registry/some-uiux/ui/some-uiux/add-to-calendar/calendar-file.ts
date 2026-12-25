/** @registry part-of="add-to-calendar" */
/*
 * Calendar files (RFC 5545) and links to web calendars, without React, so a server can build the attachment of a
 * confirmation mail with the same event the page offers.
 *
 * Times are written in UTC. A one-off event then lands on the right minute in every calendar, whatever zone it shows,
 * and the file needs no VTIMEZONE block. A rule that repeats across a clock change would need one: list its dates as
 * separate events instead.
 */
import { zonedInstant } from "../calendar/calendar-zone";

export interface CalendarEvent {
  /** Stays the same for the life of the event: a calendar that has it replaces its entry instead of adding a second one. */
  id: string;
  title: string;
  /**
   * "2026-10-24T19:30" is the clock on the wall in `timeZone`. "2026-10-24" is a whole day. A string with an offset or a
   * Z ("2026-10-24T18:30:00Z") is that instant, and `timeZone` only says how to show it.
   */
  start: string;
  /**
   * The end, written like `start`. For whole days it is the last day, included. Left out, a timed event takes an hour
   * and a whole-day event one day. An end that is not after the start is dropped.
   */
  end?: string;
  /** IANA zone of the place, such as "Europe/Lisbon". Required for a wall-clock `start`. */
  timeZone?: string;
  location?: string;
  /** Plain text. Line breaks are kept. */
  description?: string;
  url?: string;
  /** Minutes before the start that the calendar should ring. */
  remind?: number;
  /** Raise it by one each time the event changes, so calendars take the newer version. */
  sequence?: number;
  /** Tells calendars that already have the event to strike it out. */
  cancelled?: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const WALL = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/;
const OFFSET = /(?:Z|[+-]\d{2}:?\d{2})$/i;

export const isAllDay = (event: Pick<CalendarEvent, "start">) => DAY.test(event.start);

/** The day `n` days after an ISO day. */
export function addDays(day: string, n: number): string {
  const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

function instantOf(value: string, timeZone: string | undefined): Date {
  const w = WALL.exec(value);
  if (w && timeZone) return zonedInstant(timeZone, Number(w[1]), Number(w[2]), Number(w[3]), Number(w[4]), Number(w[5]));
  const t = new Date(value);
  // Without a zone the wall clock would be read in the zone of whoever runs this, which is wrong for everyone else.
  if (w || !OFFSET.test(value) || Number.isNaN(t.getTime())) throw new RangeError(w ? `"${value}" needs a timeZone` : `"${value}" is not a time with a zone or an offset`);
  return t;
}

export type EventSpan = { allDay: true; start: string; /** The day after the last one. */ end: string } | { allDay: false; start: Date; end: Date };

/** When the event really is: two instants, or two ISO days with the end left out, as calendars count it. */
export function eventSpan(event: Pick<CalendarEvent, "start" | "end" | "timeZone">): EventSpan {
  if (isAllDay(event)) {
    const last = event.end && event.end.slice(0, 10) >= event.start ? event.end.slice(0, 10) : event.start;
    return { allDay: true, start: event.start, end: addDays(last, 1) };
  }
  const start = instantOf(event.start, event.timeZone);
  if (!event.end) return { allDay: false, start, end: new Date(start.getTime() + 3600000) };
  const end = instantOf(event.end, event.timeZone);
  return { allDay: false, start, end: end > start ? end : start };
}

/* ── The file ── */

/** 2026-10-24T18:30:00.000Z → 20261024T183000Z */
const utc = (t: Date) => t.toISOString().replace(/[-:]|\.\d{3}/g, "");
const compact = (day: string) => day.replaceAll("-", "");

/** Backslash, semicolon, comma and line breaks, as RFC 5545 section 3.3.11 asks. Other control characters are not allowed. */
export const escapeText = (text: string) =>
  text
    .replace(/\\/g, "\\\\")
    .replace(/([;,])/g, "\\$1")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "");

/** Lines hold 75 octets at most; the rest continues on lines that start with a space. Never cuts a character in half. */
export function foldLine(line: string): string {
  const bytes = new TextEncoder();
  const out: string[] = [];
  let now = "";
  let size = 0;
  for (const ch of line) {
    const n = bytes.encode(ch).length;
    if (size + n > 75) {
      out.push(now);
      now = " ";
      size = 1;
    }
    now += ch;
    size += n;
  }
  return [...out, now].join("\r\n");
}

export interface CalendarFileOptions {
  /** The domain after the @ of each event's UID. Use your own, and keep it. */
  domain?: string;
  /** Who wrote the file: PRODID. */
  product?: string;
  /** When the file was made. Default now. */
  now?: Date;
}

/** One .ics file with every event in it. */
export function calendarFile(events: CalendarEvent | readonly CalendarEvent[], { domain = "add-to-calendar.local", product = "Add to calendar", now = new Date() }: CalendarFileOptions = {}): string {
  const list = Array.isArray(events) ? (events as readonly CalendarEvent[]) : [events as CalendarEvent];
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${escapeText(product)}//EN`, "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const e of list) {
    const span = eventSpan(e);
    const uid = e.id.replace(/\s+/g, "-");
    lines.push("BEGIN:VEVENT", `UID:${escapeText(uid.includes("@") ? uid : `${uid}@${domain}`)}`, `DTSTAMP:${utc(now)}`);
    if (span.allDay) lines.push(`DTSTART;VALUE=DATE:${compact(span.start)}`, `DTEND;VALUE=DATE:${compact(span.end)}`, "TRANSP:TRANSPARENT");
    else {
      lines.push(`DTSTART:${utc(span.start)}`);
      // DTEND has to be later than DTSTART. Without one the event is a moment, which is what is known.
      if (span.end > span.start) lines.push(`DTEND:${utc(span.end)}`);
    }
    lines.push(`SUMMARY:${escapeText(e.title)}`);
    if (e.location) lines.push(`LOCATION:${escapeText(e.location)}`);
    if (e.description) lines.push(`DESCRIPTION:${escapeText(e.description)}`);
    if (e.url) lines.push(`URL:${e.url.replace(/\s/g, "")}`);
    if (e.sequence !== undefined) lines.push(`SEQUENCE:${Math.max(0, Math.floor(e.sequence))}`);
    lines.push(`STATUS:${e.cancelled ? "CANCELLED" : "CONFIRMED"}`);
    if (e.remind !== undefined && !e.cancelled) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapeText(e.title)}`, `TRIGGER:-PT${Math.max(0, Math.round(e.remind))}M`, "END:VALARM");
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}

/** "Autumn concert" → "autumn-concert.ics" */
export const calendarFileName = (title: string) =>
  `${
    title
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .normalize("NFC")
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .slice(0, 60)
      .replace(/^-+|-+$/g, "") || "event"
  }.ics`;

/** Hands the file to the browser: a download, or straight into the calendar on phones that open it. */
export function downloadCalendarFile(events: CalendarEvent | readonly CalendarEvent[], options: CalendarFileOptions & { fileName?: string } = {}): void {
  const first = Array.isArray(events) ? (events as readonly CalendarEvent[])[0] : (events as CalendarEvent);
  const url = URL.createObjectURL(new Blob([calendarFile(events, options)], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = options.fileName ?? calendarFileName(first?.title ?? "");
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Safari reads the blob a moment after the click.
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/* ── Web calendars ── */

export type WebCalendar = "google" | "outlook" | "office365";
/** Long notes make a link some servers refuse. */
const NOTES = 1200;

/** A link that opens the event, filled in, in a web calendar. The person still presses Save there. */
export function calendarLink(event: CalendarEvent, calendar: WebCalendar): string {
  const span = eventSpan(event);
  const notes = [event.description, event.url].filter(Boolean).join("\n\n");
  const text = notes.length > NOTES ? `${notes.slice(0, NOTES).trimEnd()}…` : notes;
  if (calendar === "google") {
    const q = new URLSearchParams({ action: "TEMPLATE", text: event.title, dates: span.allDay ? `${compact(span.start)}/${compact(span.end)}` : `${utc(span.start)}/${utc(span.end)}` });
    if (event.timeZone && !span.allDay) q.set("ctz", event.timeZone);
    if (text) q.set("details", text);
    if (event.location) q.set("location", event.location);
    return `https://calendar.google.com/calendar/render?${q}`;
  }
  const iso = (t: Date) => t.toISOString().replace(".000", "");
  const q = new URLSearchParams({ path: "/calendar/action/compose", rru: "addevent", subject: event.title, startdt: span.allDay ? span.start : iso(span.start), enddt: span.allDay ? span.end : iso(span.end) });
  if (span.allDay) q.set("allday", "true");
  if (text) q.set("body", text);
  if (event.location) q.set("location", event.location);
  // These pages show a + from form encoding as a plus sign, so spaces go as %20.
  return `https://outlook.${calendar === "outlook" ? "live" : "office"}.com/calendar/0/deeplink/compose?${q.toString().replaceAll("+", "%20")}`;
}

/* ── In words ── */

/** Browsers and servers disagree about the narrow space before AM and PM. */
const plain = (s: string) => s.replace(/[\u202f\u00a0\u2009]/g, " ");

/** "Saturday 24 October 2026, 19:30 – 21:00 WEST", on the clock of the place. */
export function eventWhen(event: CalendarEvent, locale = "en-US"): string {
  const span = eventSpan(event);
  const day: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
  if (span.allDay) {
    const noon = (iso: string) => new Date(`${iso}T12:00:00Z`);
    const f = new Intl.DateTimeFormat(locale, { ...day, timeZone: "UTC" });
    const last = addDays(span.end, -1);
    return plain(last === span.start ? f.format(noon(span.start)) : f.formatRange(noon(span.start), noon(last)));
  }
  const timeZone = event.timeZone ?? "UTC";
  const f = new Intl.DateTimeFormat(locale, { ...day, hour: "numeric", minute: "2-digit", timeZone });
  const zone = new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: "short" }).formatToParts(span.start).find((p) => p.type === "timeZoneName")?.value;
  return `${plain(span.end > span.start ? f.formatRange(span.start, span.end) : f.format(span.start))}${zone ? ` ${zone}` : ""}`;
}

/** The event as a few lines of text, for a message or a paper diary. */
export const eventDetails = (event: CalendarEvent, locale?: string) => [`${event.cancelled ? "Cancelled: " : ""}${event.title}`, eventWhen(event, locale), event.location, event.description, event.url].filter(Boolean).join("\n");
