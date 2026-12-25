import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "schedule-assistant",
  title: "Schedule Assistant",
  description: "An agent that finds a meeting time and shows its work: the ask, its steps and tool calls, three ranked slots with a one-line reason and everyone's local time, the days it ruled out struck through, an approval before any invite goes out, and the event in the day's agenda. findSlots does the ranking across time zones; the block never reads a calendar or sends anything itself.",
  section: "Blocks",
  category: "Workspace",
  usedFor: [],
  examples: [
    {
      title: "Schedule Assistant",
      controls: [
        "Start over"
      ],
      registry: [
        "schedule-assistant"
      ],
    },
    {
      title: "Invites sent",
      controls: [],
      registry: [
        "schedule-assistant"
      ],
    }
  ],
  registry: [
    "schedule-assistant"
  ],
  props: [
    {
      rows: [
        {
          name: "prompt",
          type: "string",
          description: "What the person asked, shown as their message."
        },
        {
          name: "plan",
          type: "PlanStep[]",
          description: "The agent's steps, live or done (AgentPlan)."
        },
        {
          name: "planTitle / planCollapsed",
          type: "string / boolean",
          default: "\"Find a time\" / false",
          description: "The plan's heading, and whether it starts folded."
        },
        {
          name: "tools / actors",
          type: "Span[] / Actor[]",
          description: "Tool calls behind the steps, folded under the plan (ToolCallGroup)."
        },
        {
          name: "proposals",
          type: "SlotProposal[]",
          description: "Ranked slots, best first: start, end, reason and each person's local time. findSlots makes them."
        },
        {
          name: "conflicts",
          type: "SlotConflict[]",
          default: "[]",
          description: "Times ruled out, struck through with the reason."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "string",
          default: "the first",
          description: "The picked slot's id."
        },
        {
          name: "invite",
          type: "(slot) => { title, detail?, sent? }",
          description: "What the approval asks, the invite preview, and the line once sent."
        },
        {
          name: "status",
          type: "\"proposing\" | \"sent\"",
          default: "own state",
          description: "Control it to show the sent state; otherwise it moves on after onApprove."
        },
        {
          name: "onApprove",
          type: "(slot) => void | Promise",
          description: "The person approved. Send the invites here."
        },
        {
          name: "onDeny / onUndo",
          type: "(slot) => void",
          description: "Declined; Undo on the sent line."
        },
        {
          name: "agenda / eventTitle / people",
          type: "AgendaEvent[] / string / AgendaPerson[]",
          description: "The picked day's agenda beside the thread (from 760px), with the new event in it."
        },
        {
          name: "timeZone",
          type: "string",
          default: "the viewer's",
          description: "The asker's IANA zone; slots are written in it. Server HTML shows UTC until the browser reads the viewer's zone."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "An assistant that finds a time for several people across time zones and asks before it sends invites.",
    "Showing why each proposed slot was ranked where it is."
  ],
  whenNotToUse: [
    "Someone booking a time with one person: use [Booking Card](/docs/booking-card).",
    "An agent action that is not about time: use [Approval Prompt](/docs/approval-prompt)."
  ]
};

export default meta;
