import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "word-rotate",
  title: "Word Rotate",
  description: "One word in a headline that changes in place. The slot keeps its width, so the line never jumps. Words rise in, blur into each other, or are painted in behind a band of colour.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Word Rotate",
      controls: [
        "Transition",
        "Rise Morph",
        "Interval",
        "2.2s2.2s",
        "2.2s"
      ],
      registry: [
        "word-rotate"
      ],
    },
    {
      title: "Chromatic",
      controls: [],
      registry: [
        "word-rotate"
      ],
    }
  ],
  registry: [
    "word-rotate"
  ],
  props: [
    {
      rows: [
        {
          name: "words",
          type: "string[]",
          description: "Words that take turns in place."
        },
        {
          name: "interval",
          type: "number (ms)",
          default: "2200",
          description: "How long each word stays."
        },
        {
          name: "align",
          type: "\"start\" | \"center\"",
          default: "\"start\"",
          description: "Where words sit in the slot (the widest word's width)."
        },
        {
          name: "transition",
          type: "\"rise\" | \"morph\" | \"chromatic\"",
          default: "\"rise\"",
          description: "rise: the old word lifts away as the next rises in. morph: a blur crossfade in the same slot. chromatic: the old word fades, and the next is painted in from its start behind a band of colour, settling from a soft blur."
        },
        {
          name: "colors",
          type: "string[]",
          default: "sky, violet, pink, orange",
          description: "The band that leads a chromatic reveal, any CSS colours."
        },
        {
          name: "wordClassName",
          type: "string",
          description: "Classes for the words: an accent colour, a gradient."
        },
        {
          name: "label",
          type: "string",
          default: "\"work, plan, or ship\"",
          description: "What screen readers hear for the slot."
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
    "One changing word in a headline, keeping the line from jumping."
  ],
  whenNotToUse: [
    "Whole phrases typed out: use [Typewriter](/docs/typewriter).",
    "Anything the user must read to act: rotating text is easy to miss."
  ]
};

export default meta;
