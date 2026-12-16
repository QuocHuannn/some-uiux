import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "horizon-chart",
  title: "Horizon Chart",
  description:
    "Many daily series stacked as thin rows, each folded into bands of rising strength: one hue for above its baseline, another for below. Fourteen series take about the room of two ordinary line charts, and the rows that broke from normal jump out. One crosshair reads all rows on a single day, rows re-sort alphabetically, by biggest swing or by the newest value and glide into place, the band count folds every row together on one spring, and a colour scale explains the bands.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Orders, sessions or demand against forecast for many markets or sites",
    "Latency or error rates of many services against their targets",
    "Scanning for which rows broke from normal, and when",
  ],
  examples: [
    { title: "Horizon Chart", controls: [], registry: ["horizon-chart"] },
    { title: "Fixed extent, controlled day", controls: [], registry: ["horizon-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["horizon-chart"] },
  ],
  registry: ["horizon-chart"],
  props: [
    {
      rows: [
        { name: "series", type: "{ id, name, values }[]", default: "required", description: "One row per series. values are signed distances from that row's baseline, one per day (12 is 12% above, -8 is 8% below). Convert raw levels first: value / baseline - 1." },
        { name: "days", type: "{ short, long }[]", default: "required", description: "The shared x axis, oldest first. long goes into the readout, the table and announcements." },
        { name: "ticks", type: "{ index, label }[]", default: "[]", description: "Labels under the plot, each at a day index." },
        { name: "title / description", type: "ReactNode", default: "\"Orders against forecast\"", description: "Heading and the line under it." },
        { name: "baselineLabel", type: "string", default: "\"forecast\"", description: "What the rows are measured against, used in the caption, the scale's label and the table caption." },
        { name: "sort / defaultSort / onSortChange", type: "\"name\" | \"peak\" | \"latest\"", default: "\"peak\"", description: "Row order: alphabetical, largest swing in either direction, or latest value." },
        { name: "bands / defaultBands / onBandsChange", type: "1 | 2 | 3 | 4", default: "3", description: "How many bands each row folds into. One band is a plain area." },
        { name: "extent", type: "number", default: "largest value, rounded up to 12", description: "How far from the baseline all bands are full; anything further is drawn in the strongest band." },
        { name: "formatValue", type: "(v) => string", default: "signed whole percent", description: "Values in the rows, the scale and read aloud. The default uses a true minus." },
        { name: "onDayChange", type: "(index: number | null) => void", description: "The crosshair's day, or null when it clears." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "Draws each side of a row once and shows every band as the same area scaled and shifted, so changing the band count never rebuilds paths",
    "Folds every layer of every row on one spring written to custom properties, on transform and opacity alone",
    "Glides rows to their new order on a sort",
    "Shows the crosshair in place the first time, then glides it; on touch a tap or a horizontal drag sets it and vertical scrolling still works",
    "Keeps one plot column for every row, so the crosshair spans the whole chart at any width",
  ],
  states: [
    { state: "Band change", moves: "Every row folds or unfolds together; the scale steps", timing: "spring, about 450ms, no overshoot" },
    { state: "Sort", moves: "Rows glide to their new places", timing: "glide, about 410ms" },
    { state: "Crosshair", moves: "Appears in place, then glides day to day; values and the date update", timing: "180ms ease-out" },
    { state: "Empty", moves: "A dashed note instead of the rows", timing: "instant" },
    { state: "Reduced motion", moves: "Fold, reorder and crosshair are instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "small-multiples", title: "Small Multiples", note: "A few series that need axes and exact levels per panel." },
    { slug: "ridgeline", title: "Ridgeline", note: "Distributions rather than values over time." },
    { slug: "heatmap", title: "Heatmap", note: "A grid of values without a baseline." },
  ],
  notes: [
    {
      title: "Reading it",
      paragraphs: [
        "Each row starts at its baseline. The first band covers the first step away from it in a pale colour; the part of the curve past that step folds down into the same row in a stronger colour, and so on. One hue is above the baseline, the other below, so the strongest, widest patches are where a row was furthest from normal.",
      ],
    },
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The sort and band switches are radio groups. The chart is one tab stop: focusing it with the keyboard puts the crosshair on the latest day, Left and Right move it a day (with Shift a week), Home and End jump to the ends, Escape clears it.",
        "Keyboard moves announce the day with its highest and lowest row; sort and band changes are announced too. The colour scale is an image whose name spells out both sides and the step, and a hidden table lists every row with its latest, highest and lowest value and their dates, in the current order.",
      ],
    },
  ],
  whenToUse: [
    "Eight to thirty series on one time axis, each measured as a deviation from its own baseline.",
    "When the question is which rows broke from normal and when, with exact values on one day on demand.",
  ],
  whenNotToUse: [
    "A few series that need their own axes and exact levels: use Small Multiples.",
    "One to four series read precisely against a y axis: use Chart.",
    "Distributions rather than values over time: use Ridgeline.",
    "Shares of a whole that change over time: use Streamgraph.",
  ],
};

export default meta;
