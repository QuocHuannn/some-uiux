import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-agent-ops",
  title: "Agent Ops Template",
  description: "A whole operations page for one run: the overview, the trace with its agent rail, and the budget beside the board, each under its own heading with room to breathe.",
  section: "Templates",
  category: "Agent ops",
  usedFor: ["An operations page for one agent run, section by section", "Trace review after a run", "Run budget beside its task board"],
  examples: [
    {
      title: "Agent Ops Template",
      controls: [],
      registry: [
        "template-agent-ops"
      ],
    }
  ],
  registry: [
    "template-agent-ops"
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
          name: "title / breadcrumbs / budget / focusActor",
          type: "-",
          description: "Passed to the overview (budget also to the budget block)."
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
          description: "Header controls."
        },
        {
          name: "Layout",
          type: "container query",
          description: "Three sections 56px apart: the overview, the trace, the budget and board. From 1200px wide each section's heading moves into a left column; below that it stacks above its block."
        },
        {
          name: "dashboard-agent-ops",
          type: "-",
          description: "The same page under its original name, kept so existing installs keep working."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Starting an operations page for one run: the overview, the trace and the budget with board, already in order.",
    "Products that want the full picture of a run on one page and can afford the space."
  ],
  whenNotToUse: [
    "Only one of the three views: install that block on its own: use [Run Overview](/docs/run-overview).",
    "End-user chat products: use [Chat App](/docs/screen-chat)."
  ]
};

export default meta;
