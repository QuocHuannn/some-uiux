import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "typewriter",
  title: "Typewriter",
  description: "Types, makes a mistake, deletes and retypes. Or cycles phrases, like a prompt placeholder.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Typewriter",
      controls: [
        "Replay"
      ],
      registry: [
        "typewriter"
      ],
    }
  ],
  registry: [
    "typewriter"
  ],
  props: [
    {
      rows: [
        {
          name: "script",
          type: "(string | { back } | { pause } | { clear })[]",
          description: "Type, delete n characters, wait, or clear. Mistakes and fixes read as human."
        },
        {
          name: "phrases",
          type: "string[]",
          description: "Or type each phrase, hold, delete, next. Loops by default (a prompt placeholder)."
        },
        {
          name: "typeSpeed / deleteSpeed",
          type: "number (ms)",
          default: "55 / 28",
          description: "Per character, with jitter and a beat after spaces and punctuation."
        },
        {
          name: "hold",
          type: "number (ms)",
          default: "1600",
          description: "How long a finished phrase stays."
        },
        {
          name: "loop",
          type: "boolean",
          default: "phrases: true",
          description: "Start again at the end."
        },
        {
          name: "caret",
          type: "boolean",
          default: "true",
          description: "Solid while typing, blinking at rest."
        },
        {
          name: "startComplete",
          type: "boolean",
          default: "false",
          description: "Start on the finished text (the first phrase, or the script's end), then play. For posters and previews."
        },
        {
          name: "label",
          type: "string",
          default: "the final text",
          description: "What screen readers hear."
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
    "Hero lines that type, correct themselves and retype, or cycle through example prompts."
  ],
  whenNotToUse: [
    "Rendering a real model reply: use [Token Stream](/docs/token-stream).",
    "Changing a single word: use [Word Rotate](/docs/word-rotate)."
  ]
};

export default meta;
