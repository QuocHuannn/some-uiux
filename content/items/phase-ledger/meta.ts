import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "phase-ledger",
  title: "Phase Ledger",
  description:
    "Time in phases: sleep, a driver's shift, a machine's day. The day view lays every block along the hours in its own lane. Switch to the week or the month and those blocks drop into one bar while the other days rise beside it; press a bar and that day comes apart again.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: ["Sleep stages in a health app", "Shifts and rounds: driving, stops, loading, breaks", "Machine or agent time: running, waiting, stopped"],
  examples: [
    { title: "Phase Ledger", controls: [], registry: ["phase-ledger"] },
    { title: "A delivery van", controls: [], registry: ["phase-ledger"] },
  ],
  registry: ["phase-ledger"],
  props: [
    {
      rows: [
        { name: "phases", type: "{ id, label, color?, counted? }[]", default: "required", description: "Top lane first. counted: false leaves a phase out of the total, such as a break." },
        { name: "days", type: "{ date, blocks: { phase, start, end }[] }[]", default: "required", description: "Minutes from the midnight that starts the date. Below 0 is the evening before, above 1440 the morning after." },
        { name: "title / totalLabel", type: "string", default: '"Phases" / "Total"', description: "Heading, and what the counted phases add up to: Asleep, On duty." },
        { name: "view / defaultView / onViewChange", type: '"day" | "week" | "month"', default: '- / "day" / -', description: "What the plot shows." },
        { name: "date / defaultDate / onDateChange", type: "string", default: "- / the last day / -", description: "The day in view, or a day of the week or month in view." },
        { name: "viewLabels", type: "{ day?, week?, month? }", default: "Day, Week, Month", description: "Words on the switch." },
        { name: "labels", type: "Partial<PhaseLedgerLabels>", default: "English", description: "Every other word for another language: lengths of time, the line about the average, the empty day, the arrows." },
        { name: "weekStartsOn / locale / hour12", type: "0 to 6 / string / boolean", default: '1 / "en-US" / false', description: "First day of the week (0 is Sunday, 6 is Saturday), names of days and months, and the clock." },
        { name: "className", type: "string", description: "Classes for the card." },
      ],
    },
  ],
  handles: [
    "Uses one clock and one scale for all the data, so two weeks can be compared by eye.",
    "Averages over days that have data and says how many there are.",
    "Rounds the phases together, so they add up to the total to the minute.",
    "Shows a day with nothing recorded as empty, not as zero.",
    "Reads the nearest block to the pointer, so a three-minute one can still be reached with a finger.",
    "Turns round halfway: blocks go from where they are when the view changes again.",
  ],
  states: [
    { state: "Day to week or month", moves: "The day's blocks drop into its bar; other days rise, nearest first", timing: "520ms, 240ms spread" },
    { state: "Press a bar", moves: "It comes apart into its lanes; the others sink", timing: "520ms" },
    { state: "Previous, next", moves: "Blocks and bars change size in place", timing: "520ms" },
    { state: "Point at a block or a day", moves: "The others fade and the headline reads it out", timing: "instant" },
    { state: "Reduced motion", moves: "The new view at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "agent-timeline", title: "Agent Timeline", note: "Several workers on one clock, with handoffs." },
    { slug: "punch-card", title: "Punch Card", note: "When things happen, by weekday and hour." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The plot is a grid with one tab stop. Left and Right move between blocks or days, Home and End go to the ends, and Enter on a day opens it and moves the focus to its first block. Every block is named with its phase, times and length, every day with its total and each phase.",
      ],
    },
  ],
  whenToUse: ["Time falls into a few named phases, and both the order in one day and the totals over many matter."],
  whenNotToUse: ["Meetings and bookings: use [Event Calendar](/docs/event-calendar).", "A single status for each day: use [Uptime Bar](/docs/uptime-bar)."],
};

export default meta;
