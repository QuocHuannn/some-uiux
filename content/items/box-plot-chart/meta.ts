import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "box-plot-chart",
  title: "Box Plot Chart",
  description: "Distributions side by side: each group is a box for its middle half, a bar at the median, whiskers to the last point within 1.5 IQR and dots for the outliers past them. Pass raw values and the quartiles are worked out, or pass ready quartiles; stand the boxes upright or lay them sideways for long names.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Delivery or response times per site, where averages hide the slow tail",
    "Scores per cohort, team or variant",
    "Sensor readings per location, including below zero",
    "Any measure with many observations per group",
  ],
  examples: [
    { title: "Box Plot Chart", controls: ["Shift", "Orientation"], registry: ["box-plot-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["box-plot-chart"] },
  ],
  registry: ["box-plot-chart"],
  props: [
    {
      rows: [
        { name: "data", type: "{ key, label, values?, stats? }[]", default: "required", description: "One box per group. `values` are raw observations; `stats` ({ min, q1, median, q3, max, outliers?, count?, mean? }) is used when there are no values. Groups with nothing finite are left out." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "orientation", type: "\"vertical\" | \"horizontal\"", default: "\"vertical\"", description: "Upright boxes over names, or one row per group with names on the left (long names, many groups, phones)." },
        { name: "format", type: "(value) => string", default: "grouped numbers", description: "Axis ticks, tooltip, announcements and table." },
        { name: "showMean", type: "boolean", default: "false", description: "A hollow diamond at the mean, and a Mean row in the tooltip." },
        { name: "highlightKey", type: "string | null", description: "Draws one group in the accent and the rest in a neutral ink. Without it every box uses the accent." },
        { name: "activeKey / onActiveChange", type: "string | null", description: "The group in focus, controlled or not; the others fade." },
        { name: "height", type: "number", default: "260 upright, 40px per row sideways", description: "Plot height in px, above a 26px foot for names or ticks." },
        { name: "empty", type: "ReactNode", default: "\"No data\"", description: "Shown in Chart's dashed empty box." },
      ],
    },
    {
      title: "boxStats(values)",
      rows: [
        { name: "returns", type: "{ min, q1, median, q3, max, outliers, count, mean } | null", description: "The summary the chart draws: quartiles by linear interpolation, whiskers at the furthest values within 1.5 IQR of the box. Exported for tables and tests." },
      ],
    },
  ],
  handles: [
    "Works out quartiles, whiskers and outliers from raw values, ignoring non-finite ones.",
    "Picks round ticks that cover every whisker and outlier, below zero too.",
    "Glides every box, whisker and outlier to its new place on a spring when the data changes, and keeps the outlier dots stable when their count stays the same.",
    "Truncates names to their band upright and to a gutter sideways; the full name is in the tooltip and the table.",
    "Draws a box with no height as a single line when every value is the same.",
  ],
  states: [
    { state: "First view", moves: "Each box and its whiskers grow out from the median, then the median bar and outliers land", timing: "520ms per box, 60ms stagger, once" },
    { state: "New data", moves: "Boxes, whiskers, median bars and outliers slide to their new values", timing: "spring, about 450ms" },
    { state: "Focus", moves: "Other groups fade to 30%; the tooltip glides beside the box", timing: "180ms; spring follow" },
    { state: "Reduced motion", moves: "Everything lands at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "ridgeline", title: "Ridgeline", note: "When the shape of each distribution matters, such as two peaks." },
    { slug: "segmented-control", title: "Segmented control", note: "Switch period or segment; boxes glide." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The plot is one tab stop. Focus picks the first group; the arrow keys walk the groups, Home and End jump to the ends, and Escape clears the focus. Each group is announced with its median, middle half, range and outlier count.",
        "A hidden table lists every group's five numbers and outliers, and a summary names the lowest and highest medians.",
      ],
    },
  ],
  whenToUse: [
    "Comparing spread and skew across groups, not just their averages.",
    "Showing that a few slow or extreme cases exist without letting them dominate the scale.",
  ],
  whenNotToUse: [
    "Fewer than about five values per group: plot the points themselves.",
    "A distribution with two peaks: a box hides it; use Ridgeline.",
  ],
};

export default meta;
