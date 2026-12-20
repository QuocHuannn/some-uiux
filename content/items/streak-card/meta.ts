import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "streak-card",
  title: "Streak Card",
  description:
    "A streak summary that encourages without pressure. The current run rolls its digits, a line says where today stands (done, still open, or a rest day), this week shows as rings, and the longest run, a running total and the rest days in the bank sit underneath. One press spends a rest day on today and the same button takes it back. A short guide folds open. StreakBadge is the compact version for a header or a profile.",
  section: "Blocks",
  category: "Engagement",
  variants: [{ title: "Streak badge", description: "StreakBadge: a flame, the count and the unit as a header pill or a profile tile. It lights up once the step is done and stays a quiet grey while it is open, never red." }],
  usedFor: ["The home screen of a habit, practice or learning app", "A profile or dashboard card next to the full streak calendar", "A streak counter in an app header (StreakBadge)"],
  examples: [
    { title: "Streak Card", controls: ["History", "On a run Fresh start No rest left"], registry: ["streak-card"] },
    { title: "Streak badge", controls: [], registry: ["streak-card"] },
  ],
  registry: ["streak-card"],
  props: [
    {
      title: "StreakCard",
      rows: [
        { name: "active", type: "string[]", default: "required", description: "Days with activity, as \"YYYY-MM-DD\"." },
        { name: "rest", type: "string[]", default: "[]", description: "Days a rest day covered. They keep the run going and do not add to it." },
        { name: "today", type: "string", default: "the reader's date", description: "Left out, useLocalToday supplies it after mount and rolls it over at the reader's midnight." },
        { name: "title / action", type: "string / ReactNode", default: "\"Streak\" / -", description: "The heading, and a control of your own beside it (\"Log a sketch\")." },
        { name: "total", type: "{ value, label }", description: "A running total under the week, with rolling digits." },
        { name: "freezes", type: "{ left, max, note? }", description: "Rest days in the bank, drawn as moons, with a line on how people earn more." },
        { name: "onRestToday", type: "(rest: boolean) => void", description: "Adds a Rest today button while today is open and a rest day is left. While today is a rest day the same button reads Undo rest day, so focus stays on it." },
        { name: "onDayClick / labels", type: "(day, state) => void / Partial<Record<state, string>>", description: "Passed to the week of rings (StreakCalendar)." },
        { name: "guide / guideTitle", type: "ReactNode[] | false / string", default: "three lines / \"How streaks work\"", description: "The folding guide under the card. `false` hides it." },
        { name: "children", type: "ReactNode", description: "A line of your own under the status." },
      ],
    },
    {
      title: "StreakBadge",
      rows: [
        { name: "count", type: "number", default: "required", description: "The current run." },
        { name: "unit", type: "\"day\" | \"week\" | \"month\"", default: "\"day\"", description: "What one step of the run is." },
        { name: "today", type: "\"done\" | \"open\" | \"rest\"", default: "\"done\"", description: "Done lights the flame, open keeps it grey, rest shows a moon." },
        { name: "size", type: "\"sm\" | \"md\"", default: "\"sm\"", description: "A header pill or a profile tile." },
        { name: "caption", type: "string", default: "\"day streak\"", description: "The words after the number." },
      ],
    },
  ],
  handles: [
    "The run, the week and the longest run come from the same days (streakStats from streak-calendar), so the card never disagrees with the calendar.",
    "Today never ends a run: while it is open, yesterday's run still counts, and the status reads \"still open\" rather than anything about losing.",
    "A run of zero reads as a fresh start. The longest run stays on show after a break.",
    "Rest today and Undo rest day are one button whose label swaps, so focus never drops when the state flips. The button only shows when it can do something.",
    "Today is read after mount and rolls over at the reader's midnight, so a page left open overnight shows the new day as open.",
    "StreakBadge says one phrase to screen readers (\"23-day streak, today done\") and never announces itself on load.",
  ],
  states: [
    { state: "Day logged", moves: "The flame pops in, the count and total roll, today's ring fills", timing: "180ms; 420ms" },
    { state: "Rest day used", moves: "Today's ring takes the moon, a moon in the bank empties", timing: "180ms" },
    { state: "Guide", moves: "Folds open on the glide curve; the chevron turns", timing: "410ms" },
    { state: "Reduced motion", moves: "Everything changes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "streak-calendar", title: "Streak Calendar", note: "The month or year view behind the card's week." },
    { slug: "milestone-unlocked", title: "Milestone Unlocked", note: "Mark 7, 30 or 100 days with a celebration people can dismiss in one press." },
  ],
  notes: [
    {
      title: "Rest days, not penalties",
      paragraphs: [
        "A streak should invite people back, never make a missed day feel like a debt. Bank a few rest days, say how they are earned, let people take one back, and keep the copy about what is still possible. The card's own words follow that. Keep yours in the same tone, and do not send reminders that threaten the count.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by its heading. The numbers are a description list (Longest run, the total, Rest days with \"2 of 3 left\"). The week is the calendar's one-tab-stop grid, and the guide toggle uses aria-expanded and aria-controls.",
      ],
    },
  ],
  whenToUse: ["A daily or weekly habit where a visible run helps people come back.", "A small streak counter in a header or on a profile (StreakBadge)."],
  whenNotToUse: ["A month or a year of history: use [Streak Calendar](/docs/streak-calendar).", "Work people cannot skip, such as medication, where a streak game would be out of place."],
};

export default meta;
