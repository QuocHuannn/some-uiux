import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "slope-chart",
  title: "Slope Chart",
  description: "Before and after on two axes: each item is a line from its first value to its second, so both the change and the new order read at a glance. Lines draw in on first view, labels spread so they never overlap, rank moves sit beside each end value, and switching datasets slides every line to its new slope.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Conversion by channel, quarter over quarter",
    "Latency per model before and after a change",
    "Team rankings between two reviews",
    "Any set of items measured at exactly two moments",
  ],
  examples: [
    { title: "Slope Chart", controls: ["Region"], registry: ["slope-chart"] },
    { title: "Focus from a list", controls: [], registry: ["slope-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["slope-chart"] },
  ],
  registry: ["slope-chart"],
  props: [
    {
      rows: [
        { name: "data", type: "{ key, label, start, end }[]", default: "required", description: "One line per item. Keys keep lines across datasets, so switching data slides them. Both columns share one value axis." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "startLabel / endLabel", type: "string", default: "required", description: "The two column headings, such as Q1 and Q2." },
        { name: "format / formatChange", type: "(value) => string / (change, item) => string", default: "grouped numbers / signed difference", description: "Values beside the dots and in the tooltip; the change line of the tooltip and the table." },
        { name: "highlightKey", type: "string | null", description: "The item drawn in the accent, with medium-weight values: the one the story is about. Every other line is one neutral ink." },
        { name: "activeKey / onActiveChange", type: "string | null", description: "The item in focus, controlled or not; the others fade to 14%. Drive it from a list beside the chart." },
        { name: "ranks", type: "boolean", default: "true", description: "An arrow and the number of places each item moved, beside its end value. The number settles in when it changes." },
        { name: "height", type: "number", default: "44px per item, at least 200", description: "Plot height in px, under a 28px header row." },
        { name: "empty", type: "ReactNode", default: "\"No data\"", description: "Shown in Chart's dashed empty box." },
      ],
    },
  ],
  handles: [
    "Spreads labels that would overlap into groups centred on where their members want to be, with a short leader to each dot.",
    "Slides every line, dot and label from where it is to its new place on a spring, so a dataset switch mid-glide turns smoothly.",
    "Picks the line nearest the pointer at the pointer's position along the plot, or the label the pointer is over.",
    "Steps labels down a size and narrows the gutters under 440px, so long names fit beside the first column on a phone.",
    "Keeps the tooltip's last item while it fades out instead of collapsing it to an empty box.",
  ],
  states: [
    { state: "First view", moves: "Start dots pop in, lines draw across, end dots and values land as each line ends", timing: "700ms per line, 50ms stagger, once" },
    { state: "New data", moves: "Lines, dots and labels slide to their new places; rank numbers settle in", timing: "spring, about 450ms" },
    { state: "Focus", moves: "The other lines fade to 14% and their labels to 30%; the tooltip glides to the middle of the line", timing: "180ms; spring follow" },
    { state: "Reduced motion", moves: "Everything lands at once; nothing draws", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chart", title: "Chart", note: "A full trend when there are more than two moments." },
    { slug: "segmented-control", title: "Segmented control", note: "Switch region or segment; lines slide." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The chart is one tab stop. Focus picks the top item at the second moment; Up and Down (or Left and Right) walk the items in that order, Home and End go to the first and last, and Escape clears the focus. Each item is announced with both values, the change and its rank move.",
        "A hidden table lists every item in end order with both values, the change and the ranks.",
      ],
    },
  ],
  whenToUse: [
    "Several items measured at exactly two moments, when both the change and the change in order matter.",
    "Telling the story of one item against the rest: highlight it.",
  ],
  whenNotToUse: [
    "More than two moments: use Chart's lines.",
    "More than about twelve items: labels crowd; use a sorted table with deltas.",
  ],
};

export default meta;
