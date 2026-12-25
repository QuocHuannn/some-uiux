import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "time-slots",
  title: "Time Slots",
  description: "The times of one day to pick from, for booking a call. They are made on the host's clock and shown in the viewer's time zone, with the zone named under the list. Booked and past times stay in the list, disabled. Intl only, no date library.",
  section: "Components",
  category: "Forms",
  usedFor: [
    "Book a demo",
    "Pick a review slot",
    "Schedule an agent run",
    "Office hours"
  ],
  examples: [
    {
      title: "Time Slots",
      controls: [
        "Viewer is in",
        "Ho Chi Minh London New York"
      ],
      registry: [
        "time-slots"
      ],
    }
  ],
  registry: [
    "time-slots"
  ],
  props: [
    {
      rows: [
        {
          name: "slots",
          type: "{ start: Date; end: Date; disabled?: boolean; note?: string }[]",
          description: "The day's slots in order. Make them with buildSlots, or map your API's."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "Date | null (the slot's start) / (slot) => void",
          default: "null",
          description: "The selected slot. onValueChange gets the whole slot."
        },
        {
          name: "onConfirm / confirmLabel",
          type: "(slot) => void / string",
          default: "- / \"Confirm\"",
          description: "Shows a Confirm button next to the selected slot. Leave it out for a plain picker."
        },
        {
          name: "timeZone / locale / hourCycle",
          type: "string / string / \"12\" | \"24\"",
          default: "viewer's / \"en-US\" / locale's",
          description: "The zone the times are written in, an IANA id. The label under the list names it and its offset. Server HTML shows UTC until the browser reads the viewer's zone."
        },
        {
          name: "showZone / label / empty",
          type: "boolean / string / ReactNode",
          default: "true / \"Available times\" / ...",
          description: "The zone line, the list's name for screen readers, and what shows with no slots."
        },
        {
          name: "buildSlots(options)",
          type: "{ day, timeZone, from, to, step, duration, busy, notBefore }",
          description: "A day of slots on the host's clock. Busy and past slots come back disabled with the note Booked or Past. Clock changes are handled: the missing hour has no slots."
        },
        {
          name: "listClassName",
          type: "string",
          description: "Classes for the scrolling list, merged over the default column capped at max-h-72: \"grid grid-cols-3\" lays the slots out in columns, \"max-h-none\" lets it grow."
        }
      ]
    }
  ],
  handles: [
    "Lists the bookable times of one day as a listbox of options, formatted in a chosen IANA time zone with hourCycle 12 or 24.",
    "Builds the day with buildSlots from working hours, a step, a duration and busy intervals, marking overlapping slots Booked and earlier ones Past through notBefore.",
    "Keeps one tab stop, on the selected slot or the first free one, and moves with ArrowUp, ArrowDown, Home and End across the free slots only.",
    "Strikes through disabled slots and shows their note, so a booked time reads as taken instead of disappearing.",
    "Shows a Confirm button next to the selected slot when onConfirm is passed, with confirmLabel to change its words.",
    "Writes the zone under the list (\"Times in Ho Chi Minh (GMT+7)\") so a viewer in another zone knows what they are reading, and follows clock changes."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The list paints as it is, with no Confirm animation",
      timing: "none"
    },
    {
      state: "Slot hover",
      moves: "The slot background and border change",
      timing: "120ms, ease out"
    },
    {
      state: "Slot selected",
      moves: "The slot gets a dark border and a soft fill",
      timing: "none, at once"
    },
    {
      state: "Confirm appears",
      moves: "The Confirm button fades in beside the chosen slot",
      timing: "120ms, opacity only"
    },
    {
      state: "Reduced motion",
      moves: "Confirm appears at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "calendar",
      title: "Calendar",
      note: "Installed with it. Pick the day in Calendar, then pass that day to buildSlots."
    },
    {
      slug: "date-picker",
      title: "Date picker",
      note: "Pairs with it: a date picker chooses the day when the page has no room for a month grid."
    }
  ],
  notes: [],
  whenToUse: [
    "Booking a call or a demo: the times of one day, shown in the viewer's time zone.",
    "Any list of start times where some are taken."
  ],
  whenNotToUse: [
    "Picking the day: pair it with the calendar: use [Calendar](/docs/calendar).",
    "A time typed into a form: use [Date Picker](/docs/date-picker)."
  ]
};

export default meta;
