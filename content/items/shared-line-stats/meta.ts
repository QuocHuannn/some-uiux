import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "shared-line-stats",
  title: "Shared Line Stats",
  description:
    "Two to four figures that take turns with one line. Point at a figure or pick it and the line bends into its chart, starting under that figure; the scale beside it changes too. Move along the line and every figure rolls to that day.",
  section: "Components",
  category: "Data display",
  usedFor: ["The top of a dashboard, in one card", "Figures of different kinds over the same days", "Readings that keep coming in"],
  examples: [
    { title: "Shared Line Stats", controls: [], registry: ["shared-line-stats"] },
    { title: "Four readings that keep coming", controls: ["New readings"], registry: ["shared-line-stats"] },
    { title: "Before the first day", controls: ["Sent so far"], registry: ["shared-line-stats"] },
  ],
  registry: ["shared-line-stats"],
  props: [
    {
      title: "SharedLineStats",
      rows: [
        { name: "stats", type: "LineStat[]", default: "required", description: "The figures, in the table below. Two to four fit well." },
        { name: "points", type: "string[]", default: "required", description: "A name for every point, oldest first. When a figure has fewer values, the line covers only the time all of them have." },
        { name: "value / defaultValue / onValueChange", type: "string / string / (id) => void", default: "- / the first / -", description: "Id of the figure that has the line." },
        { name: "pickOn", type: "\"hover\" | \"press\"", default: "\"hover\"", description: "Whether resting the mouse on a figure is enough. A finger and the keyboard always pick." },
        { name: "title / period", type: "ReactNode / string", description: "What it is about, and the time it covers. While the line is read, the period shows the day." },
        { name: "height", type: "number", default: "148", description: "Height of the plot in px." },
        { name: "locale / emptyText / className", type: "string / ReactNode / string", default: "\"en-US\" / \"No figures yet.\" / -", description: "Language of the numbers, and what stands there without data." },
      ],
    },
    {
      title: "LineStat",
      rows: [
        { name: "id / label / values", type: "string / string / number[]", default: "required", description: "The figure and its history, oldest first." },
        { name: "value", type: "number", default: "the last value", description: "What it says at rest, such as a total or a mean." },
        { name: "change / good", type: "number / \"up\" | \"down\"", default: "- / \"up\"", description: "Change as a share (0.12 is 12% up), and which way is good news." },
        { name: "format", type: "Intl.NumberFormatOptions", default: "whole numbers", description: "Currency, percent, a unit, decimals." },
        { name: "color", type: "string", default: "the accent colour", description: "The line while this figure has it." },
      ],
    },
  ],
  handles: [
    "Turn it midway and the line bends on from where it is, with the speed it has.",
    "The highest and the lowest value are always written on the plot, because the scale is another one for every figure.",
    "Passing over a figure on the way to the line does not change it; the mouse has to rest there for a moment.",
    "New values move the line; a figure that disappears hands it to the first one.",
  ],
  states: [
    { state: "Another figure", moves: "The line bends into its shape, from under the figure outward", timing: "about 600ms" },
    { state: "Reading", moves: "The dot runs along the line and the figures roll to that day", timing: "180ms" },
    { state: "New values", moves: "The line moves to them", timing: "about 450ms" },
    { state: "Reduced motion", moves: "Line, dot and figures change at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "kpi-drilldown", title: "KPI Drilldown", note: "Cards that open into a full chart." },
    { slug: "metric-ticker", title: "Metric Ticker", note: "A row of live numbers above it." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The figures are native radio buttons: arrow keys give the line away. The plot is one more stop, read with the arrow keys, Home and End, and Escape goes back to the totals.",
        "All values are also there as a table for screen readers.",
      ],
    },
  ],
  whenToUse: ["A few figures share their days, and one chart at a time is enough."],
  whenNotToUse: ["Two figures have to be compared with each other: use [Chart](/docs/chart) with two lines.", "Each figure needs its own breakdown: use [KPI Drilldown](/docs/kpi-drilldown)."],
};

export default meta;
