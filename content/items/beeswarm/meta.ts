import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "beeswarm",
  title: "Beeswarm",
  description:
    "Every item as its own dot on one axis, packed so no two overlap, optionally split into rows by an attribute. A new measure, split or set of visible categories moves every dot along its own spring path, starting with the leftmost, so the change ripples across the plot. Drag across the plot to brush a range and read a live summary of what it holds, toggle categories from a counted legend, and read the nearest dot on hover or walk dots by value and row from the keyboard.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Every agent run by latency, cost or tokens, split by task or region",
    "Prompt variants or eval cases by score, with a range to ship or review",
    "Accounts or tickets laid out by one number, to spot the unusual ones",
  ],
  examples: [
    { title: "Beeswarm", controls: ["Metric", "Rows"], registry: ["beeswarm"] },
    { title: "Controlled brush", controls: [], registry: ["beeswarm"] },
    { title: "Edge cases", controls: ["Data"], registry: ["beeswarm"] },
  ],
  registry: ["beeswarm"],
  props: [
    {
      rows: [
        { name: "data", type: "{ id, label, category, values, groups? }[]", default: "required", description: "One dot per item. values holds a number per metric key; groups holds the attributes rows can split by. Stable ids let dots travel." },
        { name: "metrics", type: "{ key, label, scale?, format?, formatTick? }[]", default: "required", description: "What the axis can show. scale \"log\" suits money and counts across orders of magnitude; items without a usable value are left out." },
        { name: "metric", type: "string", default: "required", description: "The metric on the axis. A change flows every dot and clears the brush." },
        { name: "categories", type: "{ key, label, color? }[]", default: "required", description: "Legend toggles and dot colours in order. Colour belongs to the category, never to its rank." },
        { name: "groupBy / groupOrder", type: "string | null / Record<string, string[]>", default: "null", description: "Split into rows by an attribute in groups, in the order given (others follow as they appear)." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the table." },
        { name: "brush / defaultBrush / onBrushChange", type: "[number, number] | null", default: "null", description: "The selected range in metric units, with the items inside. Fires on every brush move, and with null once the range is cleared." },
        { name: "hiddenCategories / defaultHiddenCategories / onHiddenCategoriesChange", type: "string[]", default: "[]", description: "Categories turned off: those dots shrink to nothing and the remaining ones close the gaps." },
        { name: "summarize", type: "(items, brushed) => string", description: "The live line above the plot, for the brushed items or all shown ones. Default: a count and the range." },
        { name: "height", type: "number", default: "340", description: "Plot height in px including the axis, shared by the rows." },
        { name: "empty", type: "ReactNode", default: "\"Nothing to show\"", description: "Shown in the plot when every category is hidden." },
        { name: "className", type: "string", description: "On the root figure." },
      ],
    },
  ],
  handles: [
    "Packs each row in x order, putting every dot in the free spot nearest the centre line and checking only neighbours within a diameter; dot size is derived from the plot width, then reduced step by step (never under 1.4px) while any lane is taller than its band.",
    "Gives every dot three springs (x, y and radius) in one animation-frame loop that writes circle attributes, each released after a delay set by its new x so a change sweeps across; the first view unfurls each row from its centre line.",
    "Brushes with a horizontal drag (vertical page scroll stays free on touch), dims what falls outside and keeps the summary line in step, reading it out once when the drag ends.",
    "Reads the closest dot within 24px of the pointer, so even tiny dots are simple to point at, with every metric of the item in the tooltip and a ring in its colour.",
    "Shows a count on each category toggle; pointing at or focusing a toggle fades every other category.",
  ],
  states: [
    { state: "First view", moves: "Rows unfurl from their centre lines, left to right", timing: "spring, released over about 560ms" },
    { state: "Metric, rows or filter change", moves: "Every dot travels to its new place in one left-to-right wave", timing: "spring, released over about 320ms" },
    { state: "Hidden category", moves: "Its dots shrink out and the others close the gaps", timing: "spring" },
    { state: "Brush", moves: "Dots outside the range dim; the summary updates", timing: "120ms" },
    { state: "All hidden", moves: "A note in the plot", timing: "instant" },
    { state: "Reduced motion", moves: "Dots land in place", timing: "0ms" },
  ],
  worksWith: [
    { slug: "range-histogram-slider", title: "Range Histogram Slider", note: "A range over a histogram when there are too many items for dots." },
    { slug: "data-table", title: "Data Table", note: "The brushed items with every field side by side." },
    { slug: "chart", title: "Chart", note: "Totals per group when only the aggregate matters." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The plot is one tab stop. Left and Right move to the previous or next dot by value, Up and Down jump to the closest dot in the neighbouring lane, Home and End to the lowest and highest, Shift with Left or Right extends a brush from where it started, and Escape clears the dot and the brush, from the plot or from a category toggle. Shift with an arrow reads the dot and what the brush now holds in one announcement; hiding or showing a category says how many items remain.",
        "Screen readers hear the item name, its category and lane, then the value. Each legend toggle reports its state through aria-pressed and includes its count, and an off-screen table holds every visible item with all its measures, sorted by the current one.",
      ],
    },
  ],
  whenToUse: [
    "Up to about a thousand items on one measure, when outliers and clusters matter more than a total.",
    "Showing how one population re-sorts when the measure or the split changes.",
  ],
  whenNotToUse: [
    "Only the total per group matters: use [Chart](/docs/chart) or [Bar List](/docs/bar-list).",
    "Far more than a thousand items: single dots blur into a mass; use [Range Histogram Slider](/docs/range-histogram-slider).",
    "Comparing several fields of each item at once: use [Data Table](/docs/data-table).",
  ],
};

export default meta;
