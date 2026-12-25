import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "tear-off-calendar",
  title: "Tear-off Calendar",
  description:
    "A paper block calendar on the wall, one leaf a day. Pull the leaf down or press the button: it opens from the side you hold, rips off the glue, swings from your hand and falls, and tomorrow is underneath. Put a leaf back, write a line of your own on any day, and add the Vietnamese lunar date.",
  section: "Components",
  category: "Effects",
  usedFor: ["A line for the day on a home page or an intranet", "Counting down to an opening, a sale or a holiday", "The lịch bloc of a Vietnamese house, with its lunar dates"],
  examples: [
    { title: "Tear-off Calendar", controls: [], registry: ["tear-off-calendar"] },
    { title: "Lịch bloc with lunar dates", controls: [], registry: ["tear-off-calendar"] },
    { title: "Counting down to opening day", controls: [], registry: ["tear-off-calendar"] },
  ],
  registry: ["tear-off-calendar"],
  props: [
    {
      title: "TearOffCalendar",
      rows: [
        { name: "defaultDate", type: "string", default: "today", description: 'The leaf to start with, "2027-02-14". Today is read after mount, and until then the leaf is blank.' },
        { name: "date / onDateChange", type: "string / (date) => void", description: "Keep the leaf yourself, for example to remember what somebody has torn off." },
        { name: "notes", type: "Record<string, ReactNode | DayNote> | (date) => ReactNode | DayNote", description: "A line per day, by date or worked out. { text, holiday: true } prints the number in red as well." },
        { name: "min / max / end", type: "string / string / ReactNode", default: "none", description: "The first and last leaf, and what the cardboard says after the last one." },
        { name: "redDays", type: "number[]", default: "[0]", description: "Weekdays in red. 0 is Sunday." },
        { name: "lunar", type: "boolean", default: "false", description: "The Vietnamese lunar date and the names of the day, month and year." },
        { name: "timeZone / locale", type: "string / string", default: 'the device / "en-US"', description: "Whose today it is, and the language of the months and weekdays." },
        { name: "width / messages / className", type: "number / Partial<TearOffMessages> / string", default: "260", description: "Width of a leaf in px, never wider than its parent; every word." },
      ],
    },
    {
      title: "Helpers",
      rows: [
        { name: "lunarDate / canChi", type: "functions in lunar.ts", description: "The Vietnamese lunar date of an ISO date, and its names in the cycle of sixty." },
        { name: "shiftDay / dayNumber / todayIn", type: "functions in tear-off-calendar-utils.ts", description: "Days as ISO dates, for countdowns." },
      ],
    },
  ],
  handles: [
    "A leaf pulled too little swings back. One pulled off falls with the speed the hand gave it, and a short sharp tug is enough.",
    "The day changes when the leaf is off, not when the animation ends, so quick presses never lose a day.",
    "Left up for a few days, the leaf says how far behind it is. Today takes the leaves off one after the other.",
    "Midnight passes: the old leaf stays, as on a wall, and Today becomes active.",
    "A falling leaf is drawn against the window: it is never cut off by its card and never makes the page longer.",
    "The end of the block shows its cardboard, and leaves can be put back from there.",
    "The block gets thinner through the year.",
    "A long line stops after three rows. Leap months, and leap years, are right.",
  ],
  states: [
    { state: "Pulled", moves: "Opens from the side it is held at and hangs on the other corner", timing: "follows the hand" },
    { state: "Torn off", moves: "Swings from the hand, then falls and sways, and fades", timing: "up to 1.5s; the next leaf is there at once" },
    { state: "Put back", moves: "Comes up from below and settles", timing: "420ms" },
    { state: "Reduced motion", moves: "The next leaf is simply there", timing: "none" },
  ],
  worksWith: [
    { slug: "calendar", title: "Calendar", note: "When a date has to be picked." },
    { slug: "countdown", title: "Countdown", note: "Hours and minutes until something." },
  ],
  notes: [
    { title: "Lunar dates", paragraphs: ["Worked out in the browser for the meridian of Hanoi, so a few new moons fall a day away from calendars made for Beijing. No table and no request."] },
    { title: "Touch", paragraphs: ["A finger that pulls down on the leaf tears it. One that goes up scrolls the page, as it does everywhere else."] },
  ],
  whenToUse: ["The day itself is the message, and one line a day is enough.", "A small ritual on a page people open every morning."],
  whenNotToUse: [
    "Picking a date in a form: use [Date Reel](/docs/date-reel) or [Calendar](/docs/calendar).",
    "Showing a month of events: use [Event Calendar](/docs/event-calendar).",
    "Turning pages of a document: use [Page Curl](/docs/page-curl).",
  ],
};

export default meta;
