import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "snooze-picker",
  title: "Snooze Picker",
  description:
    "Put something off until later today, tomorrow, the weekend, next week or a date and time you pick, with each preset worked out in the reader's time zone. Times the clocks skip move forward and say so, a repeated hour takes the first, after midnight Tomorrow means this morning, and limits show on the presets they rule out.",
  section: "Components",
  category: "Forms",
  usedFor: ["Snoozing a message, ticket or task in an inbox or queue", "Reminding someone about a follow-up", "Pausing an alert or a check until a set time"],
  examples: [
    { title: "Snooze Picker", controls: ["Reader's zone", "Clock · 24-hour · 12-hour"], registry: ["snooze-picker"] },
    { title: "Pinned clock, night and limits", controls: ["Moment · 01:30 · Clocks change · Deadline"], registry: ["snooze-picker"] },
  ],
  registry: ["snooze-picker"],
  props: [
    {
      title: "SnoozePicker",
      rows: [
        { name: "value / defaultValue / onValueChange", type: "Date | null", description: "The instant to snooze until. `onValueChange(date, { preset })` names the preset, \"custom\" or \"clear\"." },
        { name: "presets", type: "SnoozePreset[]", default: "later-today, tomorrow, this-weekend, next-week", description: "Built-in ids or your own `{ id, label, resolve(now, zone) }`; a resolve that returns null hides the row." },
        { name: "times", type: "SnoozeTimes", default: "09:00, 18:00, 3 h, 22:00, 5, Sat, Mon", description: "Morning and evening times, how far Later today reaches once the evening is close, the last Later today, the hour the night ends, the weekend day and the week start." },
        { name: "timeZone", type: "string", default: "the reader's zone", description: "IANA zone the presets and the picked time are in. The reader's zone is read after mount." },
        { name: "min / max", type: "Date", description: "Earliest and latest snooze. Presets outside stay visible and say Too soon or Too late; the custom view explains." },
        { name: "now", type: "number | Date", description: "Pins the clock for demos and tests. Default: the real time, refreshed on the minute." },
        { name: "hourCycle / locale", type: "12 | 24 / string", description: "Clock and the language of weekday and month names." },
        { name: "clearable", type: "boolean", default: "true", description: "Adds Don't snooze when something is snoozed." },
        { name: "minuteStep", type: "number", default: "15", description: "Arrow-key step of the custom time." },
        { name: "announce", type: "boolean", default: "true", description: "Speak the result after a pick. Turn off when many pickers share a page." },
        { name: "size / align / disabled / id / name / aria-*", type: "…", description: "Trigger size, panel alignment and form wiring; `name` submits the instant as ISO 8601." },
        { name: "messages", type: "Partial<SnoozeMessages>", description: "Every visible and spoken string." },
      ],
    },
    { title: "Pure helpers", rows: [{ name: "resolveSnoozes / snoozeWhen / snoozeProblem / instantOf", type: "functions", description: "Work out the presets, word an instant relative to now, and check a picked time, without the UI (for a server that schedules the wake-up)." }] },
  ],
  handles: [
    "Presets are worked out in the reader's zone (or `timeZone`): a date is added as a calendar date, so Tomorrow 09:00 is still 09:00 when the clocks change overnight.",
    "Later today is the evening time while it is at least an hour away, then three hours ahead rounded up to the half hour, and is not offered late in the evening.",
    "Until 05:00 the night belongs to the day before: Tomorrow becomes This morning, and Next week on a Sunday night is this morning too.",
    "Two presets that land on the same minute show once (on a Sunday, Next week is Tomorrow).",
    "A time the clocks skip moves forward by the gap and the custom view says so; a time that happens twice takes the first and says so.",
    "Presets are frozen while the panel is open, so a row never changes or disappears under the pointer.",
    "Arrow keys, Home and End move through the rows; Pick date and time opens a calendar and a time field with focus on Back, and Back or Cancel returns focus to that row. Escape closes and returns focus to the button.",
    "Save stays focusable when the time has passed or breaks a limit; the reason is read out with it.",
  ],
  states: [
    { state: "Panel", moves: "Grows out of the button from a click, fades in from the keyboard", timing: "spring (keyboard: 120ms fade)" },
    { state: "Pick", moves: "The button shows the new time and it is announced once", timing: "none" },
  ],
  worksWith: [
    { slug: "time-picker", title: "Time Picker", note: "The time field in the custom view." },
    { slug: "timezone-picker", title: "Timezone Picker", note: "Let readers set the zone the snooze is worked out in." },
    { slug: "calendar", title: "Calendar", note: "The month grid in the custom view." },
  ],
  notes: [
    { title: "Store the instant", paragraphs: ["The value is an instant (a Date). Store it as UTC and wake the item up on the server at that instant; the zone only decides which instant a preset means."] },
    { title: "Before the page is ready", paragraphs: ["The clock and the reader's zone are read after mount, so the server renders the button without a relative time and nothing shifts when the page hydrates."] },
  ],
  whenToUse: ["Putting one item off until a time that is easy to say: later today, tomorrow, next week."],
  whenNotToUse: ["A repeating reminder: use [Recurrence Editor](/docs/recurrence-editor).", "A date and time for an event or a deadline: use [Date Picker](/docs/date-picker) with time."],
};

export default meta;
