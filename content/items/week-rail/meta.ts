import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "week-rail",
  title: "Week Rail",
  description:
    "Seven days in a row, each with a ring for how much of it is done. Swipe or page to other weeks, press a day to choose it, and come back with Today. Looking at another week does not change the chosen day, so the page under the rail stays put until someone picks.",
  section: "Components",
  category: "Forms",
  usedFor: ["The top of a training, habit or medication log", "A day view that people page through a week at a time", "Daily goals such as water, steps or pages read"],
  examples: [
    { title: "Week Rail", controls: [], registry: ["week-rail"] },
    { title: "Water, with weeks from Sunday", controls: [], registry: ["week-rail"] },
  ],
  registry: ["week-rail"],
  props: [
    {
      rows: [
        { name: "progress", type: 'Record<"YYYY-MM-DD", number>', default: "required", description: "How much of each day is done, 0 to 1. Days left out have an empty ring." },
        { name: "value / defaultValue / onValueChange", type: "string / string / (day) => void", default: "- / today / -", description: "The chosen day." },
        { name: "min / max", type: "string", default: "none / today", description: "First and last day that can be chosen. Weeks outside cannot be paged to. Set a later max to plan ahead." },
        { name: "today", type: "string", default: "the reader's date", description: "Read after mount when left out, and again at midnight and when the reader comes back to the tab." },
        { name: "weekStartsOn", type: "0 to 6", default: "1", description: "0 is Sunday, 1 is Monday, 6 is Saturday." },
        { name: "locale", type: "string", default: '"en-US"', description: "Names of days and months." },
        { name: "describe", type: "(share, day) => string", default: '"60% done"', description: "What a day's name says after its date." },
        { name: "label / todayLabel", type: "string", default: '"Day" / "Today"', description: "Names the row of days, and the button that goes back." },
        { name: "previousLabel / nextLabel", type: "string", default: '"Previous week" / "Next week"', description: "Names of the two arrows for screen readers." },
        { name: "className", type: "string", description: "Classes for the outer box." },
      ],
    },
  ],
  handles: [
    "Counts days as dates, not as times, so no time zone or clock change moves one.",
    "Shows both months when a week straddles two.",
    "Swipes from wherever the rail is drawn, even in the middle of a glide, and settles with the speed of the hand.",
    "Turns round in right-to-left pages: the swipe, the arrows and the arrow keys.",
    "Slides in from the week next door on a far jump instead of racing through months.",
  ],
  states: [
    { state: "Swipe or page", moves: "The rail follows the hand, then springs to the week", timing: "spring, about 400ms" },
    { state: "Past the first or last week", moves: "The rail gives a little and comes back", timing: "spring" },
    { state: "Another day", moves: "The plate glides to it", timing: "glide (about 410ms)" },
    { state: "Progress", moves: "The ring fills; a full day gets a tinted middle", timing: "760ms" },
    { state: "Reduced motion", moves: "Weeks, plate and rings change at once; the rail still follows a finger", timing: "0ms" },
  ],
  worksWith: [
    { slug: "streak-calendar", title: "Streak Calendar", note: "The same days as a run, a month or a year." },
    { slug: "calendar", title: "Calendar", note: "Picking a date months away." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The days are a radio group with one tab stop. Left and Right move a day, Page Up and Page Down a week, Home and End to the ends of the week, and the rail follows. Each day is named with its full date and its progress, and today is marked as the current date.",
      ],
    },
  ],
  whenToUse: ["A page about one day, where the days near it matter too.", "Progress that adds up during a day."],
  whenNotToUse: ["A run of days as a motivation: use [Streak Calendar](/docs/streak-calendar).", "Meetings with times: use [Event Calendar](/docs/event-calendar)."],
};

export default meta;
