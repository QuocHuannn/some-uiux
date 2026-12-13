import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dither-bar-chart",
  title: "Dither Bar Chart",
  description: "Ordered-dither Bayer 8x8 halftone bar chart with two-tone editorial print plates, dotted gridlines, registration marks and a matching dithered swatch legend. Real axes and tooltip, a keyboard that reads each bar.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Editorial volume comparisons and stacked outcome breakdowns with tactile Bayer 8x8 print plates",
    "Weekly or monthly telemetry cards that pair with Dither pie chart and Dither line chart",
    "Compact bare bar plots inside dashboards, or dot-matrix bar tracks"
  ],
  examples: [
    {
      title: "Dither Bar Chart",
      controls: ["Palette", "Stacked"],
      registry: [
        "dither-bar-chart"
      ],
    }
  ],
  registry: [
    "dither-bar-chart"
  ],
  props: [
    {
      rows: [
        {
          name: "data / x / series",
          type: "ChartDatum[] / string / DitherChartSeries[]",
          description: "One datum per category, the key of the category field, and { key, label, color?, baseColor? } per series. An explicit color (ink) and baseColor (paper) override the palette."
        },
        {
          name: "palette",
          type: "\"editorial\" | \"cobalt\" | \"auto\"",
          default: "\"editorial\"",
          description: "Built-in light and dark two-tone Bayer presets matching Dither pie chart. auto follows the accent token."
        },
        {
          name: "matrix",
          type: "4 | 8",
          default: "8",
          description: "Ordered Bayer matrix dimension. 8 gives 64 smooth halftone density steps."
        },
        {
          name: "stacked",
          type: "boolean",
          default: "false",
          description: "Stack the series with a crisp gap between plates instead of grouping them side by side."
        },
        {
          name: "header / eyebrow / headline / totalLabel / footer",
          type: "ReactNode",
          description: "Optional editorial card chrome matching Dither pie chart: a brand row, an uppercase eyebrow, a display figure, and a bottom line with a note and a link. Leave them all out for a compact bare chart."
        },
        {
          name: "height / domain",
          type: "number / [number, number]",
          default: "240 / data",
          description: "Plot height in px and a fixed value range."
        },
        {
          name: "axes",
          type: "boolean",
          default: "true",
          description: "Draw the y labels, dotted horizontal gridlines, the four registration marks and the x labels. Off gives a small chart for a card; the tooltip, the keyboard and the data table stay."
        },
        {
          name: "fill",
          type: "\"dither\" | \"dots\"",
          default: "\"dither\"",
          description: "dither paints two-tone Bayer halftone bars, densest at the bar end. dots draws every bar as a column of evenly spaced dots: faint dots for the empty part, solid dots for the value, the latest or hovered bar in full colour and the rest muted. Values of zero or more."
        },
        {
          name: "dotsPerBar",
          type: "number",
          default: "auto",
          description: "fill=\"dots\": dot columns per bar. 1 draws one column of dots per bar, so a chart of 40 bars is 40 thin columns."
        },
        {
          name: "dotSize / dotGap",
          type: "number / number",
          default: "- / 2",
          description: "fill=\"dots\": dot diameter in px and the space between dots. Setting dotSize replaces pitch, whatever the bar width."
        },
        {
          name: "highlight / dim",
          type: "[number, number] / number",
          default: "- / 0.7",
          description: "fill=\"dots\": bars start to end (inclusive) in the series colour, every other bar in the muted ink at dim opacity. Replaces the solid latest bar."
        },
        {
          name: "dot / track",
          type: "\"round\" | \"square\" | \"rounded\" / number",
          default: "\"round\" / 0.08",
          description: "fill=\"dots\": the dot shape and the opacity of the empty dots. Set pitch to 6 for the distance between dot centres."
        },
        {
          name: "format / formatX",
          type: "(v) => string",
          default: "compact",
          description: "Axis, tooltip and table text."
        },
        {
          name: "legend",
          type: "boolean",
          default: "more than one series",
          description: "Legend with Bayer-dithered swatches that toggles series."
        },
        {
          name: "label",
          type: "string",
          description: "Names the chart for screen readers and the data table caption."
        },
        {
          name: "pitch",
          type: "number",
          default: "4",
          description: "Cell size in CSS px. A whole number of device pixels, so it stays crisp at 1x and 2x."
        },
        {
          name: "Motion",
          type: "-",
          description: "A data change eases for 280ms (slow) with the in-out curve. The first render, a resize and reduced motion are instant."
        }
      ]
    }
  ],
  handles: [
    "Paints every bar as a two-tone ordered Bayer 8x8 halftone (ink over paper) clipped crisply at the device pixel ratio, with a clean gap between stacked plates.",
    "Frames the plot with dotted horizontal gridlines, corner registration marks and dithered legend swatches.",
    "Dims the other bars while one is hovered or read with the keyboard.",
    "Wraps itself in optional editorial card chrome (header, eyebrow, headline, totalLabel, footer), or stays bare.",
    "Keeps axes, labels and the tooltip as real text; arrow keys read each bar and a data table is there for screen readers.",
    "Lets the legend turn a series off; the scale and the bars ease together.",
    "Redraws the canvas only when the data, the size or the theme changes."
  ],
  states: [
    {
      state: "Data changes",
      moves: "Marks ease from the old values to the new, once",
      timing: "280ms, in-out"
    },
    {
      state: "Pointer or arrow key",
      moves: "Reads the item in a tooltip and announces it",
      timing: "120ms fade"
    },
    {
      state: "Resize",
      moves: "Redraws at the new size, no easing",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Values jump; nothing eases",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "chart",
      title: "Chart",
      note: "The plain SVG chart; the dither charts share its scales and ticks."
    },
    {
      slug: "dither-field",
      title: "Dither field",
      note: "The background whose Bayer step this chart uses."
    }
  ],
  notes: [],
  whenToUse: [
    "A weekly or monthly count on a card that shares the Dither field look.",
    "Grouped or stacked bars where the shape matters more than exact values."
  ],
  whenNotToUse: [
    "Many categories or tiny values: the cells are coarse, use the plain chart: use [Chart](/docs/chart).",
    "A chart that must print or export as vector: use [Chart](/docs/chart)."
  ]
};

export default meta;
