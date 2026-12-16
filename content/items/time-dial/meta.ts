import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "time-dial",
  title: "Time Dial",
  description:
    "Find a time that works across cities by turning one 24-hour dial. The home city's knob rides the outer track, every other city rides its own inner track at its local time, and a shaded arc on each track marks working hours, so a filled dot means that city is at work. Rows beside the dial give each city's time, offset and day; Best time jumps to the next moment with the most cities at work.",
  section: "Components",
  category: "Forms",
  usedFor: ["Picking a release window or an on-call handover across offices", "Planning a call with people in two to five cities", "Showing at a glance who is at work at a given moment"],
  examples: [{ title: "Time Dial", controls: ["Clock", "12-hour 24-hour", "Stored value"], registry: ["time-dial", "segmented-control"] }],
  registry: ["time-dial"],
  props: [
    {
      rows: [
        { name: "cities", type: "{ id: string; name: string; code: string; utcOffset: number }[]", description: "Between two and five cities. utcOffset counts minutes east of UTC for the date being planned; daylight saving is up to you, since the dial looks nothing up. code labels the city's dot." },
        { name: "value / defaultValue", type: "number", default: "0", description: "The moment in UTC minutes from midnight of the reference day. Turning past midnight keeps counting, so values below 0 or above 1439 are the days around it." },
        { name: "onValueChange", type: "(value: number) => void", description: "Called once the knob settles on a step after a drag, a tap, a key or a button." },
        { name: "homeId / defaultHomeId / onHomeChange", type: "string", default: "first city", description: "The city the knob and the centre read in. Pressing a row makes it home." },
        { name: "step", type: "5 | 10 | 15 | 30", default: "15", description: "Minutes between resting points for keys, taps and releases." },
        { name: "workingHours", type: "[start: number, end: number]", default: "[540, 1050]", description: "The working day on each city's own clock as [start, end] minutes after 00:00 (9:00 to 17:30 by default), drawn as an arc on every track. A night shift that wraps past 00:00 works too." },
        { name: "weekday", type: "number", default: "2", description: "The UTC weekday that minute 0 falls on, Sunday 0 through Saturday 6; the centre names the home city's weekday from it." },
        { name: "hourCycle", type: "12 | 24", default: "the locale's clock", description: "12 adds AM and PM; 24 counts hours from 00 to 23." },
        { name: "labels", type: "TimeDialLabels", description: "Words for other languages: home city, earlier and later, the day badges, working and off, the summary, the two buttons and the keyboard help." },
        { name: "label", type: "string", default: "\"Time\"", description: "Accessible name of the dial and the section." },
      ],
    },
  ],
  handles: [
    "The dial adds up every turn: dragging round past midnight carries the moment into the next day (or back into the one before), and the rows show Next day or Day before where a city's date differs from home",
    "While dragged, the knob leans toward the nearest step; on release a flick coasts on and settles on a step, and a tap on the face sends the knob there the short way round",
    "Best time looks across the next 24 hours for the first step with the most cities at work and turns there; it is disabled when you are already on such a step",
    "Best time and Reset hand keyboard focus to the dial when they become disabled under it",
    "Each city's dot fills when its local time is inside working hours, on the dial and in the row (working / off), so the two never disagree",
  ],
  states: [
    { state: "Drag", moves: "Knob and dots follow the hand with soft steps; the centre time rolls digit by digit", timing: "per frame" },
    { state: "Release / key / button", moves: "Knob springs to the step", timing: "spring" },
    { state: "Home changed", moves: "The knob jumps to the new home city's track position; centre and rows recompute", timing: "instant" },
    { state: "Reduced motion", moves: "Keys, taps and buttons land at once; digits swap without rolling", timing: "instant" },
  ],
  worksWith: [
    { slug: "time-picker", title: "Time Picker", note: "One local time, typed or picked." },
    { slug: "flow-find-a-time-across-zones", title: "Find a time across zones", note: "The full scheduling flow, with invites." },
    { slug: "date-reel", title: "Date Reel", note: "Picking the day before the hour." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The dial is a focusable slider named by label, with the home city's minutes as its value and a spoken summary such as \"10:30 AM in Hanoi, Thursday. Working now: Hanoi and Auckland.\" Arrow Right and Up move a step later, Arrow Left and Down a step earlier, Page Up and Page Down an hour, Home and End the first and last step of the home city's day; the key help is linked with aria-describedby.",
        "The drawn face and the centre readout are hidden from screen readers. City rows are toggle buttons (aria-pressed marks home). After your own change, a polite status line says the new moment once the knob settles.",
      ],
    },
  ],
  whenToUse: ["Choosing one moment for people in a few cities, where seeing who is at work matters more than the exact minute.", "A shared view for distributed teams to plan releases, calls or handovers."],
  whenNotToUse: ["Only one place matters: [Time Picker](/docs/time-picker) is simpler.", "Booking against real calendars and free slots: use [Find a time across zones](/docs/flow-find-a-time-across-zones)."],
};

export default meta;
