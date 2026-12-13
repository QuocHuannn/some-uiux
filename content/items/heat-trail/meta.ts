import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "heat-trail",
  title: "Heat Trail",
  description: "Reasoning that shows where the agent spent its effort. The newest words land warm and cool on an exponential curve as they stream, so you see where the text is growing without a shimmer, and a strip of steps shaded by time or tokens takes you to the step that took the most. Once the stream stops, nothing moves.",
  section: "Blocks",
  category: "Chat",
  usedFor: [
    "Stream reasoning without a shimmer",
    "Show where the effort went",
    "Explain a slow answer",
    "Review a run's thinking"
  ],
  examples: [
    {
      title: "Heat Trail",
      controls: [
        "Shade by",
        "Time Tokens",
        "Fast stream",
        "Stream it"
      ],
      registry: [
        "heat-trail"
      ],
    }
  ],
  registry: [
    "heat-trail"
  ],
  props: [
    {
      rows: [
        {
          name: "stepsrequired",
          type: "HeatStep[]",
          default: "required",
          description: "Each step: id, label, its text so far, ms spent and optionally tokens. Append to the last step's text as it streams."
        },
        {
          name: "streaming",
          type: "boolean",
          default: "false",
          description: "The heading counts time and the last step reads Now. When it turns false the finish is announced once."
        },
        {
          name: "decay",
          type: "number",
          default: "1200",
          description: "Cooling constant in ms: a word is at 37% heat after this long and cold after three times it."
        },
        {
          name: "measure",
          type: "\"time\" | \"tokens\"",
          default: "\"time\"",
          description: "What the strip shades by. Tokens default to about four characters each when a step has no count."
        },
        {
          name: "title",
          type: "ReactNode",
          default: "Thinking / Thought for 12.4s",
          description: "The heading."
        },
        {
          name: "onStepSelect",
          type: "(id) => void",
          description: "A strip segment was picked; it also scrolls to and flashes the step."
        },
        {
          name: "Motion",
          type: "-",
          description: "One CSS animation per new word, colour and a faint wash only, ending on its own after three decay constants; words there on first render are cold. The strip does not animate. Reduced motion: words arrive cold."
        }
      ]
    }
  ],
  handles: [
    "Lands each new word in a warm colour that cools as exp(-t / decay), 1.2s by default, so the growing edge of the text is easy to find.",
    "Keeps words that were there on first render cold, and stops on its own: no loop runs once the stream ends.",
    "Shades a strip of steps by their share of the time or tokens, from Less to More against the biggest step.",
    "Names the step that took the most in the header, and scrolls to and flashes a step picked on the strip.",
    "Counts time in the heading while it streams and reads Thought for 12.4s after, announcing the finish once.",
    "Names every strip segment with its step, time and share, so the effort map reads without colour."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. Every word is cold",
      timing: "none"
    },
    {
      state: "A word arrives",
      moves: "It lands warm and cools along an exponential curve over three decay constants",
      timing: "none on the layout: colour and a faint wash only, 3.6s by default"
    },
    {
      state: "Strip segment picked",
      moves: "Its step label flashes once",
      timing: "none on the layout: the motion lib's background flash"
    },
    {
      state: "Stream ends",
      moves: "Heading swaps to Thought for; the last words finish cooling",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Words arrive cold",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "thinking-state",
      title: "Thinking State",
      note: "Steps, sources and tool calls before an answer; use Heat Trail for the reasoning text itself."
    },
    {
      slug: "trace-waterfall",
      title: "Trace Waterfall",
      note: "Timing for every call of a run."
    }
  ],
  notes: [],
  whenToUse: [
    "Showing an agent's reasoning as it streams, with the newest words warm instead of a shimmer.",
    "Answering where the time went after a run: which step took the most time or tokens."
  ],
  whenNotToUse: [
    "Live steps, sources and tool calls before an answer: use [Thinking State](/docs/thinking-state).",
    "Timing every call of a run: use [Trace Waterfall](/docs/trace-waterfall)."
  ]
};

export default meta;
