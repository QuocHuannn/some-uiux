import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "capability-ladder",
  title: "Capability Ladder",
  description: "What an agent team cannot do yet, and how far each gap got on the same four rungs: reuse, install, build, hire. Four segments and a state per gap, and the steps behind it one click away.",
  section: "Blocks",
  category: "Operations",
  usedFor: [
    "What an agent team cannot do yet",
    "Tool and skill requests",
    "Build or buy decisions by agents",
    "Hiring a new agent",
    "Weekly capability review"
  ],
  examples: [
    {
      title: "Capability Ladder",
      controls: [
        "One open at a time"
      ],
      registry: [
        "capability-ladder"
      ],
    },
    {
      title: "On a phone",
      controls: [],
      registry: [
        "capability-ladder"
      ],
    }
  ],
  registry: [
    "capability-ladder"
  ],
  props: [
    {
      rows: [
        {
          name: "gaps",
          type: "Gap[]",
          description: "A gap has id, title and steps (rung, state, text). Rungs are reuse, install, build, hire; states are done, skipped, active, waiting, failed, pending. A rung that is missing is pending. label overrides the label read from the steps."
        },
        {
          name: "open / defaultOpen",
          type: "string[]",
          default: "[]",
          description: "The open gaps by id, controlled or kept by the block."
        },
        {
          name: "onOpenChange",
          type: "(open) => void",
          description: "Every open or close."
        },
        {
          name: "single",
          type: "boolean",
          default: "false",
          description: "Keep at most one gap open."
        },
        {
          name: "note",
          type: "(gap) => ReactNode",
          description: "A line under an open gap's rungs, e.g. why a rung was skipped."
        },
        {
          name: "title",
          type: "ReactNode | false",
          default: "\"Gaps in progress\"",
          description: "The heading, with the count of gaps and how many are closed."
        },
        {
          name: "rule",
          type: "ReactNode | false",
          default: "the ladder and installs ask first",
          description: "The line under the list."
        },
        {
          name: "gapStatus(gap)",
          type: "function",
          description: "The state (working, needs-you, closed, stuck, queued), the label and the rung, for your own views."
        }
      ]
    }
  ],
  handles: [
    "Puts every gap on the same four rungs in order: reuse what the team has, install a tool, build one, hire a new agent.",
    "Draws the rungs as four segments (done, skipped, working, waiting on you, failed, not reached) and says the same in text for screen readers.",
    "Reads the gap's state and label from its rungs (Building, Needs you, Hired a bot), so your data only says what happened on each rung.",
    "Puts a person first: a rung that waits on you wins over one in progress, and the label turns amber.",
    "Opens a gap to show each rung with the Agent Plan's step marker and what the agent said about it, plus a note of your own.",
    "Ends with the rule the team works under: installs always ask you first."
  ],
  states: [
    {
      state: "First render",
      moves: "Rows and segments as they are; open rows are open",
      timing: "none"
    },
    {
      state: "Open a gap",
      moves: "The steps fold open and the chevron turns",
      timing: "180ms, ease out"
    },
    {
      state: "A rung changes",
      moves: "Its segment changes colour",
      timing: "120ms"
    },
    {
      state: "Reduced motion",
      moves: "Rows open and colours change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "agent-plan",
      title: "Agent Plan",
      note: "Its step marker draws each rung."
    },
    {
      slug: "decision-stack",
      title: "Decision Stack",
      note: "Where a gap that needs you becomes a question."
    },
    {
      slug: "bot-roster",
      title: "Bot Roster",
      note: "Where a hired agent shows up, on trial."
    },
    {
      slug: "template-agent-team-brief",
      title: "Agent Team Brief",
      note: "The whole morning page."
    }
  ],
  notes: [],
  whenToUse: [
    "Showing what an agent team cannot do yet and how far each gap got: reuse, install, build, hire.",
    "A place where installs and new agents wait on a person, next to the work in progress."
  ],
  whenNotToUse: [
    "The steps of one plan an agent is running: use [Agent Plan](/docs/agent-plan).",
    "Tools and servers already connected: use [MCP Servers](/docs/mcp-servers)."
  ]
};

export default meta;
