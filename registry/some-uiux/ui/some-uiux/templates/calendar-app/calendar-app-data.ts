/* Sample data for the Calendar App template: a fictional city newsroom, one week in April 2027 and the month around
   it, on the clock of America/Denver. Replace it with your calendar API. No React here. */
import { zonedInstant } from "@/components/ui/some-uiux/calendar/calendar-zone";
import type { CalendarEvent, CalendarSource } from "@/components/ui/some-uiux/event-calendar/event-calendar";

export type Rsvp = "pending" | "yes" | "maybe" | "no";

export interface Person {
  id: string;
  name: string;
  role: string;
  email: string;
}

/** An event of the app: the Event Calendar fields plus where, who and how to join. */
export interface AppEvent extends CalendarEvent {
  location?: string;
  /** A call link. */
  call?: string;
  /** Person ids of the guests. */
  guests?: string[];
  /** Person id of whoever sent it; an invitation when it is not you. */
  organizer?: string;
  /** Your answer to an invitation. */
  rsvp?: Rsvp;
  /** Person id when the event belongs to a teammate's calendar shown as an overlay. */
  owner?: string;
  note?: string;
}

export interface BookingPage {
  id: string;
  title: string;
  minutes: number;
  window: string;
  slug: string;
  on: boolean;
  booked: number;
}

export const TIME_ZONE = "America/Denver";
export const ME = "ines";
/** The demo's clock: Wednesday 21 April 2027, 10:20 in Denver. */
export const NOW = zonedInstant(TIME_ZONE, 2027, 4, 21, 10, 20);

export const PEOPLE: Person[] = [
  { id: "ines", name: "Ines Okafor", role: "Metro editor", email: "ines@ridgeline.example" },
  { id: "teo", name: "Teo Varga", role: "Photo desk", email: "teo@ridgeline.example" },
  { id: "ruth", name: "Ruth Amadi", role: "Copy chief", email: "ruth@ridgeline.example" },
  { id: "kofi", name: "Kofi Mensah", role: "Data reporter", email: "kofi@ridgeline.example" },
  { id: "lena", name: "Lena Brandt", role: "Audience lead", email: "lena@ridgeline.example" },
  { id: "omar", name: "Omar Haddad", role: "County assessor's office", email: "omar@county.example" },
];

export const personOf = (id: string | undefined) => PEOPLE.find((p) => p.id === id);

/** Your own calendars, then teammates you can lay over them. */
export const CALENDARS: CalendarSource[] = [
  { id: "desk", name: "Metro desk", color: "var(--color-sky-500, #0ea5e9)" },
  { id: "stories", name: "Stories and deadlines", color: "var(--color-violet-500, #8b5cf6)" },
  { id: "focus", name: "Deep work", color: "var(--color-emerald-500, #10b981)" },
  { id: "home", name: "Home", color: "var(--color-amber-500, #f59e0b)" },
  { id: "invites", name: "Unanswered", color: "var(--color-slate-500, #64748b)" },
  { id: "teo", name: "Teo Varga", color: "var(--color-rose-500, #f43f5e)" },
  { id: "ruth", name: "Ruth Amadi", color: "var(--color-teal-500, #14b8a6)" },
  { id: "kofi", name: "Kofi Mensah", color: "var(--color-orange-500, #f97316)" },
];

export const MY_CALENDARS = ["desk", "stories", "focus", "home"];
export const TEAMMATES = ["teo", "ruth", "kofi"];

const at = (m: number, d: number, h: number, min = 0) => zonedInstant(TIME_ZONE, 2027, m, d, h, min);
const allDay = (m: number, d: number, days = 1) => ({ start: zonedInstant(TIME_ZONE, 2027, m, d), end: zonedInstant(TIME_ZONE, 2027, m, d + days), allDay: true });

type Seed = Omit<AppEvent, "id"> & { id?: string };
let n = 0;
const ev = (e: Seed): AppEvent => ({ id: e.id ?? `e${++n}`, ...e });

