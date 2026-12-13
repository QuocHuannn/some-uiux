import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "morphing-text",
  title: "Morphing Text",
  description:
    "Words that melt into each other like liquid. Both words blur and cross over through an SVG threshold filter, so their strokes fuse into one shape before the next word sharpens. It cycles a list, keeps the widest word's width, pauses offscreen and in hidden tabs, and shows the first word with reduced motion.",
  section: "Components",
  category: "Text Animation",
  usedFor: [
    "A display headline that names several things your product does",
    "A launch or landing hero with one word that keeps changing",
  ],
  examples: [
    { title: "Morphing Text", controls: ["Morph", "1.2s", "Hold", "1.8s"], registry: ["morphing-text"] },
    { title: "In a headline", controls: [], registry: ["morphing-text"] },
  ],
  registry: ["morphing-text"],
  props: [
    {
      rows: [
        { name: "texts", type: "string[]", description: "Words or short phrases, cycled in order. One text shows still." },
        { name: "morphMs", type: "number (ms)", default: "1200", description: "Length of one morph." },
        { name: "holdMs", type: "number (ms)", default: "1800", description: "How long each word holds before the next morph. Nothing runs while it holds." },
        { name: "align", type: "\"start\" | \"center\" | \"end\"", default: "\"center\"", description: "Where the words sit in the reserved width (the widest text). Use \"start\" inside a sentence." },
        { name: "label", type: "string", description: "What screen readers hear. Default every text joined with \"or\"." },
        { name: "paused", type: "boolean", default: "false", description: "Hold on the current word. Offscreen and hidden tabs do the same." },
        { name: "className", type: "string", description: "On the root, an inline-block that does not wrap. Set the font size here; colour comes from currentColor." },
      ],
    },
  ],
  handles: [
    "Fuses the two blurred words with an alpha threshold (an SVG feColorMatrix), the liquid look a plain cross-fade cannot give.",
    "Scales the blur with the font size, so the melt looks the same at 32px and 96px.",
    "Reserves the widest word's width with invisible copies, so the line never jumps.",
    "Runs a frame loop only during a morph; between morphs a timeout waits. Stopping mid-morph rests on the word that was showing.",
    "Gives each instance its own filter id, so several can share a page.",
  ],
  states: [
    { state: "Holding", moves: "Current word, solid", timing: "holdMs" },
    { state: "Morphing", moves: "Current word blurs out, next blurs in, strokes fuse", timing: "morphMs" },
    { state: "Offscreen, hidden tab or paused", moves: "Rests on the current word", timing: "Until live again" },
    { state: "Reduced motion", moves: "First word only, still", timing: "0ms" },
  ],
  worksWith: [
    { slug: "word-rotate", title: "Word Rotate", note: "A calmer swap: rise, or a soft blur cross-fade." },
    { slug: "text-morph", title: "Text Morph", note: "Letters that glide between two labels, for buttons and statuses." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "Screen readers get one stable label (every word, joined with \"or\") and never the animation. With prefers-reduced-motion the first word shows and nothing moves; offscreen and in hidden tabs it rests.",
        "The threshold filter hardens edges, so small text looks rough: keep it at 24px and up, in a display weight.",
      ],
    },
  ],
  whenToUse: ["One display word or short phrase that changes, where the change itself is the attraction."],
  whenNotToUse: [
    "A word in a sentence that should stay calm: use [Word Rotate](/docs/word-rotate).",
    "A button label that changes once: use [Text Morph](/docs/text-morph).",
    "Body-size text: the filter is made for display sizes.",
  ],
};

export default meta;
