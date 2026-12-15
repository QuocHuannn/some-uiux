import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "brush-chart",
  title: "Brush Chart",
  description: "A long, dense time series with an overview strip under it. Drag a window over the strip to zoom, resize it by its handles or pan it; the plot follows, its value axis springs to the tallest point in view, and releases and incidents read in place. Plain SVG, no chart library.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Daily active users over two years",
    "Request volume with deploy markers",
    "Token spend by day with pricing changes",
    "Any history long enough that people need the whole picture and a close look",
  ],
  examples: [
    { title: "Brush Chart", controls: [], registry: ["brush-chart"] },
    { title: "Zoom from the strip", controls: [], registry: ["brush-chart"] },
    { title: "Edge cases", controls: ["Data"], registry: ["brush-chart"] },
    { title: "Data that arrives later", controls: [], registry: ["brush-chart", "button"] },
  ],
  registry: ["brush-chart"],
  props: [
    {
      rows: [
        { name: "data", type: "{ date: Date | number; value: number }[]", default: "required", description: "Points in ascending time. Fewer than two shows the empty state. Thousands of points are fine: past two points per pixel each pixel column keeps its low and high, so spikes survive." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech and captions the data table." },
        { name: "annotations", type: "{ date, label, description? }[]", description: "Events drawn as a hairline and a dot on the plot and a dot on the strip. A label shows beside its marker when it fits; hover a marker for the description." },
        { name: "range / defaultRange / onRangeChange", type: "[start, end] (epoch ms)", default: "the whole series", description: "The window, controlled or not. A new controlled value glides the window there; onRangeChange fires while it is dragged, resized, stepped or reset." },
        { name: "minSpan", type: "number (ms)", default: "7 days", description: "The narrowest window." },
        { name: "unit / format", type: "string / (value) => string", default: "\"\" / grouped numbers", description: "A value in the tooltip, live region and table." },
        { name: "formatTick / formatDate", type: "(value) => string / (date) => string", default: "compact / \"Mon, Sep 14, 2026\"", description: "The value axis, and dates in the tooltip and announcements (UTC)." },
        { name: "height / overviewHeight", type: "number", default: "240 / 52", description: "Plot and strip heights in px." },
        { name: "empty", type: "ReactNode", default: "\"No data yet\"", description: "Shown in Chart's dashed empty box." },
      ],
    },
  ],
  handles: [
    "Draws a seven-day average with its low-to-high band when zoomed out, and cross-fades to the raw daily line as you zoom in past about three and a half pixels a day.",
    "Springs the value axis to the tallest point in view, so a quiet stretch fills the plot instead of hugging the floor.",
    "Places event labels left to right and flips or skips one that would collide with its neighbour.",
    "Follows the finger 1:1 while dragging; a tap on the strip recentres the window and a double-click resets it, both on a spring.",
    "Clamps every window to the data and the minimum span, and pulls it back inside when the data shrinks.",
    "Opens on defaultRange or the whole series when data arrives after an empty state (a chart mounted before its fetch returns), instead of a clamped sliver.",
  ],
  states: [
    { state: "First view", moves: "The line draws in from the left", timing: "spring, about 700ms, once" },
    { state: "Drag the window", moves: "The plot follows the window 1:1", timing: "per frame" },
    { state: "Preset, tap or reset", moves: "The window glides to its new place", timing: "spring, about 450ms" },
    { state: "Zoom", moves: "The value axis springs to the new peak; the trend and raw line cross-fade", timing: "spring, about 450ms" },
    { state: "Reading", moves: "Crosshair and dot on the nearest day; the tooltip glides above it", timing: "120ms fade, spring follow" },
    { state: "Reduced motion", moves: "Everything lands at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chart", title: "Chart", note: "A short series that needs no zoom." },
    { slug: "segmented-control", title: "Segmented control", note: "Presets (30D, 90D, 1Y) that set the window." },
  ],
  notes: [
    {
      title: "Keyboard and screen readers",
      paragraphs: [
        "The plot is one tab stop: focus reads the latest day in view, Left and Right step a day, Page Up and Page Down an eighth of the window, Home and End go to its ends, and Escape clears the reading. Each reading is announced in a polite live region with any event on that day.",
        "The window and its two handles are sliders. Arrows move by a tenth of the window (the window) or a day (a handle), with Shift or Page keys for bigger steps; + and - zoom the window, Home and End go to the ends, and Escape or 0 resets. A hidden table lists every day in the window.",
      ],
    },
  ],
  whenToUse: [
    "A long daily or hourly history where people need both the overall shape and any stretch up close.",
    "Investigating what happened around a release or an incident.",
  ],
  whenNotToUse: [
    "A few weeks of data that fit at full detail: use Chart.",
    "Comparing several series: use Chart's lines with a legend.",
  ],
};

export default meta;
