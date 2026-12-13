import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "text-animate",
  title: "Text Animate",
  description: "Text that enters word by word, letter by letter or line by line, with a fade, blur, slide or scale, on mount or when it scrolls into view.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Text Animate",
      controls: ["By", "Word Letter Line", "Preset", "Fade Blur Slide Scale", "Direction", "Up Down Left Right"],
      registry: ["text-animate"],
    },
  ],
  registry: ["text-animate"],
  props: [
    {
      rows: [
        { name: "text", type: "string", description: "The text. Changing it plays the entrance again. With by=\"line\", \"\\n\" starts a line." },
        { name: "by", type: "\"word\" | \"char\" | \"line\"", default: "\"word\"", description: "What moves on its own. Letters are grapheme clusters (an accent or an emoji stays whole) and never split a word across lines." },
        { name: "preset", type: "\"fade\" | \"blur\" | \"slide\" | \"scale\"", default: "\"fade\"", description: "fade: a short rise. blur: sharpens as it rises. slide: travels a full line height. scale: grows in with a small overshoot." },
        { name: "direction", type: "\"up\" | \"down\" | \"left\" | \"right\"", default: "\"up\"", description: "Where a piece comes from (\"up\" rises into place). For scale, \"up\" grows and \"down\" shrinks into place." },
        { name: "trigger", type: "\"view\" | \"mount\"", default: "\"view\"", description: "Play when a quarter of the text is on screen, or as soon as it mounts (no JavaScript needed to start)." },
        { name: "once", type: "boolean", default: "true", description: "With trigger \"view\": play only the first time, or again each time it comes back into view." },
        { name: "duration / stagger / delay", type: "number (ms)", default: "600 / by-dependent / 0", description: "Time per piece; gap between pieces (60 per word, 24 per letter, 140 per line); wait before the first." },
        { name: "segmentClassName", type: "string", description: "Classes on each moving piece, e.g. a gradient." },
        { name: "onDone", type: "() => void", description: "Called when the last piece has landed (at once with reduced motion)." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the entrance where it is. It also holds offscreen and in hidden tabs." },
        { name: "className", type: "string", description: "On the root, an inline span (a block for by=\"line\"). Put it inside your heading or paragraph." },
        { name: "Accessibility", type: "-", description: "Screen readers get the whole text once; the moving pieces are aria-hidden. prefers-reduced-motion shows the text at once. No layout shift: every piece is laid out at its final place, and only transform, opacity and (blur preset) filter animate." },
      ],
    },
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A headline or a short lead that should arrive with the section, not before it.",
    "Marketing pages and empty states where a moment of motion helps the first read.",
  ],
  whenNotToUse: [
    "Text a model is streaming: use [Token Stream](/docs/token-stream).",
    "Body copy and anything the user must read to act: let it be there already.",
  ],
};

export default meta;
