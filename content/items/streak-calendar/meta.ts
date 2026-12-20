import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "streak-calendar",
  title: "Streak Calendar",
  description:
    "A streak shown kindly: this week as rings, a month grid you can page, or a year of small squares. Active days fill with your accent, rest days keep a run going with a moon, missed days stay a quiet grey (never red), and today reads as still open rather than failed. A summary rolls the current and longest streak, a day logged now pops in, and one tab stop with the arrow keys reads every day by date and state.",
  section: "Blocks",
  category: "Engagement",
  usedFor: [
    "Practice, learning and habit apps that show daily consistency",
    "A profile or dashboard card with a year of activity",
    "Weekly check-ins where a rest day should not cost the run",
  ],
  examples: [{ title: "Streak Calendar", controls: ["View", "Week Month Year", "History", "Steady Starting over"], registry: ["streak-calendar"] }],
  registry: ["streak-calendar"],
  props: [
    {
      title: "StreakCalendar",
      rows: [
        { name: "active", type: "string[]", default: "required", description: "Days with activity, as \"YYYY-MM-DD\"." },
        { name: "rest", type: "string[]", default: "[]", description: "Days a rest day (a freeze) covered: they keep a run going without adding to it." },
        { name: "view", type: "\"week\" | \"month\" | \"year\"", default: "\"week\"", description: "This week as rings, a month grid with paging, or the last 53 weeks." },
        { name: "today", type: "string", default: "the reader's date", description: "Left out, useLocalToday supplies it: read after mount so the server render matches, then again at the reader's midnight and when the tab comes back." },
        { name: "month / onMonthChange", type: "string / (month) => void", default: "today's month", description: "The month in month view as \"YYYY-MM\", controlled or not." },
        { name: "weekStartsOn", type: "0 | 1", default: "1", description: "Sunday or Monday." },
        { name: "onDayClick", type: "(day, state) => void", description: "A press, Enter or Space on a past day or today. Future days do nothing." },
        { name: "summary", type: "boolean", default: "true", description: "The current streak (rolling digits) and the longest above the days." },
        { name: "labels", type: "Partial<Record<state, string>>", description: "Words for active, rest, open, missed and future, used in cell names and the readout (\"practised\")." },
        { name: "label", type: "string", default: "\"Streak calendar\"", description: "Names the grid." },
        { name: "children", type: "ReactNode", description: "A line under the summary, such as a word of encouragement." },
      ],
    },
    {
      title: "useLocalToday(enabled?)",
      rows: [{ name: "returns", type: "string | null", description: "Today as \"YYYY-MM-DD\" in the reader's own time zone: null on the server and the first render, then the date, updated at each local midnight (daylight-saving nights included) and when the tab becomes visible again. Use it for the data you pass in too, so a page left open overnight logs the right day." }],
    },
    {
      title: "streakStats(active, rest, today)",
      rows: [{ name: "returns", type: "{ current, longest, doneToday }", description: "The run that reaches today (or yesterday, while today is open), the longest run, and whether today is done. Rest days bridge runs without counting." }],
    },
  ],
  handles: [
    "No shame: missed days are a neutral grey with no cross or red, today without activity is a dashed ring that reads as open, and a run of zero is shown as a fresh start.",
    "Today never breaks a streak: until it has activity, the run that ended yesterday still counts as current.",
    "Rest days keep a run going without inflating the count, and say so in their name (\"rest day, streak kept\").",
    "Dates are worked out on UTC day keys, so daylight saving never skips or repeats a day; today is read after mount and rolls over at the reader's midnight.",
    "One tab stop: arrows move a day or a week (in the year view up and down move a day, left and right a week), Home and End jump to the row's ends, Page Up and Page Down change month; in month view the arrows cross into the next or previous month, in week view they stop at the week's ends.",
    "Pointing at or focusing a day shows its date and state on the readout line; every cell is named with both.",
    "The year view's 53 columns shrink to fit, so a phone never scrolls sideways.",
  ],
  states: [
    { state: "Day logged", moves: "The day pops in from 85% on the spring curve; the streak's changed digits roll", timing: "180ms; 420ms" },
    { state: "Today open", moves: "A dashed ring, no fill", timing: "—" },
    { state: "Rest day", moves: "A soft sky tint with a moon", timing: "—" },
    { state: "Reduced motion", moves: "Days and digits change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "milestone-unlocked", title: "Milestone Unlocked", note: "Mark a streak milestone (7, 30, 100 days) with a dismissible celebration." },
    { slug: "heatmap", title: "Heatmap", note: "For values per cell (minutes, counts) instead of done or not done." },
  ],
  notes: [
    {
      title: "Designing a streak that does not pressure",
      paragraphs: [
        "A streak is a nudge, so it should never feel like a debt. Offer rest days, keep the longest run on show after a break, never colour a miss red, and keep reminders out of the calendar itself. The component's own copy follows that; keep your words in labels and children in the same tone.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: ["The days are an ARIA grid with rows and gridcells and one tab stop. Each cell is named with its full date, \"today\" where it applies, and its state; the month name is a polite live region when you page. The summary and readout are visible copies of the same facts."],
    },
  ],
  whenToUse: ["Daily or weekly habits where seeing consistency helps people come back.", "A year-at-a-glance activity record on a profile."],
  whenNotToUse: ["Values with a size (minutes, sales): use [Heatmap](/docs/heatmap).", "Scheduling: use [Calendar](/docs/calendar) or [Event Calendar](/docs/event-calendar)."],
};

export default meta;
