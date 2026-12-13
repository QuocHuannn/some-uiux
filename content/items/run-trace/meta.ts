import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "run-trace",
  title: "Run Trace",
  description: "Every call of a run on one time axis, with the agents in a rail beside it: each shows its status and what it is doing, and picking one filters the trace to its calls.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [],
  examples: [
    {
      title: "Run Trace",
      controls: [],
      registry: [
        "run-trace"
      ],
    }
  ],
  registry: [
    "run-trace"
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
          name: "agent / defaultAgent / onAgentChange",
          type: "string | null / … / (id | null) => void",
          default: "null (all)",
          description: "The agent whose calls show; controlled or not. Picking the same agent again clears it."
        },
        {
          name: "maxHeight",
          type: "number",
          default: "380",
          description: "Trace body height in px before it scrolls."
        },
        {
          name: "title",
          type: "string",
          default: "\"Trace\"",
          description: "Heading; shows the picked agent's name after it."
        },
        {
          name: "lazy",
          type: "boolean",
          default: "true",
          description: "Mount the heavy panel when it comes within 400px of the viewport. A same-height skeleton holds the place, so a page captured early is never blank. Turn it off for stills and server rendering."
        },
        {
          name: "Rail",
          type: "-",
          description: "Every agent with its status, what it is doing now or last did, and its spend; the ones that need you first. From 900px wide it is a left column; below that it sits above the trace."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Finding out what a run did and who did it: every call in order, filtered to one agent with a click.",
    "Spotting the failed call and the retry that followed it."
  ],
  whenNotToUse: [
    "A trace without the agents beside it: use the waterfall alone: use [Trace Waterfall](/docs/trace-waterfall).",
    "The run's status and spend at a glance: use [Run Overview](/docs/run-overview)."
  ]
};

export default meta;
