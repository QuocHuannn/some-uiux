import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "token-stream",
  title: "Token Stream",
  description: "Text arriving token by token with a caret, like a model's reply. Plays itself, or follows your real stream.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Token Stream",
      controls: [
        "Model",
        "Standard Fast",
        "Replay"
      ],
      registry: [
        "token-stream"
      ],
    }
  ],
  registry: [
    "token-stream"
  ],
  props: [
    {
      rows: [
        {
          name: "text",
          type: "string",
          description: "The reply. It splits into LLM-like tokens (words, long words in 3–4 letter pieces)."
        },
        {
          name: "simulate",
          type: "boolean",
          default: "true",
          description: "Play the text out by itself. false: you grow text as chunks arrive; new tokens fade in."
        },
        {
          name: "streaming",
          type: "boolean",
          description: "With simulate={false}: show the caret while the reply is still arriving."
        },
        {
          name: "speed",
          type: "number",
          default: "32",
          description: "Tokens per second, with jitter and a beat after punctuation."
        },
        {
          name: "delay / loop",
          type: "number (ms)",
          default: "300 / -",
          description: "Wait before starting; replay this long after the end."
        },
        {
          name: "caret",
          type: "boolean",
          default: "true",
          description: "A thin caret while tokens arrive."
        },
        {
          name: "startComplete",
          type: "boolean",
          default: "false",
          description: "Start with the whole text shown, then replay on loop. For posters and previews."
        },
        {
          name: "onDone",
          type: "() => void",
          description: "Called when the whole text is out."
        },
        {
          name: "Accessibility",
          type: "-",
          description: "Screen readers get the full text once; the animated layer is aria-hidden. prefers-reduced-motion shows the final text. Pauses offscreen, in hidden tabs and on paused."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Text that should arrive token by token with a caret, like a model's reply, or following a real stream."
  ],
  whenNotToUse: [
    "A full answer with sources and actions: use [AI Answer](/docs/ai-answer).",
    "Marketing copy that types and retypes phrases: use [Typewriter](/docs/typewriter)."
  ]
};

export default meta;
