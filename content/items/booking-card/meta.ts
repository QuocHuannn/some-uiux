import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "booking-card",
  title: "Booking Card",
  description: "Book a meeting in one card: a month calendar beside the day's free times, a duration, a repeat rule and the time zone, then a confirm step with a summary and a note. Slots come from your function, so the card never fetches. Narrow-first: under 560px the times become a three-column grid. A guided layout asks one thing at a time instead: the month folds to its week and the chosen time moves up to become the booking.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [
    "Public booking pages",
    "Recurring one-to-one calls",
    "Meetings across time zones"
  ],
  examples: [
    {
      title: "Booking Card",
      controls: [
        "Clock",
        "12 hour 24 hour",
        "Reset"
      ],
      registry: [
        "booking-card"
      ],
    },
    {
      title: "Narrow",
      controls: [],
      registry: [
        "booking-card"
      ],
    },
    {
      title: "One choice at a time",
      controls: [
        "Start over"
      ],
      registry: [
        "booking-card"
      ],
    }
  ],
  registry: [
    "booking-card"
  ],
  props: [
    {
      rows: [
        {
          name: "getSlots",
          type: "(day, duration) => TimeSlot[]",
          description: "The times of a day for a duration, in order. Booked ones come back disabled with a note. buildSlots makes them from busy blocks."
        },
        {
          name: "layout",
          type: "\"split\" | \"guided\"",
          default: "\"split\"",
          description: "guided: one choice at a time in one column at most 440px wide (className=\"max-w-none\" for the full width). Without defaultDay or defaultTime it asks for the day first, and picking a time goes straight to the confirm step, where Repeat is too."
        },
        {
          name: "title",
          type: "ReactNode",
          default: "\"Schedule a call\"",
          description: "The card's heading."
        },
        {
          name: "description",
          type: "ReactNode",
          description: "Under the heading: what is booked and with whom."
        },
        {
          name: "durations",
          type: "number[]",
          default: "[15, 30, 45, 60]",
          description: "Duration choices in minutes."
        },
        {
          name: "defaultDuration",
          type: "number",
          default: "the second choice",
          description: "The duration picked first."
        },
        {
          name: "recurrences",
          type: "Recurrence[]",
          default: "all four",
          description: "\"none\", \"weekly\", \"biweekly\", \"monthly\". Pass [] to hide the Repeat row."
        },
        {
          name: "defaultRecurrence",
          type: "Recurrence",
          default: "\"none\"",
          description: "The repeat rule picked first."
        },
        {
          name: "defaultDay",
          type: "Date",
          default: "the day of defaultTime in timeZone, else today",
          description: "The day open first. The guided layout has no default day: it asks for one."
        },
        {
          name: "defaultTime",
          type: "Date",
          description: "A slot start picked from the start, e.g. when changing a booking."
        },
        {
          name: "min / max / isDateDisabled",
          type: "Date / Date / (d) => boolean",
          description: "Days that can be booked."
        },
        {
          name: "timeZone",
          type: "string",
          default: "the viewer's",
          description: "IANA zone the times are shown in. Server HTML shows UTC until the browser reads the viewer's zone."
        },
        {
          name: "onChangeTimeZone",
          type: "() => void",
          description: "Shows Change after the time zone line."
        },
        {
          name: "host",
          type: "{ name, timeZone? }",
          description: "The other side. With a zone, the confirm step says what time it is for them."
        },
        {
          name: "where",
          type: "{ label, detail? }",
          description: "A Where row on the confirm step."
        },
        {
          name: "notePlaceholder",
          type: "string | null",
          default: "set",
          description: "The note's placeholder. null hides the note."
        },
        {
          name: "onConfirm",
          type: "(booking: Booking) => void | Promise",
          description: "Gets start, end, duration, recurrence, timeZone and note. The button spins until it resolves, then the card shows it booked."
        },
        {
          name: "confirmLabel",
          type: "string",
          default: "\"Confirm booking\"",
          description: "The text of the button on the confirm step."
        },
        {
          name: "onCancel",
          type: "() => void",
          description: "Shows Cancel on the first step."
        },
        {
          name: "step / defaultStep / onStepChange",
          type: "\"pick\" | \"confirm\" | \"done\"",
          default: "- / \"pick\" / -",
          description: "The screen, controlled or not. Confirm shows the summary and needs a picked time (defaultTime)."
        },
        {
          name: "hourCycle",
          type: "\"12\" | \"24\"",
          default: "the locale's",
          description: "The clock."
        },
        {
          name: "locale",
          type: "string",
          default: "en-US",
          description: "Day names, times and the calendar's month. Fixed by default so the server and the browser write the same text."
        }
      ]
    }
  ],
  handles: [
    "Lays the month beside the day's times from 560px and stacks them under it, with the times in a three-column grid.",
    "Counts the open times of the picked day, says Full when there are none, and clears the picked time when the day changes.",
    "Writes the picked day, time, length and repeat rule in the footer as you choose, and waits for a time before Continue.",
    "Sums it all up on the confirm step, with the host's own clock when they are in another zone, and an optional note.",
    "Spins the confirm button while your onConfirm runs, then shows the booking with Book another.",
    "Moves focus with the steps: to the summary when it opens, back to the chosen time on Back.",
    "Keeps showing what was booked when getSlots no longer lists that time as free.",
    "Can be opened on any step, e.g. straight on the summary when someone comes back to change a booking."
  ],
  states: [
    { state: "First render", moves: "Nothing", timing: "none" },
    { state: "A time is picked", moves: "The time flies from its slot to its place in the footer; the slot is selected at once", timing: "410ms, glide" },
    { state: "Continue, Back, Confirm", moves: "The time travels on to its place on the next screen while the card settles to its new height", timing: "410ms, glide" },
    { state: "Guided: a day is picked", moves: "The weeks slide up until the day's week is the first, the card closes on it and the times open under it", timing: "410ms, glide" },
    { state: "Guided: a time is picked", moves: "The time moves up to become the booking and the other times fold away", timing: "410ms, glide" },
    { state: "Guided: confirmed", moves: "Everything folds around the booking and a check draws where the clock was", timing: "410ms, glide" },
    { state: "Reduced motion", moves: "Every screen and every fold is there at once", timing: "0ms" }
  ],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A public booking page or a dialog where someone picks a day, a free time and how long, then confirms.",
    "Recurring calls where the repeat rule and the other person's time zone matter.",
    "Guided: a phone page or a sidebar, where one question at a time is easier than a month and a list side by side."
  ],
  whenNotToUse: [
    "Showing what is already on a day: use [Day Agenda](/docs/day-agenda).",
    "A start and end with no calendar or availability: use [Time Range Card](/docs/time-range-card)."
  ]
};

export default meta;
