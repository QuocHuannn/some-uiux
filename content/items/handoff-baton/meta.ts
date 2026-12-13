import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "handoff-baton",
  title: "Handoff Baton",
  description: "Work moving between agents as one object you can follow. The task card travels on an arc from one agent's lane to the next, lands with a little weight, and the lanes beside it give way. A new hand-off while it flies turns it from where it is.",
  section: "Blocks",
  category: "Agents",
  usedFor: [
    "Watch work pass between agents",
    "Show what went along",
    "A live relay view",
    "Explain a pipeline in a demo"
  ],
  examples: [
    {
      title: "Handoff Baton",
      controls: [
        "Stacked",
        "Run the relay Pass Back to the planner"
      ],
      registry: [
        "handoff-baton"
      ],
    }
  ],
  registry: [
    "handoff-baton"
  ],
  props: [
    {
      rows: [
        {
          name: "agentsrequired",
          type: "BatonAgent[]",
          default: "required",
          description: "In relay order: id, name, and optionally role and an avatar URL. Two to six read best."
        },
        {
          name: "holderrequired",
          type: "string",
          default: "required",
          description: "Who holds the work now. Change it and the baton travels."
        },
        {
          name: "taskrequired",
          type: "{ title, detail? }",
          default: "required",
          description: "The work, on the baton."
        },
        {
          name: "carried",
          type: "string[]",
          default: "[]",
          description: "What goes along with it, shown on the baton as Carries Brief, 4 sources."
        },
        {
          name: "history",
          type: "BatonPass[]",
          default: "[]",
          description: "Passes so far, oldest first: from, to, and optionally at and note. Lanes that passed show what they handed on; the last three are listed."
        },
        {
          name: "layout",
          type: "\"auto\" | \"row\" | \"stack\"",
          default: "\"auto\"",
          description: "Lanes in a row from 40rem of width, stacked below."
        },
        {
          name: "Motion",
          type: "-",
          description: "Travel across the component, 320 to 560ms by distance, ease in-out, then an 8% squash as it lands; the lanes beside it give way 6px then 3px, 30ms apart, four at most. A new holder mid-flight turns it from where it is. Reduced motion: the baton is placed at once and nothing nudges."
        }
      ]
    }
  ],
  handles: [
    "Gives each agent a lane with its state written out: Working for the holder, Handed off with what it passed, Waiting for the rest.",
    "Flies the baton (the task and what it carries) on an arc to the new holder's lane when holder changes, 320 to 560ms by distance.",
    "Turns a baton that is still in the air toward a newer holder from where it is, so quick passes never jump.",
    "Squashes the baton a little as it lands and lets the lanes beside it give way, nearest first.",
    "Lays lanes in a row from 40rem of width and stacks them below; the arc bows sideways when it travels down.",
    "Lists the last three passes with their time and note."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The baton sits in the holder's slot",
      timing: "none"
    },
    {
      state: "New holder",
      moves: "The baton travels on an arc, faster for a short hop",
      timing: "560ms at most, ease in-out"
    },
    {
      state: "Landing",
      moves: "An 8% squash, then the neighbours give way 6px and 3px",
      timing: "280ms, ease in-out, nearest first"
    },
    {
      state: "Lane state changes",
      moves: "The label settles and the dot changes colour",
      timing: "180ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The baton is placed at once, nothing nudges",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "agent-handoff",
      title: "Agent Handoff",
      note: "The history of a relay, with lost context and reassignment; this is the moment of the pass."
    },
    {
      slug: "avatar",
      title: "Avatar",
      note: "Installed with it. Each lane's agent."
    },
    {
      slug: "agent-lanes",
      title: "Agent Lanes",
      note: "For agents working side by side in time."
    }
  ],
  notes: [],
  whenToUse: [
    "Showing the moment work passes from one agent to the next, with what went along.",
    "A live view of a short relay (two to six agents) where the holder changes every few seconds."
  ],
  whenNotToUse: [
    "The full history of a relay, with lost context and reassignment: use [Agent Handoff](/docs/agent-handoff).",
    "Agents working in parallel: use [Agent Lanes](/docs/agent-lanes)."
  ]
};

export default meta;
