import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "parallel-chart",
  title: "Parallel Coordinates Chart",
  description: "Many measures per item side by side: one vertical axis per measure, each with its own scale, and one line per item crossing every axis at its value. Flip an axis when lower is better so \"good\" always sits at the top, and trade-offs show as lines that cross. Point at a line to lift it and read every value.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Comparing products or plans on price, weight, range and more",
    "Models or configurations across several benchmark scores",
    "Sites or samples across several sensor readings",
  ],
  examples: [
    { title: "Parallel Coordinates Chart", controls: ["Highlight"], registry: ["parallel-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["parallel-chart"] },
  ],
  registry: ["parallel-chart"],
  props: [
    {
      rows: [
        { name: "axes", type: "{ key, label, min?, max?, invert?, format? }[]", default: "required", description: "One axis per measure, left to right. Ends default to round numbers around the data; `invert` puts the lowest value at the top and adds a ↓ to the name." },
        { name: "data", type: "{ key, label, values }[]", default: "required", description: "One line per item; `values` maps axis keys to numbers. A missing value breaks the line at that axis. Keys keep lines across datasets." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "highlightKey", type: "string | null", description: "Draws one item thicker in the accent with points on each axis, the rest in a neutral ink. Without it each item takes the next chart colour." },
        { name: "activeKey / onActiveChange", type: "string | null", description: "The item in focus, controlled or not; the others fade to 15%." },
        { name: "height", type: "number", default: "240", description: "Axis height in px, between the top values and the bottom values and names." },
        { name: "empty", type: "ReactNode", default: "\"No data\"", description: "Shown in Chart's dashed empty box." },
      ],
    },
  ],
  handles: [
    "Gives every axis its own scale, with both ends written at its top and bottom.",
    "Aligns the first and last axis names to the chart edges and truncates names to the space between axes; full names are in the tooltip and table.",
    "Picks the line nearest the pointer between the two axes either side of it.",
    "Draws the highlighted and focused lines over the others.",
    "Clamps values outside a fixed axis range to its ends.",
  ],
  states: [
    { state: "First view", moves: "Lines draw left to right; the highlighted line's points pop in as it reaches them", timing: "900ms per line, 50ms stagger, once" },
    { state: "New data", moves: "Lines slide to their new values", timing: "spring, about 450ms" },
    { state: "Focus", moves: "Other lines fade to 15%, the focused line thickens with points, its current axis darkens", timing: "180ms; spring follow" },
    { state: "Reduced motion", moves: "Everything lands at once; nothing draws", timing: "0ms" },
  ],
  worksWith: [
    { slug: "radar-chart", title: "Radar chart", note: "Two or three items on a handful of measures, shown as shapes." },
    { slug: "data-table", title: "Data table", note: "The same items as rows; drive `activeKey` from the selected row." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The plot is one tab stop. Focus picks the highlighted item, else the first. Up and Down move between items, Left and Right between axes (the tooltip marks that axis's value), Home and End jump to the first and last axis, and Escape clears the focus. Each move announces the item's value on the current axis, then the others.",
        "A hidden table lists every item's values, and a summary names the axes and which ones are flipped.",
      ],
    },
  ],
  whenToUse: [
    "Three to eight measures on different scales, where trade-offs matter.",
    "Up to about twenty items, or more with one highlighted.",
  ],
  whenNotToUse: [
    "Measures on the same scale: grouped bars compare exactly.",
    "Readers new to the form and only two measures: use a scatter.",
  ],
};

export default meta;
