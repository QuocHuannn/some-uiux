import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "named-timers",
  title: "Named Timers",
  description:
    "Several timers at once, each with a name, so the one that rings says what it is about. Pause, add a minute, take a removed one back. They are kept as the moment they end, so a reload, a closed tab or a sleeping phone does not make them late.",
  section: "Blocks",
  category: "Data display",
  usedFor: ["Several things on the go at home", "Chairs, tables or machines that each have their time", "Exercises with a hold"],
  examples: [
    { title: "Named Timers", controls: [], registry: ["named-timers"] },
    { title: "Three chairs", controls: [], registry: ["named-timers"] },
    { title: "Stretches after a run", controls: [], registry: ["named-timers"] },
  ],
  registry: ["named-timers"],
  props: [
    {
      title: "NamedTimers",
      rows: [
        { name: "title / empty", type: "ReactNode / ReactNode", default: "\"Timers\" / a line", description: "The heading, and what is said when nothing runs." },
        { name: "presets", type: "{ label, minutes }[]", default: "Three", description: "Timers to start with one press. 0.5 is thirty seconds." },
        { name: "defaultTimers", type: "{ label, minutes, gone? }[]", default: "[]", description: "Running at the first visit, with gone minutes behind them. What was kept wins." },
        { name: "storageKey", type: "string | null", default: "\"su:timers\"", description: "Where they are kept in localStorage. Give every list its own. null keeps nothing." },
        { name: "sound", type: "boolean", default: "true", description: "A bell while one is done, for two minutes at most." },
        { name: "onDone", type: "(timer) => void", description: "Called when one runs out while the page is open." },
        { name: "extra", type: "number", default: "1", description: "Minutes that the + button adds." },
        { name: "namePlaceholder", type: "string", default: "\"What is it for?\"", description: "In the name field." },
        { name: "headingLevel / className", type: "2 | 3 | 4 / string", default: "3 / -", description: "The level of the title, and classes for the card." },
      ],
    },
  ],
  handles: [
    "A timer is the moment it ends, not a count, so a reload, a closed tab or a sleeping phone does not make it late.",
    "The same list is in every tab, and turning one off in one tab turns it off in all.",
    "One that is done says how long ago. Turn off stops the bell and keeps the line, so you can start it again.",
    "A removed timer can be taken back, with the time it has lost by then.",
    "When the browser won't let the page ring or remember, it says so.",
  ],
  states: [
    { state: "Running", moves: "The tint of the row shrinks with the time that is left", timing: "250ms a tick" },
    { state: "Done", moves: "The row is outlined and its bell rings", timing: "until turned off" },
    { state: "Paused", moves: "The tint stands still and the time is grey", timing: "0ms" },
    { state: "Reduced motion", moves: "The tint goes in steps", timing: "0ms" },
  ],
  worksWith: [
    { slug: "countdown", title: "Countdown", note: "One moment everybody waits for, large." },
    { slug: "digital-clock", title: "Digital Clock", note: "The time itself." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["Every button has the timer's name in its label, and the one button for Pause, Turn off and Again stays in place, so the focus is kept when a timer runs out under it. A done timer is an alert. Removing one moves the focus to Take it back."] },
    { title: "Sound", paragraphs: ["Browsers let a page ring only after somebody has pressed something in it. In a tab in the background they may run it once a minute, so the bell can be up to a minute late there; the time on show is right."] },
  ],
  whenToUse: ["More than one thing is timed at once.", "The page may be closed in between."],
  whenNotToUse: ["One moment that everybody shares: use [Countdown](/docs/countdown).", "An alarm that has to ring with the page closed: that takes a notification from your server."],
};

export default meta;
