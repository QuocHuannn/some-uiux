import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-agent-team-brief",
  title: "Agent Team Brief",
  description: "A morning brief for a team of autonomous agents: the calls only you can make, the gaps the team is closing on the reuse, install, build, hire ladder, and the team with its autonomy switch and the agents on trial.",
  section: "Templates",
  category: "Agent ops",
  usedFor: [
    "Morning brief for autonomous agents",
    "Agent team home page",
    "Overnight run summary",
    "Human in the loop inbox",
    "Ops page for a small agent team"
  ],
  examples: [
    {
      title: "Agent Team Brief",
      controls: [],
      registry: [
        "template-agent-team-brief"
      ],
    }
  ],
  registry: [
    "template-agent-team-brief"
  ],
  props: [
    {
      rows: [
        {
          name: "when / headline",
          type: "ReactNode",
          default: "a Wednesday morning",
          description: "The small line and the headline."
        },
        {
          name: "decisions / gaps / bots",
          type: "Decision[] / Gap[] / TeamBot[]",
          default: "the demo team",
          description: "The data. The queue is kept by the template from decisions."
        },
        {
          name: "onDecide",
          type: "(decision, choice) => void",
          description: "Every decision, after the template updated its queue."
        },
        {
          name: "defaultAutonomy / onAutonomyChange",
          type: "boolean / (on) => void",
          default: "true",
          description: "The autonomy switch, shared by the strip and the roster."
        },
        {
          name: "period",
          type: "string",
          default: "\"overnight\"",
          description: "Appended to the spend in the tally and the roster."
        },
        {
          name: "breadcrumbs",
          type: "string[]",
          default: "Team / Morning brief",
          description: "The trail in the top bar."
        },
        {
          name: "defaultOpenGaps",
          type: "string[]",
          default: "the first gap",
          description: "Gaps open at first."
        },
        {
          name: "gapNote",
          type: "(gap) => ReactNode",
          default: "the demo note",
          description: "A line under an open gap."
        },
        {
          name: "embedded",
          type: "boolean",
          default: "false",
          description: "No main or aside landmark and an h2 headline, for a page inside another page."
        }
      ]
    }
  ],
  handles: [
    "Opens on a headline and one tally line that adds up: decided, gaps closed and what the team spent.",
    "Puts the decisions first (Decision Stack), then the gaps the team is closing (Capability Ladder), with the team in a rail (Bot Roster).",
    "Keeps its own queue and autonomy switch, seeded from the props, and reports each change, so it works out of the box and wires to your store.",
    "Moves the rail under the page on a phone and puts a strip with the faces and the autonomy switch at the top.",
    "Keeps every name and number in one data file for a made-up team after one night; the two gaps that need you are two of the decisions."
  ],
  states: [
    {
      state: "First render",
      moves: "Everything as it is; the gap being built is open",
      timing: "none"
    },
    {
      state: "Decide",
      moves: "The next card rises, the tally moves one segment",
      timing: "180ms, 120ms"
    },
    {
      state: "Reduced motion",
      moves: "Everything changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "decision-stack",
      title: "Decision Stack",
      note: "The calls waiting on you."
    },
    {
      slug: "capability-ladder",
      title: "Capability Ladder",
      note: "The gaps the team is closing."
    },
    {
      slug: "bot-roster",
      title: "Bot Roster",
      note: "The team, autonomy and the agents on trial."
    },
    {
      slug: "template-agent-ops",
      title: "Agent Ops",
      note: "For one run in depth: the graph, the trace and the budget."
    }
  ],
  notes: [],
  whenToUse: [
    "A morning page for a team of autonomous agents: decisions first, then the gaps they are closing, then the team.",
    "A starting point for a human-in-the-loop home where the agents ask and the person answers from the keyboard."
  ],
  whenNotToUse: [
    "One run in depth: graph, trace and budget: use [Agent Ops Template](/docs/template-agent-ops).",
    "Everything agents wait on, as an inbox: use [Agent Inbox](/docs/agent-inbox)."
  ]
};

export default meta;
