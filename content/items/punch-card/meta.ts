import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "punch-card",
  title: "Punch Card",
  description: "A day by hour matrix of dots sized by area and shaded by value, with row and column labels, a size legend, one tab stop and arrow keys between cells, a tooltip on hover and focus, and two-hour columns on a narrow card.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "When agent runs start, by weekday and hour",
    "Support chats or reviews across the week",
    "Commit or deploy activity by hour",
    "Any weekly rhythm where the peaks matter more than exact values",
  ],
  examples: [{ title: "Punch Card", controls: ["Measure"], registry: ["punch-card"] }],
  registry: ["punch-card"],
  props: [
    {
      rows: [
        { name: "rows / columns", type: "string[]", default: "required", description: "The two axes: weekdays top to bottom, hours left to right (or any two categories)." },
        { name: "values", type: "(number | null)[][]", default: "required", description: "values[row][column]. null is no data: no dot, read as no data. 0 is a small faint dot." },
        { name: "label", type: "string", default: "required", description: "Names the grid for assistive tech. A summary of the busiest and quietest cell is added." },
        { name: "max", type: "number", default: "highest value", description: "The value that gets the largest dot. Pin it to compare two cards on the same scale." },
        { name: "format / unit", type: "(n) => string / string", default: "grouped numbers / -", description: "A value as text, and the thing counted, in the tooltip and for screen readers." },
        { name: "color", type: "string", default: "var(--chart-1)", description: "Any CSS colour for the dots." },
        { name: "columnLabelEvery", type: "number", default: "1", description: "Show every nth column label; every name is still read out." },
        { name: "narrow", type: "{ bucket, below?, columnLabelEvery?, aggregate? } | false", default: "pairs under 480 px", description: "Merge neighbouring columns on a narrow card (24 hours into 12 two-hour columns, summed) so the whole range fits." },
        { name: "legend", type: "boolean", default: "true", description: "The Fewer to More size legend." },
        { name: "cellLabel", type: "(row, column, columnEnd) => string", default: "\"Tue, 13\"", description: "The name of a cell in the tooltip and for screen readers; columnEnd is the last column of a merged cell." },
        { name: "onCellSelect", type: "(cell, value, [from, to]) => void", description: "Called on Enter, Space or a click on a cell, in the columns as shown, with the first and last source column it covers." },
        { name: "Motion", type: "120 ms", description: "The active dot grows by 15% and its cell gets a ring; the labels of its row and column brighten. Instant with reduced motion." },
      ],
    },
  ],
  handles: [
    "Sizes each dot by area, so twice the value looks twice as big, and shades it from 40% to full colour; a zero is a small faint dot and missing data is no dot at all.",
    "Fits the dots to the measured cell, so they never overlap on a phone, and merges hours into two-hour columns under 480 px so the whole day fits without scrolling.",
    "Is a grid with one tab stop: arrow keys move between cells, Home and End to a row's ends, Ctrl+Home and Ctrl+End to the corners, Enter or Space selects, Escape hides the tooltip.",
    "Shows a tooltip with the day, the hour and the value on hover and on keyboard focus, and brightens the row and column labels of the active cell.",
    "Reads each cell with its row, column and value, and describes the busiest and quietest cell for the whole grid.",
  ],
  states: [
    { state: "Hover or focus a cell", moves: "Its dot grows 15%, the cell gets a ring, the row and column labels brighten, the tooltip fades in above it", timing: "120ms, ease-out" },
    { state: "Narrow card", moves: "Hours merge into two-hour columns, summed", timing: "instant" },
    { state: "No data in a cell", moves: "No dot; the tooltip says No data", timing: "none" },
    { state: "Reduced motion", moves: "Every change is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "heatmap", title: "Heatmap", note: "Installed with it for its grid helpers. The same data as shaded cells." },
    { slug: "heatmap-card", title: "Heatmap Card", note: "A card with a headline that follows the cell." },
    { slug: "bar-list", title: "Bar List", note: "Totals per day beside the rhythm." },
  ],
  notes: [
    {
      title: "Punch Card or Heatmap",
      paragraphs: [
        "A heatmap fills every cell with a shade, which reads best for dense, even data. A punch card leaves the quiet hours almost empty and lets the peaks stand out by size, which reads better for spiky weekly rhythms and in print or for colour-blind readers.",
      ],
    },
  ],
  whenToUse: ["A weekly rhythm by day and hour where the busy and quiet hours matter more than exact values."],
  whenNotToUse: [
    "Dense data where every cell matters, or a headline that follows the cell: use [Heatmap](/docs/heatmap) or [Heatmap Card](/docs/heatmap-card).",
    "Exact comparisons of a few values: use [Bar List](/docs/bar-list).",
  ],
};

export default meta;
