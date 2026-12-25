import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "event-schedule",
  title: "Event Schedule",
  description: "The programme of a conference, a festival or a course. Rooms stand side by side on a wide screen and one list runs down a phone. Visitors star what they want to see, are told in words where two sessions overlap, see what is on now, and take their plan into any calendar.",
  section: "Blocks",
  category: "Data display",
  usedFor: ["Conferences with parallel rooms", "Festivals with several stages", "Courses and lecture series"],
  examples: [
    { title: "Event Schedule", controls: [], registry: ["event-schedule"] },
    { title: "Stages, past midnight", controls: [], registry: ["event-schedule"] },
    { title: "One room, over four weeks", controls: [], registry: ["event-schedule"] }
  ],
  registry: ["event-schedule"],
  props: [
    {
      title: "EventSchedule",
      rows: [
        { name: "sessions / rooms", type: "ScheduleSession[] / ScheduleRoom[]", default: "required", description: "What is on, and where. Rooms are drawn in this order; one without a session that day is left out." },
        { name: "timeZone", type: "string", default: "required", description: "IANA zone of the venue. Every time in sessions is on its clock." },
        { name: "label / title", type: "string / ReactNode", default: "required / the label", description: "The name for screen readers; the heading." },
        { name: "tracks / speakers", type: "ScheduleTrack[] / ScheduleSpeaker[]", default: "[] / []", description: "Two or more tracks show as filter chips. Speakers are found by the search and shown in the details." },
        { name: "starred / defaultStarred", type: "string[]", default: "- / []", description: "Ids in the visitor's plan. A defaultStarred that arrives late, say from storage, is taken up as long as nothing was starred." },
        { name: "onStarredChange", type: "(ids) => void", description: "After every change. Keep the ids and pass them back next time." },
        { name: "walkMinutes", type: "number", default: "0", description: "How long the way between two rooms takes. Less time than that between two starred sessions is pointed out." },
        { name: "dayStart", type: "number", default: "0", description: "The hour a programme day begins. With 6, a set at 01:30 stays with the evening before." },
        { name: "venue", type: "string", description: "Added to the room in calendar entries." },
        { name: "visitorZone", type: "string", default: "the browser's zone", description: "The zone behind My time. The switch shows only when its clock differs from the venue's." },
        { name: "now", type: "Date | number", default: "the clock, after mount", description: "Pins the time, for tests and screenshots." },
        { name: "locale / hourCycle", type: "string / \"h23\" | \"h12\"", default: "\"en-GB\" / \"h23\"", description: "How days and times are written." },
        { name: "renderExtra", type: "(session) => ReactNode", description: "Shown under the description: a stream, slides, a feedback form." },
        { name: "className", type: "string", description: "Added to the outer element." }
      ]
    },
    {
      title: "ScheduleSession",
      rows: [
        { name: "id, title, start, end", type: "string", default: "required", description: "start and end as \"2026-06-04T09:30\", the clock on the wall at the venue. A session past midnight ends on the next date. One without a start that can be read is named under the programme." },
        { name: "room", type: "string", description: "Left out, the session is for everybody and runs across all rooms." },
        { name: "track, speakers, description", type: "string, string[], string", description: "Ids of a track and of speakers; the text in the details." },
        { name: "kind", type: "\"session\" | \"break\"", default: "\"session\"", description: "A break is a quiet row that cannot be starred." },
        { name: "notice / cancelled", type: "string / boolean", description: "What changed or what to bring, said on the session. A cancelled one stays, struck through, so nobody waits at the door." }
      ]
    },
    {
      title: "Helpers in event-schedule-utils.ts",
      rows: [
        { name: "findClashes / findRushes", type: "(sessions, timeZone, walkMinutes?) => list", description: "Overlapping pairs with the minutes they share; pairs with too little time to walk." },
        { name: "layoutDay / filterSessions", type: "functions", description: "The grid of one day; the search. Both without React." }
      ]
    }
  ],
  handles: [
    "A row grows with its text, so a five-minute talk with a long title stays readable and the rooms still line up.",
    "Two sessions in one room at the same time stand side by side.",
    "Something for everybody runs across all rooms; if a room is busy at that hour it gets a column of its own.",
    "It opens on the day it is. Outside the event it opens on the first day.",
    "In My time a session that falls on another day says so: Thu 21:15.",
    "Clocks that change during the event: every time goes through the zone, so 09:30 stays 09:30 at the venue.",
    "A filter that leaves a day empty offers the days that have something.",
    "More rooms than fit scroll sideways and the times stay in sight.",
    "The names of the rooms stay at the top while you scroll. Under a fixed header of your own, set --su-sticky-top to its height."
  ],
  states: [
    { state: "Session starred", moves: "The star fills and the card takes the accent edge", timing: "120ms" },
    { state: "Overlap in the plan", moves: "An amber line on both sessions, and one sentence with two buttons in My plan", timing: "at once" },
    { state: "On now", moves: "A red line across the day, and the running sessions over it", timing: "every 30s" },
    { state: "Session taken out of the plan", moves: "Its row folds away", timing: "120ms" }
  ],
  worksWith: [
    { slug: "add-to-calendar", title: "Add to Calendar", note: "Used for one session and for the whole plan." },
    { slug: "event-calendar", title: "Event Calendar", note: "The tool the organisers move sessions with." },
    { slug: "template-conference", title: "Conference", note: "A whole site with tickets, travel and its own woven programme." }
  ],
  notes: [
    { title: "Keyboard", paragraphs: ["The sessions are one tab stop. Arrow keys go to the nearest session in that direction, Enter opens it, and Tab goes on to its star."] },
    { title: "Which one to use", paragraphs: ["This item is for reading a programme and choosing from it. To make and move events use the [Event Calendar](/docs/event-calendar). For one person's appointments day by day use the [Day Agenda](/docs/day-agenda). For a finished conference site start from the [Conference template](/docs/template-conference)."] }
  ],
  whenToUse: ["Several things run at once and visitors have to choose.", "People look things up on their phone between two sessions."],
  whenNotToUse: ["A handful of dates without rooms: a list of cards is enough.", "Booking a place in a session: use [Time Slots](/docs/time-slots) or a [Booking Card](/docs/booking-card)."]
};

export default meta;
