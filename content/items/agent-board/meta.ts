import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-board",
  title: "Agent Board",
  description: "The run as a board. Agent tasks move themselves from Running to Needs review to Done; approve right on the card, and keep your own cards alongside them.",
  section: "Blocks",
  category: "Operations",
  usedFor: [],
  examples: [
    {
      title: "Agent Board",
      controls: [
        "Run the simulation Failed column",
        "Ask for approval Toggle a failure"
      ],
      registry: [
        "agent-board"
      ],
    }
  ],
  registry: [
    "agent-board"
  ],
  props: [
    {
      rows: [
        {
          name: "run",
          type: "AgentRun",
          description: "Tasks and approvals to show; decisions are emitted back to it."
        },
        {
          name: "cards / defaultCards / onCardsChange",
          type: "KanbanCard[] / … / (cards) => void",
          default: "[]",
          description: "People's own cards. Only these come back from onCardsChange."
        },
        {
          name: "people",
          type: "KanbanPerson[]",
          description: "Extra people for your cards, merged with the run's agents and humans."
        },
        {
          name: "columns",
          type: "KanbanColumn[]",
          default: "Queued, Running, Needs review, Done",
          description: "Agent work goes to the ids queued, running, review, done and failed."
        },
        {
          name: "hideEmpty",
          type: "boolean",
          default: "false",
          description: "Leave out columns with no card, so a quiet board is not a row of empty lanes. A column comes back as soon as a card lands in it."
        },
        {
          name: "failedColumn",
          type: "boolean",
          default: "false",
          description: "Failed tasks get their own column instead of a red card in Done."
        },
        {
          name: "expectedDuration",
          type: "number | (task) => number | undefined",
          description: "Shows progress on running cards (held under 95%); without it the bar is indeterminate."
        },
        {
          name: "onApprove / onDeny",
          type: "(approval) => void",
          default: "emit approval.resolve",
          description: "Handle decisions yourself."
        },
        {
          name: "onCardOpen / detail",
          type: "(card, { task?, approval? }) => void / boolean",
          default: "- / true without onCardOpen",
          description: "A card was opened; agent cards come with what's behind them. Without onCardOpen a TaskDetail sheet opens: steps, activity, files, Approve / Deny / Retry."
        },
        {
          name: "onRetry / onOpenInRun",
          type: "(task) => void",
          description: "Retry on failed cards (and in the sheet); “Open in run” in the sheet."
        },
        {
          name: "summary / surface / columnMinWidth",
          type: "ReactNode / \"none\" | \"panel\" / number",
          default: "totals / \"none\" / 210",
          description: "Header text (default “3 agents working · 1 needs you · $0.54”), the outer surface, and the narrowest column before scrolling."
        },
        {
          name: "onAddCard",
          type: "(column, title) => void",
          default: "adds your own card",
          description: "From “Add card” at the bottom of open columns."
        },
        {
          name: "groupBy / defaultGroupBy / onGroupByChange",
          type: "\"status\" | \"assignee\"",
          default: "\"status\"",
          description: "Assignee shows a lane per agent and person."
        },
        {
          name: "maxDone",
          type: "number",
          default: "12",
          description: "How many finished agent cards to keep, newest first."
        },
        {
          name: "title / actions",
          type: "ReactNode",
          default: "\"Board\"",
          description: "Header text and its right side."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Showing a run's tasks as columns (Running, Needs review, Done) with approvals on the card.",
    "Teams that already think in boards and want agents' work in the same shape."
  ],
  whenNotToUse: [
    "A general task board for people, with WIP limits and swimlanes: use [Kanban Board](/docs/kanban-board).",
    "Timing and nesting of calls: use [Trace Waterfall](/docs/trace-waterfall)."
  ]
};

export default meta;
