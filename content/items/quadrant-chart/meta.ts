import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "quadrant-chart",
  title: "Quadrant Chart",
  description: "A scatter split into four named quadrants: two dashed dividers at the medians or at thresholds you set, points coloured by the quadrant they fall in and sized by a third measure, and names placed beside the points that have room, never over another name, a point or a quadrant title.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Menu or product mix by popularity and margin",
    "Features by usage and satisfaction",
    "Accounts, shops or regions by growth on two measures",
    "Any 2×2 prioritisation with real numbers behind it",
  ],
  examples: [
    { title: "Quadrant Chart", controls: ["Season"], registry: ["quadrant-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["quadrant-chart"] },
  ],
  registry: ["quadrant-chart"],
  props: [
    {
      rows: [
        { name: "data", type: "{ key, label, x, y, size? }[]", default: "required", description: "One dot per point; points without a finite x and y are left out. `size` is drawn as the dot's area. Keys keep dots across datasets, so switching glides them." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "xLabel / yLabel / sizeLabel", type: "string", default: "required / required / \"Size\"", description: "Axis names along the axes, in the tooltip, announcements and table." },
        { name: "xSplit / ySplit", type: "number", default: "the medians", description: "Where the dividers sit, such as 0 for change or a target value." },
        { name: "quadrants", type: "[topLeft, topRight, bottomLeft, bottomRight]", description: "Quadrant names in the corners, tinted with the quadrant colour, and in the tooltip. Long names are shortened to fit half the plot." },
        { name: "formatX / formatY / formatSize", type: "(value) => string", default: "grouped numbers", description: "Ticks, tooltip, announcements and table." },
        { name: "labels", type: "\"auto\" | \"all\" | \"none\"", default: "\"auto\"", description: "Name the points that have room (largest first), force every name, or none." },
        { name: "activeKey / onActiveChange", type: "string | null", description: "The point in focus, controlled or not; the others fade." },
        { name: "height", type: "number", default: "320", description: "Plot height in px, between the y-axis name and the x ticks." },
        { name: "empty", type: "ReactNode", default: "\"No data\"", description: "Shown in Chart's dashed empty box." },
      ],
    },
  ],
  handles: [
    "Places each name at the first free spot right, left, below or above its point, checking quadrant titles, every dot and the names already placed.",
    "Keeps both dividers inside the axes even when a threshold lies outside the data.",
    "Picks the dot nearest the pointer, measured from its edge, so small dots beside big ones stay easy to reach.",
    "Shrinks the largest dots on phones so a crowd of points still separates.",
    "Glides dots and their names to their new places on a spring when the data changes.",
  ],
  states: [
    { state: "First view", moves: "Dividers fade in, dots pop in from left to right, names fade in after", timing: "260ms per dot, 40ms stagger, once" },
    { state: "New data", moves: "Dots and names slide; a dot that changes quadrant takes its new colour", timing: "spring, about 450ms" },
    { state: "Focus", moves: "Other points fade to 30%, the focused dot gets an outline, the tooltip glides above it", timing: "180ms; spring follow" },
    { state: "Reduced motion", moves: "Everything lands at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "data-table", title: "Data table", note: "The full list beside the chart; drive `activeKey` from the selected row." },
    { slug: "segmented-control", title: "Segmented control", note: "Switch period; points glide between quadrants." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The plot is one tab stop. Focus picks the leftmost point. Left and Right step through the points in x order, Up and Down in y order, Home and End jump to the leftmost and rightmost, and Escape clears the focus. Each point is announced with its quadrant and values.",
        "A hidden table lists every point with its quadrant, and a summary gives the split values and how many points fall in each quadrant.",
      ],
    },
  ],
  whenToUse: [
    "Sorting items into four actions by two measures, with the numbers visible.",
    "Showing which items moved quadrant between two periods.",
  ],
  whenNotToUse: [
    "Hundreds of points: names cannot fit; use a dense scatter without labels.",
    "Only one measure matters: a sorted bar list reads faster.",
  ],
};

export default meta;
