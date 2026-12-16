import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "booking-pill",
  title: "Booking Pill",
  description:
    "A whole reservation in one floating pill. Press it and it reshapes for each step: how many people, a strip of days you drag or step through, a grid of start times with the taken ones struck out, a ticket to check and confirm, and a booked line. The outline glides between the sizes while each step's content slides in from the side it came from, and Escape walks back. Availability and booking are your functions.",
  section: "Blocks",
  category: "Workspace",
  usedFor: ["A court, class or venue page whose only real action is a booking", "A sticky booking bar at the foot of a listing on a phone", "Any short slot booking with a party size, a day and a start time"],
  examples: [{ title: "Booking Pill", controls: ["Booking", "Goes through Court taken", "Step", "Last booking"], registry: ["booking-pill", "segmented-control"] }],
  registry: ["booking-pill"],
  props: [
    {
      rows: [
        { name: "venue / venueLine", type: "string", description: "The ticket's first and second lines (name, then address or room)." },
        { name: "firstDay", type: "string", description: "The ISO day the strip opens on (\"2027-05-03\"). Read it from your data, not the clock, so the server and the browser render the same days." },
        { name: "days", type: "number", default: "14", description: "How many days the strip offers." },
        { name: "times", type: "string[]", default: "10:00 to 21:00 hourly", description: "Start times as 24-hour \"HH:MM\" strings, in order; the grid shows four per row." },
        { name: "isOpen", type: "(slot: { day; time; party }) => boolean", description: "Open or taken, per slot. Taken times are struck out and skipped by the arrow keys; a day with nothing open is struck out on the strip and cannot go on." },
        { name: "preferredTime", type: "string", default: "\"19:00\"", description: "Picked first if it is open that day, otherwise the open time closest to it. A time you picked earlier is kept while it stays open." },
        { name: "minParty / maxParty / defaultParty", type: "number", default: "1 / 10 / 2", description: "Bounds and start of the party stepper." },
        { name: "partyNoun", type: "[one: string, many: string]", default: "[\"person\", \"people\"]", description: "The word after the count, singular and plural." },
        { name: "onConfirm", type: "(booking: { day; time; party }) => Promise<void> | void", description: "Makes the booking. When it resolves the done line shows; a rejection keeps the ticket with the error's message and a Try again button. Without it, a short wait stands in." },
        { name: "onStepChange", type: "(step: \"closed\" | \"party\" | \"day\" | \"time\" | \"ticket\" | \"done\") => void", description: "Every step change; use it to dim the rest of the page during a booking, say." },
        { name: "hourCycle / locale", type: "12 | 24 / string", default: "locale's clock / \"en-US\"", description: "How times and days are shown. Data stays ISO dates and \"HH:MM\"." },
        { name: "label", type: "string", default: "\"Reserve a slot\"", description: "Text of the closed pill and the group's name." },
      ],
    },
  ],
  handles: [
    "Each step's face is measured and the outline glides from the old size to the new one with a clip, anchored at the bottom centre, so the pill grows upward from where it sits; nothing is laid out twice",
    "Focus lands on each step's main control (Next, the day strip, the chosen time, Confirm, Done) and back on the pill when it closes; the party buttons hand focus to each other when one hits its limit",
    "The day strip follows a drag one to one, stretches past its ends, glides a flick to a day and keeps vertical page scroll on touch; the centred day is the chosen one",
    "Changing the party re-checks every day and time, so a time that no longer fits is replaced by the closest open one",
    "A failed booking keeps the ticket open with the message in an alert and the button saying Try again; the outline follows the extra line",
  ],
  states: [
    { state: "Step change", moves: "Outline glides to the new size; content slides in from the side it came from", timing: "410ms spring / 260ms" },
    { state: "Party count", moves: "Digits roll", timing: "travel" },
    { state: "Day strip", moves: "Follows the hand, glides to a day on release", timing: "spring" },
    { state: "Confirming", moves: "Spinner and sweep on the button", timing: "until settled" },
    { state: "Reduced motion", moves: "Outline and strip jump; content fades in", timing: "160ms" },
  ],
  worksWith: [
    { slug: "booking-card", title: "Booking Card", note: "A full calendar card when the booking needs a duration, a repeat or a note." },
    { slug: "time-slots", title: "Time Slots", note: "Free slots listed from a calendar." },
    { slug: "date-reel", title: "Date Reel", note: "Any moment on turning reels rather than a few open slots." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The pill is a named group. The day strip is a slider whose value reads the full day (and says when it is fully booked); arrows move a day, Page Up and Page Down a week, Home and End the ends, Enter goes on. Start times are a radiogroup with one tab stop; arrows move to the next open time (Up and Down by a row), Home and End to the first and last open one, and taken times carry aria-disabled.",
        "Every round button has a name (Close, Fewer players, More players, Next, Back to days, Change start time). Each step is announced in a polite status line, the booked result too, and a failed booking is an alert. Escape goes back a step from anywhere inside.",
      ],
    },
  ],
  whenToUse: ["Booking is the single action on the page and has three small choices: party, day, start time.", "A phone layout where a full calendar would push everything else away."],
  whenNotToUse: ["The booking needs a duration, a repeat, notes or a time zone: use [Booking Card](/docs/booking-card).", "A form with several other fields: put [Date Picker](/docs/date-picker) and [Time Picker](/docs/time-picker) in that form instead."],
};

export default meta;
