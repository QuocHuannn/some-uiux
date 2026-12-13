import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "split-flap-text",
  title: "Split-Flap Text",
  description: "Departure-board lettering: every tile flips through its drum to the next letter on a real hinge, a beat after its neighbour. Shows a status or cycles words.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Split-Flap Text",
      controls: ["Status", "On time Delayed Boarding Departed"],
      registry: ["split-flap-text"],
    },
  ],
  registry: ["split-flap-text"],
  props: [
    {
      rows: [
        { name: "text", type: "string", description: "The text to show. Each change flips to it, and screen readers hear it (polite live region). Leave out to cycle words." },
        { name: "words", type: "string[]", default: "[\"NOW BOARDING\", …]", description: "Words to cycle through when text is not set. Not announced, so a screen reader is not interrupted every few seconds." },
        { name: "interval", type: "number (ms)", default: "3600", description: "How long each word stays up." },
        { name: "length", type: "number", default: "longest text", description: "Tiles always shown, so the board never changes width. Set it when text changes length." },
        { name: "flip / stagger", type: "number (ms)", default: "56 / 40", description: "One flap falling; the gap between neighbouring tiles starting." },
        { name: "label", type: "string", description: "Screen reader text. Default the text as written, or the words as a list." },
        { name: "tileClassName", type: "string", default: "bg-foreground text-background", description: "Classes for each tile, to recolour the board (e.g. \"bg-primary text-primary-foreground\")." },
        { name: "paused", type: "boolean", default: "false", description: "Stops cycling and shows changes without flipping. Offscreen and hidden tabs do the same." },
        { name: "className", type: "string", description: "On the root. Size the board with a font size: tiles are 0.74 × 1.2 em." },
        { name: "Characters", type: "-", description: "The drum prints A–Z, 0–9 and : . - / & ! ?. Lower case is shown upper case; anything else is a blank tile (screen readers still get the text as written)." },
        { name: "Accessibility", type: "-", description: "The tiles are aria-hidden; the text is in a visually hidden span. prefers-reduced-motion swaps letters without flipping." },
      ],
    },
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A status board: a release, a gate, a queue position, a short code.",
    "A headline word or two with a mechanical, analogue feel.",
  ],
  whenNotToUse: [
    "Long text or sentences: one tile per character gets wide fast.",
    "Values that change many times a second: use [Number Ticker](/docs/number-ticker).",
  ],
};

export default meta;
