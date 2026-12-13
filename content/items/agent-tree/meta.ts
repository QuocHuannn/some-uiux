import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-tree",
  title: "Agent Tree",
  description: "Who started whom, as a tree you can approve and retry in: each agent's state, live clock, tasks and the cost of everything under it.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [],
  examples: [
    {
      title: "Agent Tree",
      controls: [
        "Play the script",
        "Restart"
      ],
      registry: [
        "agent-tree"
      ],
    },
    {
      title: "Fold finished branches",
      controls: [],
      registry: [
        "agent-tree"
      ],
    },
    {
      title: "Credits instead of dollars",
      controls: [],
      registry: [
        "agent-tree"
      ],
    },
    {
      title: "List layout",
      controls: [
        "Density",
        "Compact Roomy"
      ],
      registry: [
        "agent-tree"
      ],
    },
    {
      title: "From a live run",
      controls: [
        "Run the simulation",
        "Ask for approval Toggle a failure"
      ],
      registry: [
        "agent-tree"
      ],
    }
  ],
  registry: [
    "agent-tree"
  ],
  props: [
    {
      rows: [
        {
          name: "run",
          type: "AgentRun",
          description: "Follow a live run: the root agent on top, every other agent under the agent that sent it its first span. Agents appear as they are started; state, activity, spend, tools, the current task and open approvals come from the run."
        },
        {
          name: "nodes",
          type: "AgentTreeNode[]",
          description: "Or pass the tree: { id, name, role?, model?, state?, activity?, task?, tools?, startedAt?, endedAt?, cost?, tasks?, children? }. Ignored when run is set."
        },
        {
          name: "node.context / contextLimit",
          type: "number / number",
          description: "Tokens in the context window and its size: a bar on the card and a meter column in the list, amber from 80%, red from 95%."
        },
        {
          name: "node.paused",
          type: "boolean",
          description: "A person stopped it for now: the badge reads Paused and Resume brings it back."
        },
        {
          name: "handoffs",
          type: "{ id, from, to, at?, summary? }[]",
          description: "Work passed between agents. A new id plays once: a dot travels the connectors from sender to receiver (up to the agent both descend from, then down) and the receiver's card answers; the list flashes the receiving row. Nothing plays on mount or on a re-render with the same ids. Every new handoff is announced."
        },
        {
          name: "onSteer",
          type: "(node, action, message?) => void",
          description: "Steering by state: running offers Pause, Stop, Message; paused Resume, Stop, Message; waiting Approve, Decline; failed Retry, Message; queued Stop. Approve and decline also call onResolve and resolve a run's approval; retry also calls onResolve."
        },
        {
          name: "icon",
          type: "(node) => ReactNode | null",
          description: "Your own mark for an agent, in place of its model's logo. Return null to keep the default."
        },
        {
          name: "details",
          type: "boolean",
          default: "true",
          description: "A click or Enter opens the agent's details in a side panel: task, what it is doing, model, running time, tokens, spend, tools, context, the last handoff, steering and a message box. Escape closes it."
        },
        {
          name: "layout",
          type: "\"org\" | \"list\"",
          default: "\"org\"",
          description: "Org: the root on top, its sub-agents in a row joined by a bus, deeper agents on a rail under their parent. List: one row per agent. Org becomes the list below 640px of width."
        },
        {
          name: "density",
          type: "\"compact\" | \"roomy\"",
          default: "\"compact\"",
          description: "List layout only. Compact: one line per agent. Roomy: role and model on a second line."
        },
        {
          name: "title",
          type: "ReactNode | false",
          default: "\"Agents\"",
          description: "Heading with the counts (agents, working, needs you), a failed menu that jumps to each failed agent, and the total spend. false hides it."
        },
        {
          name: "onResolve",
          type: "(node, action: \"approve\" | \"deny\" | \"retry\") => void",
          description: "Approve / Deny on waiting agents, Retry on failed ones. In run mode approve and deny also resolve the run's approval."
        },
        {
          name: "onSelect / selectedId",
          type: "(node) => void / string",
          description: "Click or Enter on an agent; the selected one is highlighted (aria-selected)."
        },
        {
          name: "defaultCollapsed / foldFinished",
          type: "string[] / boolean",
          default: "[] / false",
          description: "Branches folded at first; foldFinished also folds every branch whose agents have all finished. A folded card counts what it hides and flags failed or waiting agents in it."
        },
        {
          name: "formatSpend",
          type: "(usd) => string",
          default: "formatUsd",
          description: "Spend format, for credits or tokens (formatCost still works)."
        },
        {
          name: "now",
          type: "number",
          description: "Fixes the clock (tests, screenshots)."
        },
        {
          name: "Cards",
          type: "-",
          description: "Fixed slots, so a changing text or number never moves a card: the header (logo, name and model, state badge), two lines of tools and task, one status line (what it is doing, its question or its failure), the context bar, then the branch spend (its own share in the tooltip), the clock and the steering for its state."
        },
        {
          name: "Motion",
          type: "-",
          description: "New agents grow in under their parent and their line draws in; folding slides the other cards into place. Instant with reduced motion."
        },
        {
          name: "a11y",
          type: "role=tree",
          description: "Arrow keys move to the nearest card in that direction (list: ↑ ↓, → opens, ← closes), Home / End, Enter selects, Space folds. One agent is tabbable; Tab from it reaches its Approve / Retry buttons."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Runs where an orchestrator starts sub-agents and you want the hierarchy at a glance: state, tools, task, clock and what each branch costs.",
    "Acting on a branch in place: approve or retry on the card, jump to failures from the header, fold finished branches away.",
    "Narrow panels: the same component becomes an indented list below 640px."
  ],
  whenNotToUse: [
    "Seeing calls against time: use [Trace Waterfall](/docs/trace-waterfall).",
    "Several independent main agents side by side, each as a card: use [Agent Fleet](/docs/agent-fleet).",
    "Who talks to whom, including tools and people, rather than who started whom: use [Agent Graph](/docs/agent-graph)."
  ]
};

export default meta;
