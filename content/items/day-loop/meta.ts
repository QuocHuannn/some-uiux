import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "day-loop",
  title: "Day Loop",
  description:
    "A day of stops held by one rubber band. It runs from home around every stop and back: pull it over a stop to add it, pull it off to drop it. The fuller the day the thinner the band, and a stop too many makes it snap. The list beside the board shows exact times and does the same with buttons.",
  section: "Components",
  category: "Data display",
  usedFor: ["Errands, deliveries or visits that have to fit into one day", "A round for a technician, a nurse or a courier", "A short visit with more rooms or stands than time"],
  examples: [
    { title: "Day Loop", controls: [], registry: ["day-loop"] },
    { title: "A repair round, sorted by the office", controls: [], registry: ["day-loop"] },
    { title: "An hour in the museum", controls: [], registry: ["day-loop"] },
  ],
  registry: ["day-loop"],
  props: [
    {
      title: "DayLoop",
      rows: [
        { name: "home", type: "{ name, x, y, icon? }", description: "Where the day begins and ends, in board units." },
        { name: "stops", type: "DayStop[]", description: "{ id, name, x, y, stay, icon?, label? }. `stay` is in minutes and sets the size of the peg. A name stands on the side of its peg with the most room; `label` (\"below\" or \"above\") fixes it." },
        { name: "value / defaultValue", type: "string[]", default: "[]", description: "The ids of the day's stops, in order. An id without a stop is left out until its stop arrives." },
        { name: "onChange", type: "(plan, timing) => void", description: "The new plan in order, with arrival times, totals and the minutes left. A `value` you do not change makes the band go back." },
        { name: "onSnap", type: "(id | null, minutes) => void", description: "A stop was refused, and by how many minutes. The id is null when the empty band was pulled too far." },
        { name: "start / end", type: "string", default: '"09:00" / "17:00"', description: "When you leave, and when you have to be back." },
        { name: "travel", type: "(from, to) => number", default: "distance × pace", description: "Minutes from one place to the next, for example from your own table of drive times." },
        { name: "pace", type: "number", default: "0.1", description: "Minutes for one board unit." },
        { name: "board", type: "{ width, height }", default: "560 × 420", description: "The size x and y are measured in. It also sets the shape of the board." },
        { name: "children", type: "ReactNode", default: "a pegboard", description: "A map under the pegs. An svg with the same viewBox as the board fits exactly." },
        { name: "readOnly", type: "boolean", default: "false", description: "Shows the day and takes no changes." },
        { name: "locale / messages / label / className", type: "string / Partial<DayLoopMessages> / string / string", default: '"en-US"', description: "The language of the times, every word, and the accessible name." },
      ],
    },
    {
      title: "Helpers",
      rows: [{ name: "timeDay / minutesOf", type: "functions", description: "The times of any plan without the board, for a server or for comparing two orders." }],
    },
  ],
  handles: [
    "Pull the band anywhere and lay it over a stop: that stop goes in at that place. Lay it over a stop that is already in and it moves there.",
    "Pull a stop's band off and drop it on another to swap them, or on the empty board to take it out.",
    "A plan already too long, for example after `end` changed, stays as it is. It can be made shorter, not longer.",
    "Escape, a lost pointer or leaving the window puts everything back.",
    "A plan changed by the page moves the band the same way as a hand.",
    "The band can be taken again while a new one is still coming out of home.",
    "A finger on the band pulls it. Anywhere else on the board it scrolls the page, and a second finger does not disturb the first.",
    "Names keep off the band, the pegs and each other. On a board too full for that, a name without room shows while its stop is pointed at or has the focus; the list always has it.",
  ],
  states: [
    { state: "Room left", moves: "A thick band that bulges between the stops", timing: "follows the plan on a spring" },
    { state: "Nearly full", moves: "Thin, pale and straight", timing: "same" },
    { state: "Too much, held", moves: "The band trembles and the stop shows the minutes over", timing: "while it is held" },
    { state: "Snapped", moves: "Both ends whip away, the band curls and falls, a new one runs out from home", timing: "0.55s, then a spring" },
    { state: "Reduced motion", moves: "The band is at once where it belongs, and never breaks", timing: "none" },
  ],
  worksWith: [
    { slug: "trip-itinerary", title: "Trip Itinerary", note: "Several days with stays, journeys and opening times." },
    { slug: "delivery-tracker", title: "Delivery Tracker", note: "Following the round once it is on its way." },
  ],
  notes: [
    { title: "Keyboard", paragraphs: ["The board is one tab stop: arrow keys go from stop to stop, Enter adds or takes out, Shift with an arrow key moves the stop earlier or later. The list has a button for each of these too, and every change is announced."] },
    { title: "Colour", paragraphs: ["The band takes `--chart-5`. Set `--su-loop-band` on the component or any parent for another colour."] },
  ],
  whenToUse: ["The question is what still fits into the day, more than the exact route.", "Up to about twelve stops."],
  whenNotToUse: ["Turn-by-turn routes: use a map.", "Several days or fixed appointments: use [Trip Itinerary](/docs/trip-itinerary) or [Day Agenda](/docs/day-agenda)."],
};

export default meta;
