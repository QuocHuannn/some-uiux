import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "chart",
  title: "Chart",
  description: "Line, bar, area, donut, pie, rings and sparkline in plain SVG, no chart library. One accent plus quiet neutrals, a tooltip you can reach with the arrow keys, legend buttons that toggle series, an empty state and a hidden data table for screen readers. Sparkline renders on the server; Chart hydrates to measure its width.",
  section: "Components",
  category: "Data display",
  variants: [
    {
      title: "Chart",
      description: "Line, bar (grouped or stacked), area, donut, pie, activity rings and sparkline in plain SVG with no dependency: axes, grid, keyboard tooltip, legend toggles, empty state and a screen-reader data table."
    },
    {
      title: "Chart Morph",
      description: "Bars, line and area as one set of marks: switching kind morphs them (bars shrink to points, a line draws through them, the fill rises under it) and a new dataset eases every value. Keyboard tooltip, live region and a screen-reader data table. Builds on chart."
    }
  ],
  usedFor: [
    "Runs per day",
    "Latency percentiles",
    "Spend over time",
    "Events by action",
    "Inline trends"
  ],
  examples: [
    {
      title: "Chart",
      controls: [],
      registry: ["chart"],
    },
    {
      title: "Share of the whole",
      controls: [],
      registry: ["chart"],
    },
    {
      title: "Latency, with units",
      controls: [],
      registry: ["chart"],
    },
    {
      title: "Drill into a bar",
      controls: [],
      registry: ["chart"],
    },
    {
      title: "Sparkline",
      controls: [],
      registry: ["chart"],
    },
    {
      title: "Donut and pie",
      controls: [],
      registry: ["chart"],
    },
    {
      title: "Donut and pie 2",
      controls: [],
      registry: ["chart"],
    },
    {
      title: "Rounded and partial slices",
      controls: [],
      registry: ["chart"],
    },
    {
      title: "Rings",
      controls: [],
      registry: ["chart"],
    },
    {
      title: "Empty state",
      controls: [],
      registry: ["chart"],
    },
    {
      title: "Morph between kinds",
      controls: [],
      registry: ["chart-morph"],
    }
  ],
  registry: [
    "chart-morph",
    "chart"
  ],
  props: [
    {
      rows: [
        {
          name: "type",
          type: "\"line\" | \"bar\" | \"area\" | \"donut\" | \"pie\" | \"rings\"",
          description: "Bars group side by side unless stacked. Donut and pie make one slice per row of data, sized by the first series. Rings make one ring per row, the first outermost.",
          default: "\"line\""
        },
        {
          name: "goalKey",
          type: "string",
          description: "Rings. The field with each ring's goal. Progress is value over goal; past it the arc laps the start, up to three laps, with a soft shadow on its end. Rings: thickness is the share of the radius the rings fill (0.62, each ring at most 14px wide), center=\"total\" is the overall progress, gap defaults to 3. focused and onFocusChange let you drive the focus from outside, tooltip={false} hides the tooltip, and VIVID_COLORS is a bolder set for barColors.",
          default: "\"goal\""
        },
        {
          name: "rounded",
          type: "boolean",
          description: "Donut: round the ends of every slice (half circles as wide as the ring). The gap between slices is kept; a single full ring has no ends.",
          default: "false"
        },
        {
          name: "maxKey",
          type: "string",
          description: "Donut and pie: the field that holds each slice's max. The slice's arc follows its max and the first series' value fills that share over a faint track in the same colour; center=\"total\" sums the values. Without it, slices are sized by value."
        },
        {
          name: "thickness / center / centerLabel / gap",
          type: "number / \"total\" | ReactNode / string / number",
          description: "Donut and pie. Thickness is the ring width as a share of the radius; a pie has no hole. center=\"total\" rolls the sum of the visible slices in the hole, or pass your own node. Gap is the space between slices in px.",
          default: "0.32 / none / \"Total\" / 2"
        },
        {
          name: "data / x",
          type: "Record<string, string | number | null>[] / string",
          description: "One object per category. A null value leaves a gap in lines and no bar."
        },
        {
          name: "series",
          type: "{ key, label, color? }[]",
          description: "Up to five read well. Colours default to --chart-1..5: one accent, two neutrals, green, amber, red. Override per series with any CSS colour."
        },
        {
          name: "label",
          type: "string",
          description: "Required. Names the chart for screen readers and captions the data table."
        },
        {
          name: "stacked",
          type: "boolean",
          description: "Bars and areas. Values are summed from zero, so keep them non-negative.",
          default: "false"
        },
        {
          name: "smooth",
          type: "boolean",
          description: "Monotone curve that never overshoots a peak.",
          default: "false"
        },
        {
          name: "legend",
          type: "boolean | \"values\"",
          description: "Buttons that toggle each series. The last visible series stays on. Donut and pie: \"values\" lists the slices with value and share beside the chart (under it in a narrow box).",
          default: "more than one series"
        },
        {
          name: "format / formatX",
          type: "(v: number) => string / (x: string) => string",
          description: "",
          default: "compact / identity"
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
