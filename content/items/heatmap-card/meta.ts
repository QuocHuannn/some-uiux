import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "heatmap-card",
  title: "Heatmap Card",
  description: "A card around the heatmap: a headline total with its change, a period switch where each range has its own data, and a headline that follows the cell you point at.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "A week of agent activity by hour",
    "Support load by weekday",
    "Cost by region and month",
    "Any dashboard card that pairs a total with where it happens"
  ],
  examples: [
    {
      title: "Heatmap Card",
      controls: [],
      registry: [
        "heatmap-card"
      ],
    }
  ],
  registry: [
    "heatmap-card"
  ],
  props: [
    {
      rows: [
        {
          name: "title / icon",
          type: "string / ReactNode",
          default: "required / -",
          description: "The card title and an optional 16px mark before it."
        },
        {
          name: "rows / columnsrequired",
          type: "string[]",
          default: "required",
          description: "The two axes, shared by every period."
        },
        {
          name: "periodsrequired",
          type: "HeatmapPeriod[]",
          default: "required",
          description: "{ id, label, values, delta, caption? } per range: its own grid and its own change (a fraction: 0.082 is +8.2%)."
        },
        {
          name: "period / defaultPeriod / onPeriodChange",
          type: "string",
          default: "first period",
          description: "Controlled or kept by the card."
        },
        {
          name: "unit",
          type: "string",
          description: "The thing counted, after the headline: runs."
        },
        {
          name: "format",
          type: "(n) => string",
          default: "grouped integers",
          description: "A value as text for the headline, the legend and screen readers."
        },
        {
          name: "cellLabel",
          type: "(row, column, columnEnd) => string",
          default: "row, column",
          description: "The line under the headline while a cell is active. columnEnd is the last column of a merged cell."
        },
        {
          name: "narrow",
          type: "{ bucket, below?, columnLabelEvery? } | false",
          default: "pairs under 480 px",
          description: "Merge columns on a narrow card so the whole range shows without scrolling. false keeps every column."
        },
        {
          name: "goodWhen",
          type: "\"up\" | \"down\"",
          default: "\"up\"",
          description: "down when a fall is good news: cost, errors."
        },
        {
          name: "columnLabelEvery / gridLabel",
          type: "number / string",
          default: "1 / title",
          description: "Passed to the grid."
        },
        {
          name: "Motion",
          type: "180 ms ease-out",
          description: "A period switch fades the cells in once from 20% opacity, and the headline rolls. Nothing plays on first render or with reduced motion."
        }
      ]
    }
  ],
  handles: [
    "Shows the total with its change, and swaps the headline to the value of the cell you point at or focus, with the digits rolling.",
    "Carries one dataset and one change per period, so the 7, 30 and 90 day views are real, not rescaled.",
    "Fades the cells in once when the period changes, and plays nothing on first render or with reduced motion.",
    "Turns the change green when it moves the good way, with goodWhen=\"down\" for cost and errors.",
    "Keeps the grid keyboard friendly: one tab stop, arrow keys, and each cell read out with its row, column and value."
  ],
  states: [
    {
      state: "Period switch",
      moves: "The cells fade in from 20% opacity, the headline rolls to the new total",
      timing: "180ms, ease-out, then 280ms roll"
    },
    {
      state: "Point or focus a cell",
      moves: "The headline shows that cell's value and its time, the change hides",
      timing: "280ms digit roll"
    },
    {
      state: "First render",
      moves: "Nothing plays",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The period and the headline change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "heatmap",
      title: "Heatmap",
      note: "Installed with it. The grid itself, usable alone."
    },
    {
      slug: "segmented-control",
      title: "Segmented control",
      note: "Installed with it. The period switch."
    },
    {
      slug: "live-metrics",
      title: "Live metrics",
      note: "Sits in the same dashboard row as the metric cards."
    }
  ],
  notes: [],
  whenToUse: [
    "A dashboard card that pairs a total and its change with where it happens, over a week, a month or a quarter.",
    "A headline that should follow the cell the person points at."
  ],
  whenNotToUse: [
    "The bare grid with no card around it: use [Heatmap](/docs/heatmap).",
    "Several live metric cards at once: use [Live Metrics](/docs/live-metrics)."
  ]
};

export default meta;
