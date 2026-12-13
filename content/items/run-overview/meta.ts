import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "run-overview",
  title: "Run Overview",
  description: "One run at a glance: status, elapsed time, spend against the budget and run controls over the live call graph, with the agent that needs you in a slim card beside it.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [],
  examples: [
    {
      title: "Run Overview",
      controls: [],
      registry: [
        "run-overview"
      ],
    }
  ],
  registry: [
    "run-overview"
  ],
  props: [
    {
      rows: [
        {
          name: "run",
          type: "AgentRun",
          description: "The one run every panel reads: actors, calls, tasks and approvals."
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
          description: "Shown next to the spend as a thin bar in the header."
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
          description: "Mount the heavy panel when it comes within 400px of the viewport. A same-height skeleton holds the place, so a page captured early is never blank. Turn it off for stills and server rendering."
        },
        {
          name: "paused / onPause / onResume / onStop / onShare",
          type: "boolean / () => void | string",
          description: "Header controls; a returned string is announced."
        },
        {
          name: "Layout",
          type: "container query",
          description: "From 1000px the graph and the side card sit side by side (graph fills, card 340px); below that they stack."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "The first screen of a run: status, elapsed time and spend against the budget, over the call graph.",
    "A place to see at once which agent needs you, with Pause and Stop within reach."
  ],
  whenNotToUse: [
    "Every call with its timing: use the trace: use [Run Trace](/docs/run-trace).",
    "A small widget inside another page: pick the single view you need: use [Agent Monitor](/docs/agent-monitor)."
  ]
};

export default meta;
