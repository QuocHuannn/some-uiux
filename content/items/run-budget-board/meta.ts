import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "run-budget-board",
  title: "Run Budget and Board",
  description: "The run's spend split by agent beside its task board in three lanes: Running, Needs you and Done. A lane with no card is left out.",
  section: "Blocks",
  category: "Operations",
  usedFor: [],
  examples: [
    {
      title: "Run Budget and Board",
      controls: [],
      registry: [
        "run-budget-board"
      ],
    }
  ],
  registry: [
    "run-budget-board"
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
          name: "budget / warnAt",
          type: "number (USD) / 0..1",
          default: "1 / 0.8",
          description: "The meter's total and the share where it warns."
        },
        {
          name: "title",
          type: "string",
          default: "\"Tasks\"",
          description: "The board's heading."
        },
        {
          name: "lazy",
          type: "boolean",
          default: "true",
          description: "Mount the heavy panel when it comes within 400px of the viewport. A same-height skeleton holds the place, so a page captured early is never blank. Turn it off for stills and server rendering."
        },
        {
          name: "RUN_LANES",
          type: "KanbanColumn[]",
          default: "Running, Needs you, Done",
          description: "The three lanes. The board is AgentBoard with hideEmpty, so a lane with no card is left out until it has one."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Seeing how a run is spending next to the work it is doing: spend by agent, then Running, Needs you and Done.",
    "Giving a person one place to approve what is waiting on them."
  ],
  whenNotToUse: [
    "A kanban board of your own tasks, with no run behind it: use [Kanban Board](/docs/kanban-board).",
    "Credits and limits against a plan: use [Usage Meter](/docs/usage-meter)."
  ]
};

export default meta;