export const EVENTS: AppEvent[] = [
  // The week of 19 April.
  ev({ title: "Weekend wrap", calendarId: "desk", start: at(4, 19, 8, 30), end: at(4, 19, 9, 15), location: "Newsroom, long table", guests: ["ruth", "teo"] }),
  ev({ title: "Draft: water rates story", calendarId: "stories", start: at(4, 19, 13), end: at(4, 19, 14, 30) }),
  ev({ title: "Front page pitch", calendarId: "desk", start: at(4, 19, 16), end: at(4, 19, 16, 30), location: "Glass room", guests: ["ruth", "lena"] }),
  ev({ title: "Physio", calendarId: "home", start: at(4, 20, 7, 30), end: at(4, 20, 8, 15), location: "Cherry Creek clinic" }),
  ev({ title: "Interview: county assessor", calendarId: "desk", start: at(4, 20, 11), end: at(4, 20, 12), location: "Courthouse, room 210", guests: ["omar", "kofi"] }),
  ev({ title: "Write: water rates", calendarId: "focus", start: at(4, 20, 14, 30), end: at(4, 20, 17) }),
  ev({ title: "Photo plan for the parks series", calendarId: "desk", start: at(4, 21, 9), end: at(4, 21, 9, 40), call: "https://meet.ridgeline.example/photo-plan", guests: ["teo"] }),
  ev({ title: "Dad's birthday lunch", calendarId: "home", start: at(4, 21, 12, 30), end: at(4, 21, 13, 30), location: "Sakura Square" }),
  ev({ id: "inv-election", title: "Election night run-through", calendarId: "invites", tentative: true, rsvp: "pending", organizer: "ruth", start: at(4, 21, 14), end: at(4, 21, 15), location: "Glass room", guests: ["ruth", "kofi", "lena", "teo"], note: "We walk the results page and the live blog end to end. Bring the precinct map questions." }),
  ev({ title: "Front page pitch", calendarId: "desk", start: at(4, 21, 16), end: at(4, 21, 16, 30), location: "Glass room", guests: ["ruth", "lena"] }),
  ev({ title: "Water rates story runs", calendarId: "stories", ...allDay(4, 22) }),
  ev({ title: "Records request call", calendarId: "desk", start: at(4, 22, 10), end: at(4, 22, 11), call: "https://meet.ridgeline.example/records", guests: ["kofi"] }),
  ev({ id: "inv-data", title: "Data desk demo: precinct map", calendarId: "invites", tentative: true, rsvp: "pending", organizer: "kofi", start: at(4, 22, 13), end: at(4, 22, 13, 45), call: "https://meet.ridgeline.example/precincts", guests: ["kofi", "lena"] }),
  ev({ title: "Choir", calendarId: "home", start: at(4, 22, 18, 30), end: at(4, 22, 20), location: "St. Elizabeth's hall" }),
  ev({ title: "Corrections review", calendarId: "desk", start: at(4, 23, 9, 30), end: at(4, 23, 10), guests: ["ruth"] }),
  ev({ title: "Edit the Sunday feature", calendarId: "focus", start: at(4, 23, 11), end: at(4, 23, 12, 30) }),
  ev({ id: "inv-panel", title: "Reader panel: trust in local news", calendarId: "invites", tentative: true, rsvp: "pending", organizer: "lena", start: at(4, 23, 15), end: at(4, 23, 16, 15), location: "Central library, room B", guests: ["lena", "ruth"] }),
  ev({ title: "Farmers market shift", calendarId: "home", start: at(4, 24, 9), end: at(4, 24, 11, 30), location: "Union Station plaza" }),
  ev({ id: "inv-podcast", title: "Podcast taping", calendarId: "desk", rsvp: "yes", organizer: "lena", start: at(4, 19, 10, 30), end: at(4, 19, 11, 30), location: "Studio 2", guests: ["lena"] }),
  ev({ id: "inv-offsite", title: "Budget offsite prep", calendarId: "invites", rsvp: "no", organizer: "ruth", start: at(4, 20, 9), end: at(4, 20, 10), guests: ["ruth"] }),

  // Teammates.
  ev({ title: "Photo plan for the parks series", calendarId: "teo", owner: "teo", editable: false, start: at(4, 21, 9), end: at(4, 21, 9, 40) }),
  ev({ title: "Shoot: stadium vote rally", calendarId: "teo", owner: "teo", editable: false, start: at(4, 21, 13, 30), end: at(4, 21, 16) }),
  ev({ title: "Out of office", calendarId: "teo", owner: "teo", editable: false, ...allDay(4, 23) }),
  ev({ title: "Edit: Sunday pages", calendarId: "ruth", owner: "ruth", editable: false, start: at(4, 20, 13), end: at(4, 20, 15, 30) }),
  ev({ title: "Style guide hour", calendarId: "ruth", owner: "ruth", editable: false, start: at(4, 22, 15), end: at(4, 22, 16) }),
  ev({ title: "Scrape the precinct files", calendarId: "kofi", owner: "kofi", editable: false, start: at(4, 21, 10), end: at(4, 21, 12) }),
  ev({ title: "Court: zoning appeal", calendarId: "kofi", owner: "kofi", editable: false, start: at(4, 23, 8, 30), end: at(4, 23, 11, 30) }),

  // The rest of April and early May.
  ev({ title: "Budget day", calendarId: "stories", ...allDay(4, 1) }),
  ev({ title: "Council meeting", calendarId: "desk", start: at(4, 1, 18), end: at(4, 1, 20, 30), location: "City hall, chamber" }),
  ev({ title: "Front page pitch", calendarId: "desk", start: at(4, 5, 16), end: at(4, 5, 16, 30) }),
  ev({ title: "Interview: transit board", calendarId: "desk", start: at(4, 6, 10), end: at(4, 6, 11) }),
  ev({ title: "Eye exam", calendarId: "home", start: at(4, 7, 8), end: at(4, 7, 9) }),
  ev({ title: "Spring break, kids home", calendarId: "home", ...allDay(4, 8, 3) }),
  ev({ title: "Write: transit fares", calendarId: "focus", start: at(4, 9, 9), end: at(4, 9, 12) }),
  ev({ title: "Transit fares story runs", calendarId: "stories", ...allDay(4, 13) }),
  ev({ title: "Front page pitch", calendarId: "desk", start: at(4, 12, 16), end: at(4, 12, 16, 30) }),
  ev({ title: "Records training", calendarId: "desk", start: at(4, 14, 13), end: at(4, 14, 15) }),
  ev({ title: "Choir", calendarId: "home", start: at(4, 15, 18, 30), end: at(4, 15, 20) }),
  ev({ title: "Quarterly goals", calendarId: "desk", start: at(4, 16, 10), end: at(4, 16, 11, 30) }),
  ev({ title: "Hike with Mira", calendarId: "home", start: at(4, 17, 8), end: at(4, 17, 13) }),
  ev({ title: "Front page pitch", calendarId: "desk", start: at(4, 26, 16), end: at(4, 26, 16, 30) }),
  ev({ title: "Interview: school board chair", calendarId: "desk", start: at(4, 27, 9), end: at(4, 27, 10) }),
  ev({ title: "Write: school budgets", calendarId: "focus", start: at(4, 27, 13), end: at(4, 27, 16) }),
  ev({ title: "Mentoring lunch", calendarId: "desk", start: at(4, 28, 12), end: at(4, 28, 13) }),
  ev({ title: "Ballot measure explainer due", calendarId: "stories", ...allDay(4, 29) }),
  ev({ title: "Choir concert", calendarId: "home", start: at(4, 29, 19), end: at(4, 29, 21) }),
  ev({ title: "Town hall: bus routes", calendarId: "desk", start: at(4, 30, 18), end: at(4, 30, 19, 30) }),
  ev({ title: "Front page pitch", calendarId: "desk", start: at(5, 3, 16), end: at(5, 3, 16, 30) }),
  ev({ title: "Awards night", calendarId: "home", start: at(5, 1, 18), end: at(5, 1, 22) }),
];

export const BOOKING_PAGES: BookingPage[] = [
  { id: "tips", title: "Tip line call", minutes: 20, window: "Weekdays, 2 to 5 PM", slug: "ines/tips", on: true, booked: 3 },
  { id: "sources", title: "Background interview", minutes: 45, window: "Tue and Thu, 9 AM to noon", slug: "ines/background", on: true, booked: 1 },
  { id: "readers", title: "Reader office hours", minutes: 30, window: "First Friday of the month", slug: "ines/readers", on: false, booked: 0 },
];
