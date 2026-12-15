import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "range-histogram-slider",
  title: "Range Histogram Slider",
  description:
    "A two thumb range over a histogram of the data it filters. Bars inside the range light up, cut exactly at each thumb on the frame it moves; the thumbs follow the pointer, never cross, strain at the ends and settle on bar edges with the speed you let go at.",
  section: "Components",
  category: "Forms",
  usedFor: ["Price filters in a marketplace or catalogue", "Latency, cost or token ranges in an observability filter", "Any range where seeing where the data sits helps choose it"],
  examples: [
    { title: "Range Histogram Slider", controls: ["Bars", "16 32 48", "Snap to bars", "On Off"], registry: ["range-histogram-slider"] },
    { title: "Data edge cases", controls: ["Data", "Gaps All equal Huge counts Empty"], registry: ["range-histogram-slider"] },
  ],
  registry: ["range-histogram-slider"],
  props: [
    {
      rows: [
        { name: "label", type: "string", description: "Visible label; the thumbs are named from it (\"Price per night, minimum\"). Required." },
        { name: "data", type: "number[]", description: "The raw values the histogram counts, such as every listing's price. Values outside min…max are ignored. Required." },
        { name: "value / defaultValue", type: "[number, number]", default: "[min, max]", description: "The range." },
        { name: "onValueChange", type: "(value) => void", description: "Every change, each step of a drag included." },
        { name: "onValueCommit", type: "(value) => void", description: "Once a drag is released or a key changes the value." },
        { name: "min / max", type: "number", default: "the data, rounded out", description: "The scale. Data where every value is the same gets one step per bar around it; empty data gets 0–100." },
        { name: "step", type: "number", default: "1", description: "The value grid." },
        { name: "bins", type: "number", default: "32", description: "How many bars the histogram draws." },
        { name: "snapToBins", type: "boolean", default: "true", description: "A released thumb within 9px of a bar edge settles on it, so a range never cuts a bar in half." },
        { name: "minStepsBetweenThumbs", type: "number", default: "1", description: "The closest the two thumbs may sit, in steps." },
        { name: "formatValue", type: "(value) => string", default: "en-US, step decimals", description: "The readout and aria-valuetext." },
        { name: "thumbLabels", type: "[string, string]", description: "Names of the two thumbs for screen readers." },
        { name: "emptyLabel", type: "string", default: "\"No data yet\"", description: "Shown over the chart when no value falls in the scale." },
        { name: "name", type: "string", description: "Adds hidden inputs name[0] and name[1] for forms." },
        { name: "disabled / id / className", type: "boolean / string", description: "No input, and the root's id and classes." },
      ],
    },
  ],
  handles: [
    "Bars are cut at the thumb's exact position, not at bar edges, on the same frame as the track fill",
    "Thumbs never cross and keep minStepsBetweenThumbs apart; dragging one into the other stops it",
    "Two stacked thumbs: the first movement decides which one moves (left for the minimum)",
    "A press anywhere on the chart or track springs the nearest thumb there and keeps following the pointer",
    "Releases carry the hand's speed at most one bar further, then a nearby bar edge claims the thumb",
    "Empty bars, data where every value is the same, half a million values with one outlier (non-empty bars keep 4% so the outlier still shows) and no data at all",
    "A key at a limit makes the thumb strain toward the press and come back",
  ],
  states: [
    { state: "Held thumb", moves: "Swells to 1.18; a hairline rises from it through the chart", timing: "glide spring, 180ms line" },
    { state: "Dragging", moves: "The thumb follows 1:1; the lit bars and the fill cut at it every frame", timing: "per frame" },
    { state: "Past an end", moves: "The thumb strains up to 10px with growing resistance", timing: "per frame" },
    { state: "Release", moves: "The thumb settles on the grid or a bar edge with the hand's speed", timing: "critically damped spring, about 200ms" },
    { state: "Key at a limit", moves: "The thumb nudges toward the press and springs back", timing: "spring" },
    { state: "Reduced motion", moves: "No strain or glide: thumbs jump to their values", timing: "0ms" },
  ],
  worksWith: [
    { slug: "slider", title: "Slider", note: "A range without the data behind it." },
    { slug: "chart", title: "Chart", note: "The full chart of the same data next to the filter." },
    { slug: "ruler-slider", title: "Ruler Slider", note: "A single precise value on a scale." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Each thumb is its own Tab stop with role slider. Arrows move one step; Shift with an arrow, PageUp and PageDown walk to the next bar edge; Home and End go to the thumb's own limit (the other thumb, or the end of the scale).",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Each thumb is named (\"Price per night, minimum\") and reads its formatted value. Its aria-valuemin and aria-valuemax follow the other thumb, so a screen reader hears where it can go. The chart and readout are hidden from screen readers; say how many results the range keeps next to it, as the example does.",
        "The chart is a value axis and always runs left to right, in right-to-left pages too.",
      ],
    },
  ],
  whenToUse: ["A range filter where the shape of the data helps people choose: where most prices sit, where the slow requests are.", "Filters over hundreds or millions of rows; the histogram is computed once per data change."],
  whenNotToUse: ["A range without meaningful data behind it: use [Slider](/docs/slider).", "A single value: use [Elastic Slider](/docs/elastic-slider) or [Slider](/docs/slider)."],
};

export default meta;
