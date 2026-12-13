import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-lanes",
  title: "Agent Lanes",
  description: "Where every agent is right now: a lane per agent, one block per task growing into “now”, dotted hand-offs between agents, and approvals right on the block. Open a block to see what it did, or to approve it.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "See every agent now",
    "Spot overlapping tasks",
    "Approve from the timeline",
    "Trace a hand-off",
    "Review a finished run"
  ],
  examples: [
    {
      title: "Agent Lanes",
      controls: [
        "Window",
        "60s 2m 5m",
        "Agents",
        "4 agents 6 agents 9 agents",
        "Run the simulation"
      ],
      registry: [
        "agent-lanes"
      ],
    }
  ],
  registry: [
    "agent-lanes"
  ],
  props: [
    {
      rows: [
        {
          name: "run",
          type: "AgentRun",
          description: "Read actors, tasks, spans and approvals from a run; decisions are emitted back to it."
        },
        {
          name: "actors / tasks / spans / approvals",
          type: "arrays",
          default: "[]",
          description: "Plain data instead of a run."
        },
        {
          name: "window",
          type: "number",
          default: "600000",
          description: "Visible time range in ms, ending now (10 minutes)."
        },
        {
          name: "selectedTaskId",
          type: "string | null",
          description: "Highlights a block."
        },
        {
          name: "onTaskSelect",
          type: "(task) => void",
          description: "Called when a block is opened."
        },
        {
          name: "onDecision",
          type: "(approval, decision) => void",
          description: "Called when a waiting task is approved or denied."
        },
        {
          name: "header",
          type: "string | false",
          default: "\"Agents\"",
          description: "Header title, or false to hide it."
        }
      ]
    }
  ],
  handles: [
    "Draws one lane per agent with one block per task, and packs overlapping tasks of the same agent onto separate rows.",
    "Slides the whole time strip left on every frame, so running blocks grow into now without re-rendering React.",
    "Shows the last 10 minutes by default and takes any range in ms through the window prop, with the axis ticks relabelled in minutes or seconds.",
    "Draws a dotted line from the end of one task to the start of the next when a task hands work to another agent.",
    "Opens a popover from a block with its status, duration and tools touched, and Approve and Deny when the task is waiting on you.",
    "Holds time still while the pointer or focus is inside the lanes or a popover is open, so a block does not move under your cursor."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. It paints as it is",
      timing: "none"
    },
    {
      state: "Time passes",
      moves: "Blocks slide left and running blocks grow into now",
      timing: "none"
    },
    {
      state: "Block hover",
      moves: "Brightness and shadow change",
      timing: "120ms, ease out"
    },
    {
      state: "Open a block",
      moves: "A popover shows its status and, if waiting, the decision buttons",
      timing: "none"
    },
    {
      state: "Approve or Deny",
      moves: "The block turns running or failed at once",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. Approve and Deny in the block popover are its buttons."
    },
    {
      slug: "approval-prompt",
      title: "Approval prompt",
      note: "Pairs with it: the lanes mark the waiting block, the prompt lists the request in full."
    },
    {
      slug: "agent-graph",
      title: "Agent graph",
      note: "Pairs with it: the graph shows the links, the lanes show the same agents over time."
    }
  ],
  notes: [
    {
      title: "Usage",
      paragraphs: [
        "Tool calls made by an agent while a task runs show up as the logos on its block. A task linked to a pending approval (`approval.request` with `task`) turns into “Needs you” and can be approved from its popover."
      ]
    },
    {
      title: "Motion and accessibility",
      paragraphs: [
        "Blocks slide with a GPU transform at the display's frame rate; React only re-renders when data changes. Time stands still while you hover or a popover is open, so blocks are easy to click.",
        "Every block is a button naming agent, task, state and time; Enter opens its popover, Escape closes it and returns focus. The running / needs-you counts sit in a polite live region."
      ]
    }
  ],
  whenToUse: [
    "Following several agents working in parallel, one lane each, as their tasks grow toward now.",
    "Spotting where agents wait on each other: hand-offs and approvals show up as blocks in the lane."
  ],
  whenNotToUse: [
    "Debugging one slow or failing call with its input and output: use [Trace Waterfall](/docs/trace-waterfall).",
    "Moving work between stages like a task board: use [Agent Board](/docs/agent-board).",
    "A single agent: a lane chart with one row says little: use [Agent Monitor](/docs/agent-monitor)."
  ]
};

export default meta;
