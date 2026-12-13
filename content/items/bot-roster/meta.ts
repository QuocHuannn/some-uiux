import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "bot-roster",
  title: "Bot Roster",
  description: "The agents on a team at a glance: a face, a status, what each did and spent, an autonomy switch, and the agents on trial in their own group with their limits and a spend meter.",
  section: "Blocks",
  category: "Operations",
  usedFor: [
    "The agents on a team",
    "Autonomy on or off",
    "Agents on trial with limits",
    "Spend per agent",
    "A phone header with the team"
  ],
  examples: [
    {
      title: "Bot Roster",
      controls: [
        "Autonomy Rows open a page"
      ],
      registry: [
        "bot-roster"
      ],
    },
    {
      title: "As a strip",
      controls: [],
      registry: [
        "bot-roster"
      ],
    }
  ],
  registry: [
    "bot-roster"
  ],
  props: [
    {
      rows: [
        {
          name: "bots",
          type: "TeamBot[]",
          description: "id, name, hue (any CSS colour), and optionally line, status (working, idle, at-cap, needs-you, paused), spend and trial (day, days, cap, access)."
        },
        {
          name: "autonomy / defaultAutonomy",
          type: "boolean",
          description: "The autonomy switch, controlled or kept by the block. With neither, no switch."
        },
        {
          name: "onAutonomyChange",
          type: "(on) => void",
          description: "Every switch."
        },
        {
          name: "autonomyNote",
          type: "ReactNode",
          default: "what autonomy means",
          description: "The line under Autonomy on."
        },
        {
          name: "showAutonomy",
          type: "boolean",
          default: "true",
          description: "false hides the Autonomy row, for a page that shows the switch elsewhere. The row has data-slot=\"autonomy\" to hide it at some widths only (the template does below 60rem, where the strip has the switch)."
        },
        {
          name: "period",
          type: "string",
          default: "\"\"",
          description: "Appended to the spend total: \"overnight\", \"today\"."
        },
        {
          name: "formatMoney",
          type: "(n) => string",
          default: "US dollars",
          description: "Money format for spend, caps and the total."
        },
        {
          name: "onBotClick",
          type: "(bot) => void",
          description: "Makes each row a button."
        },
        {
          name: "variant",
          type: "\"card\" | \"strip\"",
          default: "\"card\"",
          description: "strip: faces, the autonomy label and the switch on one line."
        },
        {
          name: "BotFace",
          type: "component",
          description: "The face on its own: hue and size in px."
        }
      ]
    }
  ],
  handles: [
    "Gives every agent the same kind of face (the Agent Avatar's silhouette in its own hue), a status, one line of what it did and what it spent.",
    "Sums the team's spend to the cent in the header (5 bots · $1.37 overnight).",
    "Keeps agents on trial in their own dashed group with the day of the trial and a meter of spend against the cap, and one line for the limits they share.",
    "Has an autonomy switch, controlled or kept by the block, and says what autonomy means in one line.",
    "Folds into a one-line strip (faces, the label, the switch) for the top of a phone screen."
  ],
  states: [
    {
      state: "First render",
      moves: "Faces, rows and meters as they are",
      timing: "none"
    },
    {
      state: "Switch autonomy",
      moves: "The switch slides and the line under it changes",
      timing: "120ms"
    },
    {
      state: "Trial spend changes",
      moves: "The meter fills to the new value",
      timing: "280ms, ease in out"
    },
    {
      state: "Reduced motion",
      moves: "Everything changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "agent-avatar",
      title: "Agent Avatar",
      note: "The faces are its resting silhouette."
    },
    {
      slug: "switch",
      title: "Switch",
      note: "The autonomy switch."
    },
    {
      slug: "decision-stack",
      title: "Decision Stack",
      note: "Where a new agent asks to be kept."
    },
    {
      slug: "template-agent-team-brief",
      title: "Agent Team Brief",
      note: "The roster in a rail beside the decisions."
    }
  ],
  notes: [],
  whenToUse: [
    "The agents on a team with what each did and spent, and an autonomy switch.",
    "Agents on trial with their limits: read-only, a spend cap and the day of the trial."
  ],
  whenNotToUse: [
    "A large fleet with health, history and filters: use [Agent Fleet](/docs/agent-fleet).",
    "Spend against a plan or credits: use [Usage Meter](/docs/usage-meter)."
  ]
};

export default meta;
