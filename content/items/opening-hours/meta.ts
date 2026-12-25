import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "opening-hours",
  title: "Opening Hours",
  description: "Opening hours for visitors to read: whether the place is open right now and until when, on its own clock, then the week with today marked. Handles a lunch break, late hours that run past midnight, holidays by name, places that never close and a warning before closing. An optional strip draws each day to scale with a line for now.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "The contact section of a shop, a restaurant or a clinic",
    "A footer with several branches in different time zones",
    "The open or closed line on a shop card"
  ],
  examples: [
    {
      title: "Opening Hours",
      controls: [],
      registry: [
        "opening-hours"
      ]
    },
    {
      title: "Past midnight and holidays",
      controls: [
        "Moment",
        "Fri 21:10 Sat 01:20 25 Dec Sat 12:35"
      ],
      registry: [
        "opening-hours"
      ]
    },
    {
      title: "Two shops in a footer",
      controls: [],
      registry: [
        "opening-hours"
      ]
    }
  ],
  registry: [
    "opening-hours"
  ],
  props: [
    {
      title: "OpeningHours",
      rows: [
        {
          name: "hours",
          type: "WeeklyHoursRange[]",
          default: "required",
          description: "The week, as [Weekly Hours](/docs/weekly-hours) edits it: { day, start, end }. An end at or before the start runs past midnight."
        },
        {
          name: "timeZone",
          type: "string",
          default: "required",
          description: "IANA zone of the place. The status is worked out there, not on the visitor's clock."
        },
        {
          name: "holidays",
          type: "{ from, to?, name, hours? }[]",
          description: "Dates that differ. Without hours the place is closed."
        },
        {
          name: "strip",
          type: "boolean",
          default: "false",
          description: "Draws each day on one scale, with a line for now. Hidden in narrow containers."
        },
        {
          name: "collapsible / defaultOpen",
          type: "boolean",
          default: "false / false",
          description: "Shows the status with a button for the week."
        },
        {
          name: "showStatus",
          type: "boolean",
          default: "true",
          description: "The status line. Turn it off where OpenStatus already stands nearby."
        },
        {
          name: "soon",
          type: "number",
          default: "60",
          description: "Minutes before closing or opening that count as soon."
        },
        {
          name: "ahead",
          type: "number",
          default: "30",
          description: "How many days ahead holidays that start or run on after this week are listed. 0 hides them."
        },
        {
          name: "zoneNote",
          type: "\"auto\" | \"always\" | \"never\"",
          default: "\"auto\"",
          description: "Says whose clock it is. Auto does so for visitors whose own clock differs."
        },
        {
          name: "now",
          type: "Date",
          default: "the clock",
          description: "A fixed moment, for a test or a preview."
        },
        {
          name: "locale / hourCycle / messages / className",
          type: "…",
          default: "\"en-US\" / 24",
          description: "Language, clock, and every string."
        }
      ]
    },
    {
      title: "OpenStatus",
      rows: [
        {
          name: "hours / timeZone / holidays / soon / now / locale / hourCycle",
          type: "as above",
          description: "The one line on its own, made of spans, so it fits in a link or a button."
        }
      ]
    },
    {
      title: "Helpers in opening-hours-utils.ts",
      rows: [
        {
          name: "openingStatus(now, schedule, soon)",
          type: "OpeningStatus",
          description: "state, isOpen, closes, opens, minutes, the day whose hours count, and the holiday. No React."
        },
        {
          name: "statusText(status, now, options)",
          type: "{ label, detail }",
          description: "The status in words."
        },
        {
          name: "allDay(day)",
          type: "WeeklyHoursRange[]",
          description: "A day round the clock, in ranges Weekly Hours accepts. On all seven days it reads Open 24 hours."
        },
        {
          name: "useMinute()",
          type: "Date | null",
          description: "The time to the minute, one timer for the page, stopped while the tab is hidden."
        }
      ]
    }
  ],
  handles: [
    "At half past midnight on Saturday a bar is still in Friday's hours: Friday's row stays marked and the line says when it closes.",
    "A holiday belongs to its own date, so the late end of the night before still counts.",
    "A day with short holiday hours says Closed after them, and Closed for Christmas Day only when that is why.",
    "Ranges that touch are one opening: noon to midnight and midnight to noon never show a closing time.",
    "Looks up to a year ahead for the next opening, for places that close for a season.",
    "The clock is read after mount and holds its line until then, so nothing jumps and a static page is never wrong."
  ],
  states: [
    {
      state: "Open",
      moves: "A filled green dot and the closing time",
      timing: "at the full minute"
    },
    {
      state: "Closing soon, opening soon",
      moves: "Amber, with the minutes left",
      timing: "from 60 minutes before"
    },
    {
      state: "Closed",
      moves: "A ring instead of a dot, and the next opening with its day",
      timing: "at the full minute"
    },
    {
      state: "Before the clock is known",
      moves: "A quiet bar the height of the line",
      timing: "until mount"
    }
  ],
  worksWith: [
    {
      slug: "weekly-hours",
      title: "Weekly Hours",
      note: "The form that edits the same data."
    },
    {
      slug: "store-locator",
      title: "Store Locator",
      note: "Uses it for every shop."
    },
    {
      slug: "map-view",
      title: "Map View",
      note: "Where the place is."
    }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The week is a real table with the days as row headers, and today's row is marked as the current date. The dot is filled or hollow as well as coloured, and the strip is hidden from screen readers because the times say the same."
      ]
    }
  ],
  whenToUse: [
    "Visitors need to know whether to leave the house now.",
    "Hours that change with holidays."
  ],
  whenNotToUse: [
    "Editing the hours: use [Weekly Hours](/docs/weekly-hours).",
    "Free slots to book: use a booking calendar."
  ]
};

export default meta;
