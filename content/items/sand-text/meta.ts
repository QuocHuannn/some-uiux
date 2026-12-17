import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "sand-text",
  title: "Sand Text",
  description:
    "A headline made of grains on a canvas. Sand pours in from the top and packs each letter from the bottom up; drag across it and the grains you touch fly off with your speed, tumble and pile on the floor. Rest the pointer and the letters fill again while loose sand fades away. A new word sets the old letters loose while the new one fills in.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["A hero headline people want to touch", "A product or theme name that changes on a choice", "A playful empty state or launch page"],
  examples: [{ title: "Sand Text", controls: ["Tint", "Text colour Ochre Tide", "Grain", "Fine Medium Coarse"], registry: ["sand-text", "button", "input", "segmented-control"] }],
  registry: ["sand-text"],
  props: [
    {
      rows: [
        { name: "text", type: "string", description: "The headline, on one short line; it is fitted to the width. A new value collapses the old letters and pours the new ones." },
        { name: "grain", type: "number", default: "2.5", description: "Each grain's edge, in CSS pixels. Larger grains read as coarse sand and cost less." },
        { name: "reach", type: "number", default: "18", description: "How far around the pointer grains are scooped, in CSS px." },
        { name: "colors", type: "string[]", default: "the text colour", description: "Grain colours, any CSS colour or token (var(--chart-4)). Each grain takes one, a shade lighter or darker. Theme changes repaint them." },
        { name: "as", type: '"p" | "h1" | "h2" | "h3"', default: '"h2"', description: "Element of the hidden real text." },
        { name: "className / style", type: "string / CSSProperties", description: "Set the font size, weight and family here: the letters follow them. The box is 1.6em tall, which leaves room for piles." },
      ],
    },
  ],
  handles: [
    "Rasterises the text in its own font into a grid of cells; a grain inside a letter can only move into other cells of that letter, so letters fill like jars",
    "Throws the grains under the pointer with the pointer's speed; they fly, land and settle as falling sand, and sand at rest inside a letter becomes part of it again",
    "Heals once the pointer rests: the gaps refill from above and stray sand fades",
    "Fills cells the sand cannot reach in place after a quiet moment, so a letter always ends whole",
    "Sleeps when every grain is still, off screen and in a hidden tab; the pour starts the first time it is on screen",
    "Keeps the real text in a hidden heading for screen readers and search, and shows it as plain text until the canvas takes over",
  ],
  states: [
    { state: "On screen", moves: "Sand pours in and packs the letters", timing: "about 1.5s" },
    { state: "Drag", moves: "Grains under the pointer fly off and pile", timing: "while moving" },
    { state: "Rest", moves: "Letters refill from above, loose sand fades", timing: "after 480ms" },
    { state: "New text", moves: "Old letters fall apart while the new ones pour", timing: "about 2s" },
    { state: "Reduced motion", moves: "Letters drawn whole, no digging, new text swaps at once", timing: "instant" },
  ],
  worksWith: [
    { slug: "emoji-lens", title: "Emoji Lens", note: "Another headline that reacts to the pointer, with letters that turn into emoji." },
    { slug: "in-view-title", title: "In View Title", note: "A calm heading entrance for long or repeated titles." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The canvas is hidden from assistive technology; the text lives in a heading of your choice that is hidden visually, so digging never takes it away. There is nothing to focus: the effect is decoration on top of a real heading.",
        "Touch: a horizontal drag digs while a vertical swipe still scrolls the page.",
      ],
    },
  ],
  whenToUse: ["One short, bold headline that should feel alive.", "A word that changes when someone picks an option."],
  whenNotToUse: ["Body copy, long or repeated headings: use [Text Animate](/docs/text-animate).", "Text people need to read while working near it, such as form labels."],
};

export default meta;
