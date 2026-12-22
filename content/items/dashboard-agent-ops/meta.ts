import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dashboard-agent-ops",
  title: "Agent Ops Dashboard",
  description: "A whole operations page on one run, now the Agent Ops template under its original name: overview with the live graph, the trace with an agent rail, and the budget beside the board.",
  section: "Templates",
  category: "Agent ops",
  usedFor: ["An operations page for one agent run", "Live view of a run with its graph, cost and board", "Internal console for an agent team"],
  examples: [
    {
      title: "Agent Ops Dashboard",
      controls: [
        "Data source",
        "Simulated run Replay a real run",
        "Full width"
      ],
      registry: [
        "dashboard-agent-ops"
      ],
    }
  ],
  registry: [
    "dashboard-agent-ops"
  ],
  props: [
    {
      rows: [
        {
          name: "run",
          type: "AgentRun",
          description: "The one run every panel reads. This is the Agent Ops template under its original name: RunOverview, RunTrace and RunBudgetBoard on one run."
        },
        {
          name: "title / breadcrumbs",
          type: "string / { label, href? }[]",
          default: "\"Agent operations\" / Runs › Live",
          description: "The run header."
        },
        {
          name: "budget",
          type: "number (USD)",
          default: "1",
          description: "Total for the usage meter and the header bar; per-agent spend splits the meter. Warns at 80%."
        },
        {
          name: "focusActor",
          type: "string",
          default: "auto",
          description: "Agent in the side card. Default: whoever waits on you, else the busiest specialist, else the lead."
        },
        {
          name: "lazy",
          type: "boolean",
          default: "true",
          description: "Graph, trace and board mount when they come within 400px of the viewport, held by a same-height skeleton. Turn off for stills and server rendering."
        },
        {
          name: "paused / onPause / onResume / onStop / onShare",
          type: "boolean / () => void | string",
          description: "Header controls; a returned string is announced."
        },
        {
          name: "Layout",
          type: "container queries",
          description: "Three sections 56px apart (overview, trace, budget and board). From 1200px each section's heading moves into a left column. Prefer template-agent-ops for new work, or install the three blocks on their own."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A starting point for an operations page on one run: header, graph, monitor, budget, fleet, trace and board.",
    "Products that need the full picture of a run on one screen and can afford the space."
  ],
  whenNotToUse: [
    "A small widget inside another page: pick the single view you need instead: use [Agent Monitor](/docs/agent-monitor).",
    "End-user chat products: use [Chat App](/docs/screen-chat)."
  ]
};

export default meta;
