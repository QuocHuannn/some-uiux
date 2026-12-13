import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "latency-cdf",
  title: "Latency CDF",
  description: "Latency distributions as cumulative curves, one per series, on a log or linear axis, or as the tail view (share slower than x): p50 to p99 markers and guides, an SLO line with each series' share under it, a crosshair that reads both ways, arrow keys through the percentiles, and a percentile table with the change between two series.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Time to first token before and after a release",
    "Model or provider latency side by side, with the tail that a mean hides",
    "How many requests meet a latency objective",
    "Any raw duration samples: tool calls, queue waits, page loads",
  ],
  examples: [{ title: "Latency CDF", controls: ["Data", "View", "Axis"], registry: ["latency-cdf"] }],
  registry: ["latency-cdf"],
  props: [
    {
      rows: [
        { name: "series", type: "LatencySeries[]", default: "required", description: "{ label, values, key?, color? } with raw samples in any order. One to four series read best." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the table; p50 and p99 per series are added." },
        { name: "mode", type: "\"cdf\" | \"tail\"", default: "\"cdf\"", description: "cdf: the share at or under x. tail: the share slower than x on a log scale (100% down to 1/n), to read the tail." },
        { name: "logX", type: "boolean", default: "true", description: "A log latency axis with 1, 2, 5 ticks; values of 0 or less are dropped on it." },
        { name: "percentiles", type: "number[]", default: "[0.5, 0.9, 0.95, 0.99]", description: "Markers, guides, table rows and arrow-key stops, as fractions." },
        { name: "slo / sloLabel", type: "number / string", default: "- / \"SLO\"", description: "A latency objective: a dashed line, each series' crossing and a table row with the share at or under it." },
        { name: "unit / format", type: "string / (v) => string", default: "\"ms\" / -", description: "ms switches to seconds from 1,000; format overrides it everywhere." },
        { name: "table", type: "boolean", default: "true", description: "The percentile table under the chart, with the change between two series in green or red and signed." },
        { name: "legend", type: "boolean", default: "two or more series", description: "Series buttons with sample counts that hide a series (never the last one)." },
        { name: "height", type: "number", default: "280", description: "The drawing height in px." },
        { name: "empty", type: "string", default: "\"No samples\"", description: "The text of the dashed empty state." },
      ],
    },
  ],
  handles: [
    "Draws each empirical CDF sampled once per pixel column (binary search on the sorted samples), so 100,000 samples cost the same as 1,000; quantiles are linear between order statistics (quantile, ecdf and sortSamples are exported).",
    "Switches to a tail view that plots the share slower than x on a log scale down to one sample in n, where p99 and p99.9 get room instead of crowding the top edge.",
    "Marks p50 to p99 on every curve with guides named on the right, and an SLO line with each series' crossing and the share that meets it.",
    "Reads both ways under the pointer: the percentile every series reaches at that latency, and every series' latency at that percentile.",
    "Is one tab stop: Left and Right step through the percentiles (the table row lights up), Escape hides the tooltip, a live region reads each step, and the visible table holds every number with the change between two series.",
  ],
  states: [
    { state: "Pointer over the plot", moves: "A crosshair, a ring on each curve, and the tooltip reading both ways", timing: "instant" },
    { state: "Arrow keys", moves: "The percentile's markers fill and grow, its guide and table row light up", timing: "instant" },
    { state: "Tail view", moves: "The y axis becomes the share slower than x on a log scale", timing: "instant" },
    { state: "Empty", moves: "A dashed box with the empty text", timing: "none" },
  ],
  worksWith: [
    { slug: "dumbbell-chart", title: "Dumbbell Chart", note: "p95 per endpoint before and after, once you know which tail moved." },
    { slug: "trace-waterfall", title: "Trace Waterfall", note: "One slow request from the tail, span by span." },
    { slug: "spark-chart", title: "Spark Chart", note: "p95 over time in a table row." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The plot is a focusable image named with p50 and p99 per series and the SLO shares. Arrow keys announce a percentile with every series' value in a polite live region; the table under the chart is a real table with every percentile, the SLO share and the sample count, so nothing depends on reading the curves.",
      ],
    },
  ],
  whenToUse: ["Raw latency samples where the tail matters: comparing releases, models or regions, or checking a latency objective."],
  whenNotToUse: [
    "Latency over time: use [Chart](/docs/chart) with p50 and p95 lines.",
    "One number per endpoint: use [Bar List](/docs/bar-list) or [Dumbbell Chart](/docs/dumbbell-chart).",
  ],
};

export default meta;
