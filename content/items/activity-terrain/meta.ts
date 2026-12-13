import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "activity-terrain",
  title: "Activity Terrain",
  description: "A day-by-day activity heatmap that tilts up into a 3D terrain you can turn. Columns rise in a wave from where you grab; drag to turn and tilt, flick to coast. Flat, Terrain and Table views, with every day reachable by the arrow keys.",
  section: "Components",
  category: "Data display",
  usedFor: ["Agent runs, reviews or deploys per day", "A teammate or agent profile", "Token or request usage over a quarter", "Any year-at-a-glance count that should feel tangible"],
  examples: [
    { title: "Activity Terrain", controls: ["Range", "13 weeks 26 weeks 52 weeks", "Colour", "Chart 1 Chart 3 Chart 4"], registry: ["activity-terrain"] },
    { title: "On a teammate profile", controls: [], registry: ["activity-terrain"] },
    { title: "Usage terrain", controls: [], registry: ["activity-terrain", "bar-list"] },
  ],
  registry: ["activity-terrain"],
  props: [
    {
      rows: [
        { name: "data", type: "number[]", default: "required", description: "One value per day, oldest first. Negative or non-finite values count as 0." },
        { name: "endDate", type: "string", default: "required", description: "The day of the last value, YYYY-MM-DD (UTC). Weeks run Monday to Sunday down each column." },
        { name: "title", type: "string", default: "\"Activity\"", description: "Heading over the chart; also names the chart, the view toggle and the table." },
        { name: "unit", type: "[singular, plural]", default: "[\"event\", \"events\"]", description: "What a value counts, for the readout and the table caption: [\"run\", \"runs\"]." },
        { name: "format", type: "(value) => string", default: "grouped integers", description: "A value as text before the unit, in the readout and the table. Compact numbers suit tokens." },
        { name: "view / defaultView / onViewChange", type: "\"flat\" | \"terrain\" | \"table\"", default: "\"terrain\"", description: "Controlled or uncontrolled view. A drag that throws the board flat or up also changes it." },
        { name: "color", type: "string", default: "\"chart-1\"", description: "The busiest day's colour: a theme token, a CSS variable or any CSS colour. Levels 1 to 4 mix it into the muted surface; 0 is the surface itself." },
        { name: "onDaySelect", type: "(day: { index, date, value }) => void", description: "Called on a click or tap on a day (not after a drag), and on Enter or Space with a day in focus." },
        { name: "actions", type: "ReactNode", description: "Extra controls in the header, before the view toggle." },
        { name: "className", type: "string", description: "On the card." },
        { name: "Motion", type: "springs, canvas 2D", description: "Tilt, turn and the focus lift are springs on requestAnimationFrame; the loop runs only while something moves and never offscreen or in a hidden tab. Backing store capped at 2× device pixels." },
      ],
    },
  ],
  handles: [
    "Lays the days out in week columns, Monday at the top, and scales each to five levels mixed from the muted surface to your colour, light and dark alike.",
    "Tilts the board up into a terrain where each day is a column as tall as its value, rising in a wave from the point you grabbed, with a small overshoot as each column lands.",
    "Turns and tilts with a drag (rubber-banding past the edges), coasts after a flick, and lands flat or up depending on where the throw was heading.",
    "Is one tab stop: arrow keys move day by day, Page Up and Page Down by four weeks, Home and End to the ends; the readout above announces each day's value and date, Enter or Space chooses it and Escape clears it.",
    "Lists every value in a Table view (one row per week, Monday to Sunday, with a weekly total) in a scrollable region, so the data never depends on seeing the canvas.",
    "Lifts and highlights the column under the pointer or in focus, labels months and weekdays in the flat view, and repaints on theme changes and resizes.",
    "Shows a quiet empty card when there is no data.",
  ],
  states: [
    { state: "First time on screen (terrain)", moves: "Tilts up from flat and swings to its resting turn while the columns rise in a wave", timing: "about 0.6s, springs" },
    { state: "Flat ↔ Terrain", moves: "Tilts down or up; the rise starts from the far edge", timing: "about 0.5s" },
    { state: "Drag / flick", moves: "Follows the hand, then coasts and settles inside the limits", timing: "spring, half-life 0.16s" },
    { state: "Hover or focus a day", moves: "That column lifts and takes the foreground colour; the readout names the day", timing: "spring" },
    { state: "Table", moves: "The canvas is replaced by the table at the same height", timing: "instant" },
    { state: "Reduced motion", moves: "Every view change and lift lands at once; drag still turns the board but does not coast", timing: "0ms" },
  ],
  worksWith: [
    { slug: "heatmap", title: "Heatmap", note: "A flat two-axis grid (weekday by hour, region by month) built from DOM cells, when depth adds nothing." },
    { slug: "bar-list", title: "Bar List", note: "The breakdown beside the terrain: which models or teams made up the total." },
    { slug: "usage-meter", title: "Usage Meter", note: "Quota and limits for the same usage, next to the day-by-day picture." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The canvas is a focusable application region with a name that gives the total and the keys. Arrow keys move day by day and the readout above (aria-live) announces each day, so a keyboard or screen-reader user reaches every value without the picture.",
        "The Table view lists every value as a real table with a caption, row headers per week and column headers per weekday, inside a focusable scroll region. Colour is never the only carrier: the levels are also heights, and every value is written in the readout and the table.",
      ],
    },
  ],
  whenToUse: ["A daily count over weeks or months where the overall shape (busy weeks, quiet weekends, a spike) matters more than any single day."],
  whenNotToUse: [
    "Precise comparisons between days: use a bar [Chart](/docs/chart).",
    "Grids that are not calendar days (weekday by hour, model by region): use [Heatmap](/docs/heatmap).",
    "Dense dashboards with many small cards: one terrain per view is plenty.",
  ],
};

export default meta;
