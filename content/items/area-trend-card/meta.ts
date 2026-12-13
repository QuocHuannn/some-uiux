import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "area-trend-card",
  title: "Area Trend Card",
  description: "A card for a total made of parts over time: a headline with its change, a period menu, a soft-gradient area chart and a legend with each part's total. Point at a part and the headline becomes its total.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Runs, spend or tokens split by agent, model or team over a week, a month or a year",
    "A dashboard card whose total is made of parts",
    "The share each part holds over time, in percent mode"
  ],
  examples: [
    {
      title: "Area Trend Card",
      controls: [
        "Curve",
        "Smooth Linear"
      ],
      registry: [
        "area-trend-card"
      ],
    },
    {
      title: "Overlap",
      controls: [],
      registry: [
        "area-trend-card"
      ],
    },
    {
      title: "Percent",
      controls: [],
      registry: [
        "area-trend-card"
      ],
    }
  ],
  registry: [
    "area-trend-card"
  ],
  props: [
    {
      rows: [
        {
          name: "title / icon",
          type: "string / ReactNode",
          default: "required / -",
          description: "The label above the headline and an optional 16px mark before it."
        },
        {
          name: "data / x / seriesrequired",
          type: "ChartDatum[] / string / ChartSeries[]",
          default: "required",
          description: "One row per point on the x axis, the key of its label, and the parts."
        },
        {
          name: "mode",
          type: "\"stacked\" | \"overlap\" | \"percent\"",
          default: "\"stacked\"",
          description: "Add the parts up, draw each from the baseline, or show each one's share of the whole."
        },
        {
          name: "curve",
          type: "\"smooth\" | \"linear\"",
          default: "\"smooth\"",
          description: "A monotone curve that never dips below the baseline, or straight segments."
        },
        {
          name: "periods / period / defaultPeriod / onPeriodChange",
          type: "AreaTrendPeriod[] / string",
          description: "The dropdown. The card does not own the data: swap `data` when a period is picked."
        },
        {
          name: "delta / goodWhen",
          type: "number / \"up\" | \"down\"",
          default: "- / \"up\"",
          description: "The change as a fraction (0.082 is +8.2%) and which way is good news."
        },
        {
          name: "unit / format / headlineFormat / formatX",
          type: "string / functions",
          default: "compact",
          description: "The thing counted, and how values and categories read."
        },
        {
          name: "height / chartLabel",
          type: "number / string",
          default: "200 / title",
          description: "Plot height and the chart's name for assistive tech."
        },
        {
          name: "Motion",
          type: "280 ms in-out",
          description: "A period change tweens the areas and rolls the headline. Hover dims by opacity in 120 ms. Nothing plays on first render or with reduced motion."
        }
      ]
    }
  ],
  handles: [
    "Shows a headline total with its change, and swaps the headline to a series' total when you point at its band or line, or at its entry in the legend, with the digits rolling.",
    "Draws the parts stacked, overlaid, or as each one's share of the whole, with a soft gradient under each line.",
    "Takes its data from you: a period pick calls onPeriodChange and you pass the new rows; the chart tweens to them.",
    "Turns the change green when it moves the good way, with goodWhen=\"down\" for cost and errors.",
    "Reads out the headline and the focused series to a screen reader, and keeps the chart's own keyboard tooltip and data table."
  ],
  states: [
    {
      state: "Point at a band, a line or a legend entry",
      moves: "The other series dim, the headline rolls to that series' total, the change hides",
      timing: "120ms dim, 280ms roll"
    },
    {
      state: "Period change",
      moves: "The areas tween to the new rows and the headline rolls to the new total",
      timing: "280ms, ease in-out"
    },
    {
      state: "First render",
      moves: "Nothing plays",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Every change lands at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "chart",
      title: "Chart",
      note: "Installed with it. The area chart is its stacked, overlaid and percent modes."
    },
    {
      slug: "dropdown",
      title: "Dropdown",
      note: "Installed with it. The period menu."
    },
    {
      slug: "animated-number",
      title: "Animated number",
      note: "Installed with it. The headline and the change."
    }
  ],
  notes: [],
  whenToUse: [
    "A dashboard card for a total made of parts over time: runs by agent, spend by model, tokens by team.",
    "The share each part holds over a week, a month or a year, with the headline following the part you point at."
  ],
  whenNotToUse: [
    "A bare chart with no headline or period menu: use [Chart](/docs/chart).",
    "Status day by day for one service: use [Uptime Bar](/docs/uptime-bar).",
    "A total and where it happens on two axes: use [Heatmap Card](/docs/heatmap-card)."
  ]
};

export default meta;
