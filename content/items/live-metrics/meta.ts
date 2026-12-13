import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "live-metrics",
  title: "Live Metrics",
  description: "Five live cards for an AI product: runs and latency on two axes with a deploy marker, daily active runs, tools in use with line-end icons, eval pass rate and token spend. Feed it new data and the numbers roll, the lines extend and the end dots glide.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [],
  examples: [
    {
      title: "Live Metrics",
      controls: [],
      registry: [
        "live-metrics"
      ],
    },
    {
      title: "Stat strip and KPI cards",
      controls: [],
      registry: [
        "live-metrics"
      ],
    },
    {
      title: "Built from Chart props",
      controls: [],
      registry: [
        "live-metrics"
      ],
    }
  ],
  registry: [
    "live-metrics"
  ],
  props: [
    {
      rows: [
        {
          name: "datarequired",
          type: "LiveMetricsData",
          default: "required",
          description: "throughput (rows of t, runs, p95, slots, marker), daily, tools (weeks and series with an icon), evals and spend (each values and slots)."
        },
        {
          name: "onRangeChange",
          type: "(card, range) => void",
          description: "Called when a card's range select changes. Load that range and pass new data."
        },
        {
          name: "className",
          type: "string",
          description: "On the container. Cards sit in a 2/3 and 1/3 grid when the container is wide, one column otherwise."
        },
        {
          name: "MetricCard",
          type: "component",
          description: "The card shell: icon tile, title, info tooltip, controls and a menu. Exported for your own cards. `quiet` swaps the tile for a small accent icon, mutes the title and keeps only the menu."
        },
        {
          name: "StatStrip",
          type: "component",
          description: "From stat-strip.tsx: three or four headline numbers in one card, { label, value, note, tone?, spark?, sparkLabel?, href?, progress? } each; progress (0 to 1) draws a bar along the bottom of the cell. Two by two until its container is 960px wide; a stat with href is a link to the list behind it."
        },
        {
          name: "KpiCard",
          type: "component",
          description: "One stat on a quiet MetricCard with a glyph, the value, a note and a sparkline from 220px of card width."
        },
        {
          name: "DeltaPill",
          type: "component",
          description: "Arrow, sign and colour swap in one frame, the percentage rolls. goodWhen=\"down\" for spend."
        },
        {
          name: "Motion",
          type: "420 ms odometer",
          description: "The numbers roll on Animated Number: 420 ms a digit, carried from the right. Only on a real change: nothing on first render. Reduced motion shows the new values at once."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A dashboard for an AI product that stays open: runs and latency, active runs, tool use, eval pass rate and spend, where changes should be seen as they happen.",
    "A status or ops view where a deploy marker explains a jump in a line."
  ],
  whenNotToUse: [
    "How one agent is doing, with a score and a next step: use [Agent Health](/docs/agent-health).",
    "Spend and quota against a plan: use [Usage Meter](/docs/usage-meter).",
    "One line chart with no card around it: use [Chart](/docs/chart)."
  ]
};

export default meta;
