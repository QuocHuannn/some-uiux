import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "daylight-range",
  title: "Daylight Range",
  description:
    "Pick a start and an end time on the sky of a real place and date. Night, twilight and day are drawn from where the sun is, the handles ride its path, and it says how long the range is and how much of it is in daylight. Nights past midnight, days without a sunset and clock changes come out right.",
  section: "Blocks",
  category: "Forms",
  usedFor: ["Hiring a boat, a bike or a field", "Shifts and deliveries that run into the night", "Walks, photo sessions and work outdoors"],
  examples: [
    { title: "Daylight Range", controls: [], registry: ["daylight-range"] },
    { title: "A night shift", controls: [], registry: ["daylight-range"] },
    { title: "A cabin in the north", controls: [], registry: ["daylight-range"] },
  ],
  registry: ["daylight-range"],
  props: [
    {
      title: "DaylightRange",
      rows: [
        { name: "date", type: "string", default: "required", description: "The day the range starts on, \"2027-06-21\"." },
        { name: "place", type: "{ lat, lon }", default: "required", description: "Degrees north and east; south and west are negative." },
        { name: "timeZone", type: "string", default: "required", description: "IANA zone of the place. Its clock is the one shown." },
        { name: "label", type: "string", default: "required", description: "Names the group." },
        { name: "value / defaultValue", type: "{ start, end }", default: "- / 09:00 to 17:00", description: "\"HH:mm\" on 24 hours. An end at or before the start is on the next day." },
        { name: "onValueChange", type: "(times, { minutes, daylight, nextDay }) => void", description: "minutes is real time, also when the clocks change; daylight is how much of it has the sun up." },
        { name: "step / minLength", type: "number", default: "15 / one step", description: "Minutes the handles move by, and the shortest range they leave. Typed times are taken as they are." },
        { name: "hourCycle / locale", type: "12 | 24 / string", default: "24 / \"en\"", description: "The clock, and the language of the weekday on a range past midnight." },
        { name: "startLabel / endLabel", type: "string", default: "\"Start\" / \"End\"", description: "Labels of the two fields and handles." },
        { name: "name / disabled / className", type: "string / boolean / string", description: "Sends <name>-start and <name>-end with a form." },
      ],
    },
    {
      title: "sun-times.ts",
      rows: [
        { name: "sunAltitude", type: "(at, place) => number", description: "Degrees of the sun above the horizon at an instant." },
        { name: "sunEvents", type: "(from, to, place) => { kind, at }[]", description: "Every sunrise and sunset in between, in order. None means it stays up, or stays down." },
        { name: "daylightIn", type: "(from, to, place) => number", description: "Milliseconds with the sun up." },
      ],
    },
  ],
  handles: [
    "Drag a handle, drag the range between them to move it whole, or press the sky to bring the nearer handle.",
    "A range past midnight turns the picture to run from noon to noon, so a night is one piece.",
    "The night the clocks change is an hour shorter or longer, in the length and in what is handed back, and it says so.",
    "Above the polar circle the sky stays light, or dark, and the line under it says so.",
    "A time left half typed goes back to the one on the sky.",
    "Sunrise and sunset are for a flat horizon. Behind a mountain the sun is gone earlier.",
  ],
  states: [
    { state: "Drag", moves: "The handle follows the sun’s path: gold when it is up, blue when it is down", timing: "with the hand, step by step" },
    { state: "Another date", moves: "The sky, the path and the two times are drawn again", timing: "at once" },
    { state: "Focus", moves: "A ring around the sun of that handle", timing: "at once" },
    { state: "Disabled", moves: "Fades; nothing can be moved", timing: "none" },
  ],
  worksWith: [
    { slug: "date-picker", title: "Date Picker", note: "For the day itself." },
    { slug: "weekly-hours", title: "Weekly Hours", note: "The same hours every week." },
  ],
  notes: [
    { title: "Accessibility", paragraphs: ["The handles are sliders: arrow keys move a step, Shift with an arrow or Page Up and Page Down an hour, Home and End to the edges. Each reads its time and the light at that moment. The two fields do the same by typing, so nothing depends on the picture."] },
    { title: "How exact it is", paragraphs: ["The sun’s place comes from the standard low-precision formulas. Sunrise and sunset agree with published tables to about a minute between the polar circles; close to them the sun skims the horizon, and a few minutes either way is normal."] },
  ],
  whenToUse: ["Daylight changes what people choose, what it costs or what they should bring."],
  whenNotToUse: ["Meetings and office hours: use [Time Range Card](/docs/time-range-card).", "Fixed slots to choose from: use [Time Slots](/docs/time-slots)."],
};

export default meta;
