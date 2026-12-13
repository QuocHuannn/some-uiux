import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-handoff",
  title: "Agent Handoff",
  description: "The run as a relay: which agent handed what to whom, the context that went along and what got lost on the way. Each new hand-off sends a light down the rail; drag a card forward to give it to someone later.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Show who passed what",
    "Reassign a hand-off",
    "Spot lost context",
    "Follow a relay of agents",
    "Review a pipeline"
  ],
  examples: [
    {
      title: "Agent Handoff",
      controls: [
        "Run the simulation"
      ],
      registry: [
        "agent-handoff"
      ],
    }
  ],
  registry: [
    "agent-handoff"
  ],
  props: [
    {
      rows: [
        {
          name: "run",
          type: "AgentRun",
          description: "Agents (with description, model, spend), tasks and tool calls; ended tasks with handoffTo become handoffs."
        },
        {
          name: "actors / tasks / approvals / spans",
          type: "arrays",
          default: "[]",
          description: "Plain data instead of a run."
        },
        {
          name: "handoffs",
          type: "Handoff[]",
          default: "from tasks",
          description: "{ id, from, to, title, summary?, at, items, task? } - richer data; you then own reassigning and restoring."
        },
        {
          name: "items",
          type: "(task) => HandoffItem[] | undefined",
          default: "task.handoffItems",
          description: "Context passed with a handoff, { id, label, kind?: file | note | data | link, lost?: { reason } }."
        },
        {
          name: "order",
          type: "string[]",
          default: "first appearance",
          description: "Relay order of agent ids; the rest follow."
        },
        {
          name: "verb",
          type: "(agent, task) => string | undefined",
          default: "\"Working\"",
          description: "Short word next to an agent's current task, e.g. “Drafting”."
        },
        {
          name: "onAssign",
          type: "(handoff, agent) => void",
          description: "A handoff was moved onto a later agent (forward only)."
        },
        {
          name: "onRestore",
          type: "(handoff, item) => void",
          default: "emit task.item.restore",
          description: "“Add back” on a lost item. With a run the event is emitted for you; this is called as well."
        },
        {
          name: "onOpen",
          type: "(handoff) => void",
          description: "Enter on a handoff card."
        },
        {
          name: "laneHeight",
          type: "number",
          default: "300",
          description: "Max height of a lane before it scrolls; the bottom fades while there's more."
        },
        {
          name: "title",
          type: "ReactNode | false",
          default: "false",
          description: "Optional header with a handoff count."
        }
      ]
    }
  ],
  handles: [
    "Puts agents in relay order, from the order prop first and then by first appearance, with a lane for each.",
    "Builds a handoff card from each ended task that has handoffTo, or from your own handoffs prop, listing the context items it carried.",
    "Marks an item as lost with a tooltip giving the reason, and an Add back action that calls onRestore and emits task.item.restore on a run.",
    "Draws a connector between the giving and receiving agent and runs a light along it once when a new hand-off arrives.",
    "Reassigns a handoff forward only: drag it onto a later agent, or press Space, Left or Right and Space again, with Escape to cancel and a spoken hint.",
    "Shows each receiving agent's status as todo, working, done or warning, with a spinner and your verb, Working by default, next to its current task."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. Lanes and cards paint as they are",
      timing: "none"
    },
    {
      state: "New hand-off",
      moves: "The card rises into its lane",
      timing: "280ms, ease out"
    },
    {
      state: "Lost items open",
      moves: "The list rises under the card",
      timing: "180ms, ease out"
    },
    {
      state: "Card hover or drag",
      moves: "Shadow and scale change",
      timing: "180ms, ease out"
    },
    {
      state: "Connector highlights",
      moves: "The line thickens",
      timing: "280ms, ease in-out"
    },
    {
      state: "Row hover",
      moves: "Text and background colour change",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "New cards and lists appear at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "spinner",
      title: "Spinner",
      note: "Installed with it. Marks an agent that is still working on a handed task."
    },
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Installed with it. Explains why a context item was lost."
    },
    {
      slug: "agent-lanes",
      title: "Agent lanes",
      note: "Pairs with it: the lanes show hand-offs in time, this shows what each one carried."
    }
  ],
  notes: [],
  whenToUse: [
    "Pipelines where work passes from agent to agent and you need to show what context went along and what was lost.",
    "Letting a person reassign the next step by drag or keyboard."
  ],
  whenNotToUse: []
};

export default meta;
