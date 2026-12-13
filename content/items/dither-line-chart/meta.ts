import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dither-line-chart",
  title: "Dither Line Chart",
  description: "Ordered-dither Bayer 8x8 halftone area and line chart with smooth or pixel ridge strokes, dotted gridlines, registration marks and a matching dithered swatch legend. Pointer and arrow keys read each point.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Multi-series latency envelopes, usage trends or cumulative growth curves as two-tone Bayer halftones",
    "Editorial telemetry cards paired with Dither pie chart and Dither bar chart",
    "Long time series with monthly ticks and a grain field area"
  ],
  examples: [
    {
      title: "Dither Line Chart",
      controls: ["Palette", "Line", "Area"],
      registry: [
        "dither-line-chart"
      ],
    },
    {
      title: "Stars over time",
      controls: ["Palette", "Area", "Drift"],
      registry: [
        "dither-line-chart"
      ],
    }
  ],
  registry: [
    "dither-line-chart"
  ],
  props: [
    {
      rows: [
        {
          name: "data / x / series",
          type: "ChartDatum[] / string / DitherChartSeries[]",
          description: "As in Chart, plus an optional baseColor (paper) per series; color and baseColor override the palette. Missing values stay gaps."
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
          name: "area",
          type: "boolean",
          default: "true",
          description: "Fill the area under each curve."
        },
        {
          name: "smooth",
          type: "boolean",
          default: "false",
          description: "Round the curve with a monotone cubic that never overshoots a point."
        },
        {
          name: "areaStyle",
          type: "\"fade\" | \"field\"",
          default: "\"fade\"",
          description: "fade: a two-tone Bayer halftone dense at the ridge and feathered toward the baseline. field: a grain band of dots clipped to the area, thickening toward the baseline over a faint wash."
        },
        {
          name: "field",
          type: "{ level, fade, amplitude, grain, drift, seed, tint }",
          default: "1.3, 1.5, 0.05, 0.3, false, 0, 0.12",
          description: "areaStyle=\"field\": band level, fade power, sway amplitude, random grain, slow drift (off with reduced motion), phase seed and wash opacity."
        },
        {
          name: "line",
          type: "\"pixel\" | \"smooth\"",
          default: "\"pixel\"",
          description: "smooth strokes a crisp antialiased ridge over the halftone cells; pixel draws the ridge on the cell grid."
        },
        {
          name: "header / eyebrow / headline / totalLabel / footer",
          type: "ReactNode",
          description: "Optional editorial card chrome matching Dither pie chart: a brand row, an uppercase eyebrow, a display figure, and a bottom line with a note and a link. Leave them all out for a compact bare chart."
        },
        {
          name: "yLabel / xLabel",
          type: "string",
          description: "Axis titles: upright along the y axis, centred under the x axis. xLabel also heads the data table's first column."
        },
        {
          name: "xTicks",
          type: "\"auto\" | \"month\"",
          default: "\"auto\"",
          description: "month: x values are ISO dates and the axis shows one label per month under its days (three letters when narrow)."
        },
        {
          name: "height / domain / format / formatX / legend",
          type: "-",
          description: "As in Dither bar chart."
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
    "Fills the area under each curve with Bayer 8x8 halftone ink over a feathered paper, with a crisp smooth or pixel ridge.",
    "Offers a grain field band instead of the halftone area, plus line-only mode; gaps in the data stay gaps.",
    "Frames the plot with dotted horizontal gridlines, registration marks, dithered legend swatches and a crosshair with point markers.",
    "Reads each point on pointer, arrow keys and PageUp/PageDown, with a data table for screen readers.",
    "Eases the line to new values over 280ms."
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
      note: "The plain SVG line, area and bar chart."
    },
    {
      slug: "dither-bar-chart",
      title: "Dither bar chart",
      note: "The same look for categories."
    }
  ],
  notes: [],
  whenToUse: [
    "A trend with one or two series on an editorial card.",
    "A latency or usage line that sits beside a dither background."
  ],
  whenNotToUse: [
    "Many series or fine detail: the cells are coarse: use [Chart](/docs/chart)."
  ]
};

export default meta;
