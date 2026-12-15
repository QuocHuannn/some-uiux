import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "streamgraph",
  title: "Streamgraph",
  description: "Layers stacked on a flowing baseline, for how a mix of parts changes over time. A new range morphs every layer from what is on screen, a hidden layer thins away while the rest close over it, and pointing at a layer isolates it and reads every layer at that point. Plain SVG, no chart library.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Support tickets by topic, week by week",
    "Traffic by channel over a quarter",
    "Model calls by provider tier over time",
    "Any mix of parts where the rhythm matters more than exact totals",
  ],
  examples: [
    { title: "Streamgraph", controls: ["Range", "Offset"], registry: ["streamgraph"] },
    { title: "Follow the reading", controls: [], registry: ["streamgraph", "animated-number"] },
    { title: "Edge cases", controls: ["Data"], registry: ["streamgraph"] },
  ],
  registry: ["streamgraph"],
  props: [
    {
      rows: [
        { name: "data", type: "{ key, label, axisLabel?, values }[]", default: "required", description: "Points in time, oldest first. `label` is read in the tooltip and by screen readers; `axisLabel` (a month, say) is printed on the time axis, thinned to one per 72px from the latest. Missing and negative values count as zero. Datasets of any length morph into each other." },
        { name: "series", type: "{ key, label, color? }[]", default: "required", description: "Layers from the centre out: the first runs through the middle of the stream and the rest alternate above and below it, so put the one the story is about first. Colours default to --chart-1..5, then neutral steps. Keep it to about eight; fold the rest into Other." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "unit", type: "string", default: "\"\"", description: "Written after every value, such as tickets." },
        { name: "offset", type: "\"wiggle\" | \"silhouette\" | \"zero\"", default: "\"wiggle\"", description: "Wiggle keeps layer slopes small and levels the stream. Silhouette centres the stack on a straight line. Zero stacks from a flat baseline, like a stacked area chart, when people need to read totals." },
        { name: "height", type: "number", default: "260", description: "Plot height in px; the width follows the container." },
        { name: "format", type: "(value, series?) => string", default: "grouped numbers", description: "The text of a value in the tooltip, live region and table. `series` is left out for a point's total." },
        { name: "hiddenSeries / defaultHiddenSeries / onHiddenSeriesChange", type: "string[] / string[] / (hidden) => void", description: "Hidden layers, controlled or not. The legend toggles them; a hidden layer thins to nothing on a spring while the others close over it." },
        { name: "onActiveChange", type: "(index, seriesKey) => void", description: "Fired as the reading moves between points and layers, and with nulls when it leaves. Drive a headline with it." },
        { name: "legend", type: "boolean", default: "more than one layer", description: "Toggle buttons under the plot. Pointing at or focusing one isolates its layer." },
        { name: "directLabels", type: "boolean", default: "true", description: "Names each layer at its thickest stretch when the text fits, so identity never rests on colour alone." },
        { name: "categoryLabel", type: "string", default: "\"Date\"", description: "Header of the first column of the screen-reader table." },
        { name: "empty", type: "ReactNode", default: "\"No data for this range\"", description: "Shown in Chart's dashed empty box when there are no points." },
      ],
    },
  ],
  handles: [
    "Resamples every layer onto one 161-point grid with monotone curves, so a 12-week range morphs into a 52-week one without overshooting a value or dipping below zero.",
    "Starts each morph from the shapes on screen, so switching range again mid-morph turns smoothly from where the stream is.",
    "Levels the wiggle baseline by removing its linear drift, so a long range never tilts off the plot.",
    "Isolates the layer under the pointer, dims the rest, and keeps a total row in the tooltip.",
    "Names layers in place where they are thick enough and hides a name that would not fit.",
    "Scrubs with a touch drag (pointer capture) while vertical page scroll stays free.",
  ],
  states: [
    { state: "First view", moves: "The stream swells out of a hairline along its centre", timing: "spring, about 700ms, once" },
    { state: "New data", moves: "Every layer blends from its shape on screen to the new one", timing: "spring, about 450ms, no overshoot" },
    { state: "Hide or show a layer", moves: "The layer thins to nothing or grows back; the others close over it", timing: "spring, about 450ms" },
    { state: "Reading", moves: "The crosshair and tooltip glide to the point; the other layers dim", timing: "spring follow; dim 120ms" },
    { state: "Reduced motion", moves: "Final shapes at once; crosshair and tooltip land without travel", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chart", title: "Chart", note: "Exact values over time as lines or stacked areas." },
    { slug: "segmented-control", title: "Segmented control", note: "Switch the range; the stream morphs." },
    { slug: "animated-number", title: "Animated number", note: "A headline that follows onActiveChange." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The plot is one tab stop. Focus reads the latest point; Left and Right move through time, Page Up and Page Down jump a sixth of the range, Home and End go to the ends, Up and Down isolate the next layer up or down the stack, and Escape clears the reading.",
        "Each reading is announced in a polite live region with the point, the isolated layer's value and the total. A hidden table lists every point and layer, and the legend buttons say whether each layer is shown with aria-pressed.",
      ],
    },
  ],
  whenToUse: [
    "How the share of several topics, channels or kinds changes over weeks or months.",
    "Storytelling dashboards where seasonality and spikes are the point.",
    "Comparing ranges where a morph between them explains what changed.",
  ],
  whenNotToUse: [
    "Exact values or comparisons between series matter: use Chart's lines.",
    "A few periods or categories: use Chart's bars.",
    "Values can be negative: streams stack magnitudes.",
  ],
};

export default meta;
