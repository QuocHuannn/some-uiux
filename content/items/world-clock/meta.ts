import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "world-clock",
  title: "World Clock",
  description:
    "Cities on one page: the time there, day or night, how far ahead or behind you, and whether it is already tomorrow. Drag one line across all of them to see another hour, with the working hours everyone shares marked on it. Add and remove cities, 12 or 24 hours.",
  section: "Components",
  category: "Data display",
  usedFor: ["When can we call: a team spread over several countries", "Support hours and handovers", "Family and friends abroad"],
  examples: [
    { title: "World Clock", controls: [], registry: ["world-clock"] },
    { title: "The weeks clocks change", controls: ["Day in March 2027", "8th 17th 28th 30th"], registry: ["world-clock"] },
    { title: "Odd hours and far sides", controls: [], registry: ["world-clock"] },
    { title: "Start with none", controls: [], registry: ["world-clock"] },
  ],
  registry: ["world-clock"],
  props: [
    {
      title: "WorldClock",
      rows: [
        { name: "defaultCities", type: "WorldCity[]", default: "none", description: "{ timeZone, name?, note?, lat?, lng?, work?, workDays? }. With lat and lng, day and night follow the sun; without, it is day from 06:00 to 18:00." },
        { name: "cities / onCitiesChange", type: "WorldCity[] / (cities) => void", description: "Keep the list yourself, for example in the person’s settings." },
        { name: "editable", type: "boolean", default: "true", description: "False takes Add and Remove away." },
        { name: "home", type: "string", default: "the device’s zone", description: "Whose day is on the line. A city of the list in the same zone stands for it." },
        { name: "workHours / workDays", type: "[string, string] / number[]", default: '["09:00", "17:00"] / Monday to Friday', description: "For cities that do not name their own. An end before the start is a night shift. 0 is Sunday." },
        { name: "hourCycle / onHourCycleChange", type: "12 | 24 / (cycle) => void", default: "from the locale", description: "Set it to keep the choice yourself." },
        { name: "step", type: "number", default: "15", description: "What the line snaps to, in minutes." },
        { name: "onTimeChange", type: "(at: Date | null) => void", description: "The moment under the line; null when it is back at now." },
        { name: "now / locale / label / messages / className", type: "Date / string / string / Partial<WorldClockMessages> / string", description: "A fixed moment for a preview, how times read, and every word in it." },
      ],
    },
    {
      title: "Helpers in world-clock-utils.ts",
      rows: [
        { name: "cityTime / dayAround / workSpans / sharedSpans", type: "functions", description: "The time and date somewhere against home, a day with its real length, and the hours several places share." },
        { name: "sunHeight / daySpans", type: "functions", description: "Where the sun stands, and when it is light." },
      ],
    },
  ],
  handles: [
    "The day on the line is your own day with its real length: 23 or 25 hours when the clocks change, 23½ on Lord Howe Island.",
    "The difference is read for the moment under the line, so it is right in the weeks when only one side has changed its clocks. A city that changes on that day says so.",
    "Zones on half and quarter hours, and cities a day, or two dates, away across the date line.",
    "Working hours that run past midnight, and weekends that fall on other days.",
    "Two people at work on either side of midnight: every shared stretch is listed, in your time.",
    "The arrow keys go on into the next day. Dragging stops at the ends of this one.",
    "A zone the browser does not know is left out, and so is the same city twice.",
    "No cities yet: your own row, and a field to add the first one.",
    "Follows the clock on the minute, and stops while the tab is hidden.",
  ],
  states: [
    { state: "Before the clock is known", moves: "Names without times; nothing jumps when they come in", timing: "until mounted" },
    { state: "Another hour", moves: "The line follows the pointer and every time changes with it; Now becomes active", timing: "at once" },
    { state: "City added or removed", moves: "The rows below glide to their place", timing: "410ms, at once with reduced motion" },
  ],
  worksWith: [
    { slug: "timezone-picker", title: "Timezone Picker", note: "The field that adds a city, and the zone maths underneath." },
    { slug: "time-dial", title: "Time Dial", note: "Choosing one moment on a round dial." },
    { slug: "add-to-calendar", title: "Add to Calendar", note: "Once the hour is found." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: ["The line is a slider: arrows move it by one step, with Shift or Page Up and Page Down by an hour, Home and End go to the ends of the day, and Escape goes back to now. A screen reader hears the time at home and in the first six cities."],
    },
    { title: "Sun", paragraphs: ["Sunrise and sunset are worked out from the coordinates, to about two minutes. That is enough for light or dark, not for a prayer or tide table."] },
  ],
  whenToUse: ["Several places at once, and the question is what time it is there.", "Finding an hour that suits everybody by eye."],
  whenNotToUse: [
    "Picking a zone for a setting: use [Timezone Picker](/docs/timezone-picker).",
    "A single clock as decoration or on a wall screen: use [Digital Clock](/docs/digital-clock).",
    "Whether one shop is open: use [Opening Hours](/docs/opening-hours).",
    "Booking against real calendars: use [Find a time across zones](/docs/flow-find-a-time-across-zones).",
  ],
};

export default meta;
