import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "text-morph",
  title: "Text Morph",
  description: "A label that morphs into its next value: shared letters glide to their new place, the rest fade, and the label can keep its widest width so nothing around it moves.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Text Morph",
      controls: ["Billing", "Monthly Yearly", "Reserve width"],
      registry: ["text-morph"],
    },
  ],
  registry: ["text-morph"],
  props: [
    {
      rows: [
        { name: "text", type: "string", description: "The text. Changing it morphs from the old value to the new one. Letters are matched by themselves and their count (\"o2\" is the second o), case-insensitively." },
        { name: "duration", type: "number (ms)", default: "420", description: "Length of a morph. New letters start a quarter of the way in; leaving letters are gone by 60%." },
        { name: "values", type: "string[]", description: "Every value the label can take. They sit invisibly in the same grid cell, so the label keeps the widest one's width and the button or sentence around it never shifts. Without it the width follows the text at once." },
        { name: "align", type: "\"start\" | \"center\" | \"end\"", default: "\"start\"", description: "Where the text sits in the reserved width. Use \"center\" inside buttons." },
        { name: "paused", type: "boolean", default: "false", description: "Swap the text without a morph. Offscreen and hidden tabs do the same." },
        { name: "className", type: "string", description: "On the root, an inline-block that does not wrap. Use it inside a button, a badge or a sentence." },
        { name: "Accessibility", type: "-", description: "Screen readers get the current text; the letters are aria-hidden. Announce changes that matter with your own live region (a copy confirmation, a status). prefers-reduced-motion swaps the text at once." },
        { name: "Motion", type: "-", description: "FLIP with the Web Animations API: shared letters glide (transform), new letters fade and scale in, leaving letters fade where they stood. Interrupting starts the next morph from where the letters are on screen. Only transform and opacity animate." },
      ],
    },
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Short labels that change in place: Copy → Copied, Follow → Following, a status, a price toggle.",
  ],
  whenNotToUse: [
    "Numbers that count: use [Number Ticker](/docs/number-ticker).",
    "One word rotating on a timer in a headline: use [Word Rotate](/docs/word-rotate).",
    "Long or wrapping text: the label never wraps.",
  ],
};

export default meta;
