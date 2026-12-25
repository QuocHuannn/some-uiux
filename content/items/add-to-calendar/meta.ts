import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "add-to-calendar",
  title: "Add to Calendar",
  description: "One button that puts an event in any calendar. The calendar file survives time zones, clock changes, whole days and long notes; links open web calendars with the event filled in; and the details can be copied as text. Takes one event or a set of dates, and a later file can move or cancel an entry saved earlier.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "A concert, a talk or an open day on its own page",
    "The confirmation after booking a dentist, a viewing or a table",
    "Every evening of a course in one file"
  ],
  examples: [
    {
      title: "Add to Calendar",
      controls: [],
      registry: [
        "add-to-calendar"
      ]
    },
    {
      title: "A course with six dates",
      controls: [],
      registry: [
        "add-to-calendar"
      ]
    },
    {
      title: "Moved and cancelled",
      controls: [
        "Appointment",
        "Booked Moved Cancelled"
      ],
      registry: [
        "add-to-calendar"
      ]
    }
  ],
  registry: [
    "add-to-calendar"
  ],
  props: [
    {
      title: "AddToCalendar",
      rows: [
        {
          name: "event",
          type: "CalendarEvent | CalendarEvent[]",
          default: "required",
          description: "One event, or several dates that belong together. A set offers the file and the text; a web calendar link holds one event only."
        },
        {
          name: "calendars",
          type: "(\"google\" | \"outlook\" | \"office365\")[]",
          default: "all three",
          description: "Web calendars offered, in order. An empty list leaves them out. A cancelled event never offers them: a link can only add."
        },
        {
          name: "domain",
          type: "string",
          default: "\"add-to-calendar.local\"",
          description: "The part after the @ in each event's UID. Use your own domain and keep it."
        },
        {
          name: "fileName",
          type: "string",
          default: "the title, as a slug",
          description: "Name of the downloaded file."
        },
        {
          name: "locale",
          type: "string",
          default: "\"en-US\"",
          description: "Language of the copied date and time."
        },
        {
          name: "onAdd",
          type: "(how: \"file\" | \"copy\" | calendar) => void",
          description: "Called when the file is saved, a web calendar is opened or the text is copied."
        },
        {
          name: "variant / size / align / messages / className",
          type: "…",
          default: "secondary / md / start",
          description: "The button's look, the menu's side, and every string."
        }
      ]
    },
    {
      title: "CalendarEvent",
      rows: [
        {
          name: "id",
          type: "string",
          default: "required",
          description: "Stays the same for the life of the event. Calendars use it to replace an entry instead of adding a second one."
        },
        {
          name: "title / location / description / url",
          type: "string",
          default: "title required",
          description: "Plain text. Line breaks, commas and semicolons are escaped for you."
        },
        {
          name: "start / end",
          type: "string",
          default: "start required",
          description: "\"2026-10-24T19:30\" is wall time in timeZone, \"2026-10-24\" is a whole day (the end day is included), and an ISO string with an offset is that instant."
        },
        {
          name: "timeZone",
          type: "string",
          description: "IANA zone of the place. Needed for wall time."
        },
        {
          name: "remind",
          type: "number",
          description: "Minutes before the start that the calendar should ring."
        },
        {
          name: "sequence / cancelled",
          type: "number / boolean",
          description: "Raise the sequence with each change; cancelled marks the entry as called off."
        }
      ]
    },
    {
      title: "Helpers in calendar-file.ts",
      rows: [
        {
          name: "calendarFile(events, options)",
          type: "string",
          description: "The .ics text. No React, so a server can attach the same file to a mail."
        },
        {
          name: "downloadCalendarFile(events, options)",
          type: "void",
          description: "Hands that file to the browser."
        },
        {
          name: "calendarLink(event, calendar)",
          type: "string",
          description: "The web calendar link."
        },
        {
          name: "eventWhen / eventDetails / eventSpan",
          type: "string / string / span",
          description: "The date in words, the event as text, and the two instants it runs between."
        }
      ]
    }
  ],
  handles: [
    "Writes times in UTC from the wall clock of the place, so an evening after the clocks change is still at 19:30 there.",
    "Skipped and repeated hours: a time that does not exist moves to the first one that does; one that happens twice is the first of them.",
    "Whole days end on the day after the last one, as calendars count them, so a three-day fair shows three days.",
    "Lines over 75 bytes are folded without cutting a letter or an emoji in half.",
    "An end that is not after the start is dropped, and an event without an end takes an hour.",
    "Long notes are shortened in web links, which some servers refuse otherwise. The file keeps them whole."
  ],
  states: [
    {
      state: "File saved",
      moves: "The arrow gives way to a drawn check and the label says so, in the same width",
      timing: "base (180ms), back after 2.2s"
    },
    {
      state: "Copied",
      moves: "The same, with Copied",
      timing: "base (180ms), back after 2.2s"
    },
    {
      state: "Copying failed",
      moves: "An alert shakes and the label says so",
      timing: "base (180ms)"
    },
    {
      state: "Reduced motion",
      moves: "The glyph and the word change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "calendar",
      title: "Calendar",
      note: "The time zone maths comes from it."
    },
    {
      slug: "opening-hours",
      title: "Opening Hours",
      note: "The same care for the clock on the wall."
    },
    {
      slug: "copy-button",
      title: "Copy Button",
      note: "For one value instead of an event."
    }
  ],
  notes: [
    {
      title: "What the page cannot know",
      paragraphs: [
        "Saving a file or opening a link is not the same as adding the event, so the button never says Added. What a calendar does with a moved or cancelled file is up to the calendar: most replace the entry when the id is the same, and some ask first."
      ]
    },
    {
      title: "Repeats",
      paragraphs: [
        "There is no repeat rule. A rule in UTC would slip by an hour when the clocks change, so pass each date as its own event, as the course example does."
      ]
    }
  ],
  whenToUse: [
    "A date someone has to keep: a ticket, an appointment, a deadline.",
    "Several dates that belong together."
  ],
  whenNotToUse: [
    "Picking a date: use [Date Picker](/docs/date-picker).",
    "A calendar people subscribe to and that changes by itself: publish a feed instead."
  ]
};

export default meta;
