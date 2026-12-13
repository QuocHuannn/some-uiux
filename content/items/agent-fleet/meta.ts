import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-fleet",
  title: "Agent Fleet",
  description: "Every main agent at a glance: what it is working on, its tools, spend and clock, and how its sub-agents are doing. Open one to see its tree, and approve or retry right there.",
  section: "Blocks",
  category: "Operations",
  usedFor: [
    "Many agents at a glance",
    "Approve from a list",
    "Retry failed agents",
    "Track fleet spend",
    "Drill into sub-agents"
  ],
  examples: [
    {
      title: "Agent Fleet",
      controls: [
        "Layout",
        "List Grid",
        "Run the simulation",
        "Ask for approval Toggle a failure"
      ],
      registry: [
        "agent-fleet"
      ],
    },
    {
      title: "Grid",
      controls: [],
      registry: [
        "agent-fleet"
      ],
    }
  ],
  registry: [
    "agent-fleet"
  ],
  props: [
    {
      rows: [
        {
          name: "runs",
          type: "AgentRun[]",
          description: "One row (or card) per run. The root agent is the row; other agents nest under the agent that first called them. Tasks become steps, pending approvals make an agent Needs you."
        },
        {
          name: "agents",
          type: "FleetAgent[]",
          description: "Or plain data: { id, name, model?, icon?, state, task?, tools?, spend?, startedAt?, endedAt?, request?, error?, steps?, children? }. Shown before run cards."
        },
        {
          name: "state",
          type: "\"queued\" | \"running\" | \"waiting\" | \"done\" | \"failed\" | \"stopped\"",
          description: "Spelled out as Queued, Running, Needs you, Done, Failed, Stopped (queued and stopped are muted)."
        },
        {
          name: "layout",
          type: "\"list\" | \"grid\"",
          default: "\"list\"",
          description: "List: one agent per row in a single column (mark, name and model, current task, status, needs you, spend, clock; the numbers line up). From 520 to 820px wide the clock is left out and needs you goes under the task; below 520px a row takes two lines. Grid: cards side by side, as many columns as there are agents up to the width."
        },
        {
          name: "open / defaultOpen / onOpenChange",
          type: "string | null",
          default: "null",
          description: "Id of the main agent whose sub-agents are open, one at a time. List: the tree unfolds right under its row, hanging from the row's mark by guide lines drawn in each row's own box. Grid: its own row under that card's row (the other cards dim), with connectors that grow from the parent into each child."
        },
        {
          name: "Depth",
          type: "-",
          description: "Children and grandchildren show inline; deeper agents collapse into a \"N sub-agents ›\" chip (amber / red when something below needs you or failed). The chip, Enter or → drills in, with a breadcrumb; ← or Backspace goes back up. \"Expand all\" shows up to 4 levels."
        },
        {
          name: "Tasks",
          type: "-",
          description: "Click a sub-agent (or Space / Enter on it) for a Tasks popover under the card: tool, title, duration, live running and failed rows, Approve / Reject for a waiting one. A bottom sheet below 640px."
        },
        {
          name: "onSelect",
          type: "(agent) => void",
          description: "A card was clicked."
        },
        {
          name: "onResolve",
          type: "(agent, action) => void",
          description: "Shows Approve / Reject on waiting agents and Retry / Dismiss on failed ones. For run agents, approve / reject also emit approval.resolve."
        },
        {
          name: "density",
          type: "\"compact\" | \"comfortable\"",
          default: "\"compact\"",
          description: "Compact: 14px titles, 14px padding, cards at least 248px wide, so 3-4 a row on a wide page, 2 at tablet width and 1 on a phone. Comfortable: 16px titles, 20px padding, cards from 320px."
        },
        {
          name: "now",
          type: "number",
          default: "ticks",
          description: "Clock time in ms. By default it ticks every second while anything is live."
        },
        {
          name: "formatCost",
          type: "(usd) => string",
          default: "formatUsd",
          description: "Card spend (agent + sub-agents) and the totals."
        },
        {
          name: "title / className",
          type: "ReactNode / string",
          default: "\"Fleet\" / -",
          description: "Heading above the totals bar."
        },
        {
          name: "aria-label",
          type: "string",
          default: "the title",
          description: "The region's name for screen readers. With two fleets on one page, give each its own."
        },
        {
          name: "Summary",
          type: "-",
          description: "One quiet line: agents / sub-agents, running, needs you, cost (whole trees, any depth). Running and needs-you changes are announced politely."
        },
        {
          name: "Keyboard",
          type: "-",
          description: "Main rows and cards are buttons (aria-expanded, aria-controls); in the list ↑ ↓ Home End move between rows. The tree (role=tree, real aria-level): ↑ ↓ Home End move, → drills into a collapsed agent, ← goes to the parent or back up, Enter / Space opens Tasks, Esc closes and returns to the card."
        }
      ]
    }
  ],
  handles: [
    "Lists one card per main agent with its model logo, task, state, spend and clock, in a single column or a grid through layout.",
    "Totals the fleet in the header, such as how many agents are running, and takes title={null} when your page already has a heading.",
    "Unfolds a sub-agent tree under the open agent with wires between parents and children, showing two levels inline and collapsing deeper ones.",
    "Adds Approve and Reject to waiting agents and Retry and Dismiss to failed ones when you pass onResolve, and emits approval.resolve on the run.",
    "Opens a sub-agent's tasks in a popover, or in a dialog sheet below 640px.",
    "Moves between rows with Up, Down, Home and End, opens one with Enter or Space, and builds cards from runs, so each run's root agent is a card."
  ],
  states: [
    { state: "First render", moves: "Nothing. The cards paint as they are", timing: "none" },
    { state: "Open a tree", moves: "Nodes slide in from the left, up to 10 of them", timing: "180ms, ease out" },
    { state: "Drill into a sub-agent", moves: "The tree slides to its new root", timing: "280ms, ease out" }
  ],
  worksWith: [
    { slug: "status-dot", title: "Status dot", note: "Installed with it. Marks the state of each agent." },
    { slug: "dialog", title: "Dialog", note: "Installed with it. Holds the approval answer and the tasks sheet on small screens." },
    { slug: "toggle-group", title: "Toggle group", note: "Installed with it. Its Toggle sits on the expand control." },
    { slug: "agent-monitor", title: "Agent monitor", note: "Pairs with it: pick an agent in the fleet, then follow its steps in the monitor." }
  ],
  notes: [],
  whenToUse: [
    "An overview of many main agents: model, task, tools, state, spend and clock per card, with totals on top.",
    "Approving or retrying sub-agents without leaving the overview."
  ],
  whenNotToUse: [
    "Following one agent closely: use [Agent Monitor](/docs/agent-monitor).",
    "Agents passing one piece of work along in order: use [Agent Handoff](/docs/agent-handoff)."
  ]
};

export default meta;
