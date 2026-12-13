import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-activities",
  title: "Agent Activities",
  description: "Six capsules for agents that run while a person does something else: run progress with Approve and Chat, an ETA with a mini graph, a budget as thin ticks, a budget-left ring, a voice agent and a handoff. Each is the Live Activity shell with the right pieces inside.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Agent run progress",
    "Approval waiting",
    "Time and token budget",
    "Voice agent on a call",
    "Handoff to another agent"
  ],
  examples: [
    {
      title: "Agent Activities",
      controls: [
        "Stage",
        "Plan Tools Answer",
        "Needs approval"
      ],
      registry: [
        "agent-activities"
      ],
    },
    {
      title: "ETA with a graph",
      controls: [
        "Minutes",
        "0 1 4 12 75"
      ],
      registry: [
        "agent-activities"
      ],
    },
    {
      title: "Budget as ticks",
      controls: [
        "Used",
        "20000 62000 90000 118000 130000"
      ],
      registry: [
        "agent-activities"
      ],
    },
    {
      title: "Budget left as a ring",
      controls: [
        "Left",
        "100000 48000 20000 6000 0"
      ],
      registry: [
        "agent-activities"
      ],
    },
    {
      title: "Voice",
      controls: [
        "Mode",
        "Listening Speaking Idle"
      ],
      registry: [
        "agent-activities"
      ],
    },
    {
      title: "Handoff",
      controls: [
        "Restart (30s)"
      ],
      registry: [
        "agent-activities"
      ],
    },
    {
      title: "Pills and cards",
      controls: [],
      registry: [
        "agent-activities"
      ],
    },
    {
      title: "Tones",
      controls: [],
      registry: [
        "agent-activities"
      ],
    }
  ],
  registry: [
    "agent-activities"
  ],
  props: [
    {
      rows: [
        {
          name: "agent",
          type: "string",
          description: "The agent's name: labels the avatar and is the default title. Every capsule also takes the live-activity props: tone (\"auto\", \"inverse\" or \"surface\"), accent, expanded, defaultExpanded, subtitle, className."
        },
        {
          name: "RunProgressActivity",
          type: "stage, step?, approval?, onApprove?, onChat?, finished?, quietWhenDone?",
          description: "Plan, Tools, Answer with a sliding marker. With approval the dot is blocked and Approve shows. quietWhenDone writes a finished run's Done small instead of big."
        },
        {
          name: "EtaActivity",
          type: "etaMinutes, graph?",
          description: "Minutes left as a rolling number. graph is GraphNode[] (id, state, after) drawn left to right."
        },
        {
          name: "BudgetTicksActivity",
          type: "used, budget, unit?, softLimit?",
          description: "Ticks fill to used / budget; amber under 25% left, red under 10%."
        },
        {
          name: "BudgetRingActivity",
          type: "left, total, unit?",
          description: "A ring of what is left, drawn with stroke-dashoffset."
        },
        {
          name: "VoiceActivity",
          type: "mode, levels, tokensPerSecond?",
          description: "levels are 0 to 1, newest last. Push a new array as audio arrives; nothing loops on its own."
        },
        {
          name: "HandoffActivity",
          type: "from, to, endsAt, totalMs, onHandoff?, onCancel?, onDone?",
          description: "Countdown with draining ticks. onDone fires once at zero."
        },
        {
          name: "MiniGraph / Waveform / BudgetRing",
          type: "nodes / levels / left, total",
          description: "The drawn pieces on their own."
        }
      ]
    }
  ],
  handles: [
    "Shows a run moving through Plan, Tools and Answer, with the step it is on and Approve and Chat when a person is needed.",
    "Gives an ETA that rolls when the guess changes, with the run's graph in miniature inside the card.",
    "Draws a budget as thin ticks that fill and turn amber, then red, with a soft-limit marker.",
    "Draws what is left of a budget as a ring, with the number rolling beside it.",
    "Follows a voice agent: a waveform driven by the levels you pass, and tokens per second.",
    "Counts down to a handoff between two agents, with a way to hand off now or keep the work."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. Every capsule paints as it is",
      timing: "none"
    },
    {
      state: "Stage change",
      moves: "The marker slides to the new stage, the step line swaps",
      timing: "280ms, ease in and out"
    },
    {
      state: "Needs approval",
      moves: "The dot turns to blocked and pulses; Approve appears in the card",
      timing: "180ms fold"
    },
    {
      state: "ETA or figure changes",
      moves: "The digits roll",
      timing: "280ms"
    },
    {
      state: "Budget used",
      moves: "Ticks slide; the colour moves to amber, then red",
      timing: "280ms, ease in and out"
    },
    {
      state: "Ring",
      moves: "The arc grows or shrinks to the new share",
      timing: "280ms, ease in and out"
    },
    {
      state: "New audio level",
      moves: "The bar changes height. With no new levels nothing moves",
      timing: "120ms, ease out"
    },
    {
      state: "Graph node",
      moves: "Its dot changes colour; only the running node pulses",
      timing: "120ms"
    },
    {
      state: "Reduced motion",
      moves: "Every change lands at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "live-activity",
      title: "Live Activity",
      note: "The shell every capsule here is built on."
    },
    {
      slug: "animated-number",
      title: "Animated number",
      note: "Rolls the ETA, percent and tokens per second."
    },
    {
      slug: "share-bar",
      title: "Share bar",
      note: "Source of the thin tick style."
    }
  ],
  notes: [],
  whenToUse: [
    "A run in the corner of your app: its stage, its ETA or its budget, with Approve when it needs a person.",
    "A voice agent on a call, or a handoff counting down to another agent."
  ],
  whenNotToUse: [
    "Many agents at once with their detail: use [Agent Fleet](/docs/agent-fleet).",
    "Every step of a run with timings: use [Trace Waterfall](/docs/trace-waterfall).",
    "The bare capsule for your own content: use [Live Activity](/docs/live-activity)."
  ]
};

export default meta;
