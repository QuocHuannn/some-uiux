import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "spark-chart",
  title: "Spark Chart",
  description: "Line, area and bar sparklines for table rows and stat tiles, with one or more series, stacking, a cursor and tooltip that follow the pointer and the arrow keys, and a screen-reader data table.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "A trend column in a table of services, models or customers",
    "The small chart under a stat in a KPI tile",
    "This period against the last one in a few pixels",
    "Succeeded and failed runs per day, stacked",
  ],
  examples: [
    { title: "Spark Chart", controls: ["Type"], registry: ["spark-chart"] },
    { title: "Stat tiles", controls: ["Runs", "Data"], registry: ["spark-chart"] },
  ],
  registry: ["spark-chart"],
  props: [
    {
      rows: [
        { name: "type", type: "\"line\" | \"area\" | \"bar\"", default: "\"line\"", description: "The mark. Areas fade from the line down; bars are boxes with a 2px top radius." },
        { name: "data / x", type: "ChartDatum[] / string", default: "required", description: "One object per point, and the field that names it in the tooltip (a day, a time)." },
        { name: "series", type: "ChartSeries[]", default: "required", description: "{ key, label, color?, dashed? } per series, the same shape as Chart. Colours default to the chart palette." },
        { name: "label", type: "string", default: "required", description: "Names the chart for assistive tech; the first, last, lowest and highest value of each series are added." },
        { name: "stack", type: "boolean", default: "false", description: "Areas and bars: stack the series instead of overlaying areas or grouping bars." },
        { name: "baseline", type: "\"zero\" | \"auto\"", default: "auto for lines, zero for areas and bars", description: "Start the scale at 0, or fit it to the data so a line shows its shape." },
        { name: "format / formatX", type: "(n) => string / (x) => string", default: "compact numbers / as is", description: "The value and the point name in the tooltip and for screen readers." },
        { name: "smooth / endDot", type: "boolean", default: "false / true", description: "Lines and areas: a monotone curve that never overshoots, and a dot on the last point." },
        { name: "height", type: "number", default: "40", description: "Height in px. The width follows the container." },
        { name: "--sc-bg", type: "CSS variable", default: "var(--card)", description: "The surface behind the chart, for the ring around the dots." },
        { name: "Motion", type: "120 ms opacity", description: "The cursor, the dots, the dimmed bars and the tooltip fade; no intro and nothing moves. Instant with reduced motion." },
      ],
    },
  ],
  handles: [
    "Fills the container width with no measuring before the first paint: lines and areas are stretched SVG with crisp strokes, bars are boxes, and dots and the cursor are placed in percent, so nothing is distorted.",
    "Draws one or more series, with stacked areas and stacked or grouped bars, dashed lines for a comparison, and gaps where a value is missing.",
    "Follows the pointer with a cursor, a dot per series and a tooltip with every value; on touch a tap shows the nearest point and vertical scrolling still works.",
    "Is one tab stop: Left and Right move point by point, Home and End jump to the ends, Escape hides the tooltip, and each point is announced.",
    "Places the tooltip above the chart, or below it when the chart sits at the top of the viewport, and keeps it inside the chart's width.",
    "Has a screen-reader data table, and a dashed line with \"no data\" when there is nothing to draw.",
  ],
  states: [
    { state: "Hover, tap or arrow keys", moves: "The cursor and dots fade in on the point (bars: the other bars step back), the tooltip shows its values", timing: "120ms, ease-out" },
    { state: "Leave or Escape", moves: "Cursor, dots and tooltip fade out; the end dot returns", timing: "120ms" },
    { state: "No data", moves: "A dashed line across the middle", timing: "none" },
    { state: "Reduced motion", moves: "Every change is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "chart", title: "Chart", note: "Installed with it for its helpers. Use it when the reader needs axes." },
    { slug: "bar-list", title: "Bar List", note: "Totals beside the trends in the same dashboard row." },
    { slug: "live-metrics", title: "Live Metrics", note: "Metric cards with a rolling headline." },
  ],
  notes: [
    {
      title: "Spark Chart or Sparkline",
      paragraphs: [
        "Sparkline (part of Chart) is a still line that renders on the server, for places where nobody points at it. Spark Chart is the interactive one: bars and stacks, several series, a tooltip and a keyboard path.",
      ],
    },
  ],
  whenToUse: [
    "A trend that sits next to a number, in a table row or a stat tile, where the shape matters more than the axis.",
    "A tiny comparison of two series or a stacked split per day.",
  ],
  whenNotToUse: [
    "When the reader needs to read values off an axis: use [Chart](/docs/chart).",
    "A still decoration that nobody interacts with: the Sparkline in [Chart](/docs/chart) is lighter.",
  ],
};

export default meta;
