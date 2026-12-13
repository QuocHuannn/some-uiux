import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dumbbell-chart",
  title: "Dumbbell Chart",
  description: "A before and after value per row on a shared axis: a ring for before, a solid dot for after, the bar between them, the signed change beside it, sorting that glides, a tooltip on hover and keyboard focus, and every row read with its values.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Latency per endpoint before and after a release",
    "Eval scores per task for two model versions",
    "Cost per team this quarter against the last",
    "Any set of items that each moved between two moments",
  ],
  examples: [{ title: "Dumbbell Chart", controls: ["Sort", "Axis", "Rows"], registry: ["dumbbell-chart"] }],
  registry: ["dumbbell-chart"],
  props: [
    {
      rows: [
        { name: "data", type: "DumbbellDatum[]", default: "required", description: "{ label, before, after, key? } per row. key defaults to the label." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech." },
        { name: "beforeLabel / afterLabel", type: "string", default: "\"Before\" / \"After\"", description: "The two ends in the legend, the tooltip and for screen readers." },
        { name: "format", type: "(n) => string", default: "grouped numbers", description: "A value as text on the axis, in the tooltip and for screen readers." },
        { name: "goodWhen", type: "\"up\" | \"down\" | \"none\"", default: "\"up\"", description: "Which way is good news, for the green or red change; down for latency and cost, none keeps it neutral." },
        { name: "sort", type: "\"none\" | \"change\" | \"after\"", default: "\"none\"", description: "change puts the best change first by goodWhen, after the largest after value. Rows glide to their new place." },
        { name: "change", type: "\"percent\" | \"absolute\"", default: "\"percent\"", description: "The change column as a percent of before, or as the difference written with format." },
        { name: "zero", type: "boolean", default: "false", description: "Start the axis at 0. By default it fits the values with a little room, so small changes stay visible." },
        { name: "color", type: "string", default: "var(--chart-1)", description: "Any CSS colour for the after dot and the bar." },
        { name: "legend / empty", type: "boolean / string", default: "true / \"No data\"", description: "The Before / After key over the chart, and the text of the empty state." },
        { name: "Motion", type: "320 ms ease-out, 120 ms", description: "A new order glides rows to their place (transform only); hover and focus tint the row and grow the after dot. Instant with reduced motion." },
      ],
    },
  ],
  handles: [
    "Draws before as a ring and after as a solid dot with a bar between them, so the direction reads from the shape, and writes the signed change in the last column; colour only adds good or bad.",
    "Fits the axis to the values with round ticks whose count follows the width, or starts it at zero, and keeps the gridlines continuous from row to row.",
    "Puts the label above the track when the card is narrow (a container query) and in its own column when there is room, truncating long labels with the full one in the tooltip.",
    "Is one tab stop: Up, Down, Home and End move between rows, Escape hides the tooltip, and each row is read with its label, both values and the change in words.",
    "Sorts by best change or by the after value and glides the rows to their new place, and shows a dashed empty state with no data.",
  ],
  states: [
    { state: "Hover or focus a row", moves: "The row tints, the after dot grows 25%, the tooltip shows both values and the change", timing: "120ms, ease-out" },
    { state: "Sort change", moves: "Rows glide from their old place to the new one", timing: "320ms, ease-out" },
    { state: "Empty", moves: "A dashed box with the empty text", timing: "none" },
    { state: "Reduced motion", moves: "Rows jump to their new place, every change is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "bar-list", title: "Bar List", note: "One value per row, ranked." },
    { slug: "spark-chart", title: "Spark Chart", note: "The whole trend per row instead of two moments." },
    { slug: "chart", title: "Chart", note: "Installed with it for its tick helper." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The chart is a list: each row is read as \"GET /v1/search. Before: 612 ms. After: 468 ms. Down 24%.\", so nothing depends on seeing the dots. The tooltip only repeats it and is hidden from screen readers.",
      ],
    },
  ],
  whenToUse: ["Several items that each moved between two moments, where both the size and the direction of each move matter."],
  whenNotToUse: [
    "A whole series over time: use [Chart](/docs/chart) or [Spark Chart](/docs/spark-chart).",
    "One moment only: use [Bar List](/docs/bar-list).",
  ],
};

export default meta;
