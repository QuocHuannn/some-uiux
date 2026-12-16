import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-calendar-app",
  title: "Calendar App",
  description:
    "A whole calendar on the App Shell for one person on a small team: Day, Week and Agenda on the Event Calendar, a Month view whose docked day panel offers the free stretches between meetings as focus time, invitations answered from their popover, the day panel or a page of their own, teammates' calendars laid over yours, and booking pages you switch on and off.",
  section: "Templates",
  category: "Project apps",
  usedFor: ["Team or personal calendar app", "Scheduling inside a work tool", "Answering invitations", "Protecting focus time", "Booking links for outside people"],
  examples: [{ title: "Calendar App", controls: [], registry: ["template-calendar-app"] }],
  registry: ["template-calendar-app"],
  props: [
    {
      rows: [
        { name: "defaultEvents", type: "AppEvent[]", default: "a newsroom's April", description: "Event Calendar events plus location, call, guests, organizer, rsvp, owner and note. An event whose organizer is someone else is an invitation; one with an owner is a teammate's, read only." },
        { name: "onEventsChange", type: "(events) => void", description: "Gets every event again whenever something changes: a create, a move or resize, an answer, a focus hold, a delete and its Undo." },
        { name: "onRespond", type: '(event, "yes" | "maybe" | "no") => void', description: "An invitation was answered, from the week popover, the day panel or the RSVPs page." },
        { name: "defaultPage / defaultView", type: '"calendar" | "invitations" | "booking" / "day" | "week" | "month" | "agenda"', default: '"calendar" / "week"', description: "Where the app opens." },
        { name: "timeZone / now", type: "string / Date", default: '"America/Denver" / the sample\'s Wednesday', description: "The zone the app reads its clock in and a pinned clock. Pass now={new Date()} for a live app." },
        { name: "layout", type: '"page" | "fill"', default: '"page"', description: "page: the window scrolls and the sidebar and topbar stick. fill: fills its parent and the main column scrolls." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a preview inside another page: no second main landmark, and unique landmark names." },
        { name: "Data", type: "calendar-app-data.ts", description: "PEOPLE, CALENDARS (your four, Unanswered and three teammates), EVENTS and BOOKING_PAGES for a fictional newsroom. Replace them, and the handlers in calendar-app.tsx (answer, remove, hold, onCreate, onEventChange), with calls to your calendar API." },
      ],
    },
  ],
  handles: [
    "Runs Day, Week and Agenda on the Event Calendar: drag across empty time to add an event, drag one to move it, drag an edge to resize it, or do all of it from the keyboard; below 640px of width the week reads as an agenda.",
    "Shows Month as a grid of days with up to three chips each and a count of the rest. Arrow keys walk the days and cross into the next month, Page Up and Page Down turn it, T comes back to today.",
    "Docks a panel beside the month for the picked day: how much of it is booked on a strip from 7 AM to 9 PM, the all-day items, the schedule in time order and, between meetings, the stretches of 30 minutes or more you can hold for focus in one press (up to two hours, from the next quarter hour).",
    "Treats invitations as unsettled until you answer: a dashed outline on the grid and in the month, words for screen readers, an overlap warning, and Going, Maybe or Not going in the popover, the day panel or on the RSVPs page, each with Undo.",
    "Lays teammates' calendars over yours from the sidebar, read only and in their own colours, next to toggles for your own four calendars.",
    "Keeps a mini month and an Up next card beside the week, and a Booking pages page whose links copy and switch on or off.",
  ],
  states: [
    { state: "Move or resize", moves: "The block follows the pointer in 15 minute steps and settles where you drop it", timing: "Event Calendar" },
    { state: "Open an event in the week", moves: "Its details pop up next to it", timing: "120ms, ease out" },
    { state: "Hold for focus, answer, delete", moves: "The block appears or changes colour, a toast rises with Undo", timing: "180ms, ease out" },
    { state: "Reduced motion", moves: "Everything changes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "event-calendar", title: "Event Calendar", note: "Day, Week and Agenda, with drag and keyboard editing." },
    { slug: "calendar", title: "Calendar", note: "The mini month beside the week." },
    { slug: "app-shell", title: "App Shell", note: "The sidebar with the pages and calendar toggles, the topbar and the account menu." },
    { slug: "day-agenda", title: "Day Agenda", note: "A month beside one day's events, as a block on its own." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Month has a single tab stop: each day is a button named with its date, today and how many events it has, and Enter moves into that day's schedule. Chips and the more count are shortcuts for the pointer; the panel lists every event as a button.",
        "Answers are radio groups named after the event. When an answer or a delete takes an event away, focus goes to its day, the week's time grid or the day panel's Plan this day button instead of being lost. A polite live region and the toasts say what changed.",
      ],
    },
  ],
  whenToUse: [
    "A calendar page inside a work tool, where people plan their week, answer invitations and see when teammates are busy.",
    "A starting point that already treats focus time, invitations and booking links as part of the calendar.",
  ],
  whenNotToUse: [
    "Only the grid: use [Event Calendar](/docs/event-calendar).",
    "Picking a time with someone outside: use [Booking Card](/docs/booking-card) or [Smart Scheduler](/docs/smart-scheduler).",
  ],
};

export default meta;
