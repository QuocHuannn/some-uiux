import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ring-planner",
  title: "Ring Planner",
  description:
    "A day planner in a ring binder: the hours on the left page, a list on the right. Turn the day by hand, by key or by its tab, and the leaf bends over the rings; it can be caught halfway and sent back. Write, tick and move entries right on the paper. A phone shows one page.",
  section: "Components",
  category: "Data display",
  usedFor: ["The day of one person: appointments beside a short list", "A home page people open every morning", "The plan of a course, a retreat or a festival, to read day by day"],
  examples: [
    { title: "Ring Planner", controls: [], registry: ["ring-planner"] },
    { title: "Saved outside, with its last change", controls: [], registry: ["ring-planner"] },
    { title: "A programme to read", controls: [], registry: ["ring-planner"] },
  ],
  registry: ["ring-planner"],
  props: [
    {
      title: "RingPlanner",
      rows: [
        { name: "value / defaultValue", type: "PlannerBook", default: "an empty book", description: "Entries by date: { \"2027-01-12\": [{ id, text, time?, done? }] }. With a `time` an entry is on that line of the plan, without one it is on the list." },
        { name: "onChange", type: "(book, change) => void", description: "The whole book after a change, and the change: { type, date, to, entry }, where type is add, edit, tick, move or remove." },
        { name: "date / defaultDate", type: "string", default: "today", description: 'The day it is open at, "2027-01-12". Without either, today is read after mount and the pages are blank until then.' },
        { name: "onDateChange", type: "(date) => void", description: "The day was turned." },
        { name: "today / timeZone", type: "string / string", default: "the device's", description: "The day marked as today, or whose today it is." },
        { name: "min / max", type: "string / string", default: "none", description: "The first and the last day one can turn to." },
        { name: "start / end / step", type: "string / string / number", default: '"08:00" / "18:00" / 30', description: "The hours on the page and the minutes from line to line. An entry outside them makes its day longer." },
        { name: "weekStart", type: "number", default: "1", description: "The first tab. 0 is Sunday." },
        { name: "readOnly", type: "boolean", default: "false", description: "Pages turn, nothing can be written." },
        { name: "locale / messages / className", type: "string / Partial<PlannerMessages> / string", default: '"en-US"', description: "The language of dates and times, every word, and classes. `--su-planner-cover` and `--su-planner-ink` set the colours of the cover and of ticks and marks." },
      ],
    },
  ],
  handles: [
    "The date changes at once and the leaf follows, so quick turns never lose a day.",
    "A leaf in the air can be caught, dragged back or overtaken by the next one.",
    "A jump to a far day turns three leaves, not one for every day.",
    "Days of different lengths: the binder grows while the leaf of a longer day lifts, and closes up once the leaf lies. Nothing on a page is cut on the way.",
    "An entry can be dragged to another line, to the list, within the list, or onto a tab for another day.",
    "Writing on a line that is left is kept, also when the page is turned from outside; Escape gives it back as it was. An entry left empty is deleted.",
    "Two entries at the same time stand below each other, and one at 9:10 stands on the 9:00 line with its time.",
    "Escape, a lost pointer or leaving the window puts back what is being dragged.",
    "A `date` or `value` you do not change stays as it is on the page.",
  ],
  states: [
    { state: "Turned", moves: "The leaf lifts from its free edge, bends over the rings and lies down, with its shadow on both pages", timing: "about 0.8s, on a spring" },
    { state: "In the hand", moves: "The place that is held stays under the pointer, and the paper twists a little with the height of the hand", timing: "follows the hand" },
    { state: "Ticked", moves: "The mark fills and a line is drawn through the words", timing: "300ms" },
    { state: "Reduced motion", moves: "The other day is simply there", timing: "none" },
  ],
  worksWith: [
    { slug: "day-agenda", title: "Day Agenda", note: "Events with a length, a room and people." },
    { slug: "tear-off-calendar", title: "Tear-off Calendar", note: "One line a day, and nothing to fill in." },
  ],
  notes: [
    { title: "Keyboard", paragraphs: ["Page Up and Page Down turn the day from anywhere in the planner. The empty lines of the plan are one tab stop: arrow keys go from line to line and Enter writes. On an entry Enter changes it, Alt with an arrow key moves it, Delete removes it, and its menu has all of these too."] },
    { title: "Touch", paragraphs: ["A finger that goes sideways turns the page, one that goes up or down scrolls. Entries are carried by the dots at their end."] },
    { title: "Languages from right to left", paragraphs: ["On a right-to-left page the binder is bound on the other side: the first page is on the right, the next day comes from the left by hand and by button, and the tabs stand at the left edge. It follows the nearest `dir`, also when that changes. Every entry, date and time runs its own way, so an English name on an Arabic page reads as it should."] },
  ],
  whenToUse: ["One person's day, with a handful of entries.", "The feeling of a page matters more than a dense week."],
  whenNotToUse: ["Meetings with a length, rooms or guests: use [Day Agenda](/docs/day-agenda) or [Event Calendar](/docs/event-calendar).", "Turning the pages of a document: use [Page Curl](/docs/page-curl)."],
};

export default meta;
