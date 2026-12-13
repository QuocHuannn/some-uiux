import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "agent-loader",
  title: "Agent Loader",
  description: "A small inline loader for an agent run. One glyph for each phase (thinking, searching, reading, writing, running a tool, waiting for you, done, failed), a short label and an optional timer, small enough for a chat bubble, a button, a table row or a toast.",
  section: "Blocks",
  category: "Runs & traces",
  usedFor: [
    "Chat bubble",
    "Button while it runs",
    "Table row status",
    "Toast",
    "Status bar"
  ],
  examples: [
    {
      title: "Agent Loader",
      controls: [
        "Phase",
        "think search read write tool wait done error",
        "Size",
        "Sm Md Xl",
        "Tone",
        "Accent Neutral",
        "Label Elapsed time Autoplay"
      ],
      registry: [
        "agent-loader"
      ],
    },
    {
      title: "Every phase",
      controls: [],
      registry: [
        "agent-loader"
      ],
    },
    {
      title: "Finishing a run",
      controls: [],
      registry: [
        "agent-loader"
      ],
    },
    {
      title: "In a chat bubble",
      controls: [],
      registry: [
        "agent-loader"
      ],
    },
    {
      title: "On a button",
      controls: [],
      registry: [
        "agent-loader"
      ],
    },
    {
      title: "In a table row",
      controls: [],
      registry: [
        "agent-loader"
      ],
    },
    {
      title: "In a toast",
      controls: [],
      registry: [
        "agent-loader"
      ],
    }
  ],
  registry: [
    "agent-loader"
  ],
  props: [
    {
      rows: [
        {
          name: "phase",
          type: "\"think\" | \"search\" | \"read\" | \"write\" | \"tool\" | \"wait\" | \"done\" | \"error\"",
          description: "The step the run is in. Picks the glyph, its loop and its colour."
        },
        {
          name: "label",
          type: "string",
          default: "a word for the phase",
          description: "Text next to the glyph, e.g. \"Searching the docs\". Changing it settles the new text in."
        },
        {
          name: "showLabel",
          type: "boolean",
          default: "true",
          description: "false leaves just the glyph. A screen reader still hears the label."
        },
        {
          name: "startedAt",
          type: "number | Date",
          description: "When the run started. Shows the elapsed time and ticks it while the agent is busy."
        },
        {
          name: "endedAt",
          type: "number | Date",
          description: "When it ended. The time stops there; without it the time holds at the moment the run finished."
        },
        {
          name: "elapsed",
          type: "number",
          description: "Seconds, if you track them yourself. Wins over startedAt."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\" | \"xl\"",
          default: "\"sm\"",
          description: "16px, 20px, or a 112px mark for a hero or a status panel."
        },
        {
          name: "layout",
          type: "\"inline\" | \"stack\"",
          default: "\"inline\" (\"stack\" for xl)",
          description: "Label beside the glyph, or centred under it, the time beside the label."
        },
        {
          name: "morph",
          type: "boolean",
          default: "true for xl",
          description: "On a phase change, the old glyph twists out and the new one twists in (280ms, ease in-out) instead of the 120ms crossfade."
        },
        {
          name: "tone",
          type: "\"accent\" | \"neutral\"",
          default: "\"accent\"",
          description: "Tint of a working glyph. Waiting (amber), done (green) and failed (red) always keep their status colour."
        },
        {
          name: "shimmer",
          type: "boolean",
          default: "true",
          description: "Sweep a light band through the label while the agent is busy."
        },
        {
          name: "AgentLoaderMark",
          type: "{ phase, size?, tone?, morph? }",
          description: "Just the glyph, for a button icon or a row. Decorative: pair it with text."
        }
      ]
    }
  ],
  handles: [
    "Gives each phase of an agent run its own small glyph and loop: dots that breathe, a lens that sweeps, lines that scan, a caret that writes, brackets that pulse, a ring that asks for you.",
    "Crossfades the glyph when the phase changes and swaps the label with a short settle.",
    "Plays done and failed once: a check that draws, or a shake and an X. A run that arrives already finished paints still.",
    "Shows an optional elapsed time that ticks once a second while the agent is busy and stops when the run ends.",
    "Tells a screen reader the label once per phase change, not on every tick.",
    "Fits a button, a bubble, a table cell or a toast at 16 or 20px, in light and dark."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
