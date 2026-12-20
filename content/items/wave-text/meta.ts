import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "wave-text",
  title: "Wave Text",
  description:
    "Letters that ride a springy travelling wave. Hovering sends a ripple out from the letter under the pointer, and a sweep runs once when the text scrolls into view. Every letter is its own small spring, so the motion overlaps and follows through instead of replaying a keyframe.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["A playful hero word or product name", "Empty states and celebration screens", "Hover feedback on a large display heading"],
  examples: [
    { title: "Wave Text", controls: ["Variant", "Wave Bounce Scatter"], registry: ["wave-text"] },
    { title: "Text and triggers", controls: ["Text", "Long Short Emoji RTL"], registry: ["wave-text"] },
    { title: "Flip links", controls: [], registry: ["wave-text"] },
  ],
  registry: ["wave-text"],
  props: [
    {
      rows: [
        { name: "text", type: "string", description: "The text. A new text starts every letter at rest. Required." },
        { name: "as", type: '"h1" | "h2" | "h3" | "h4" | "p" | "span" | "div"', default: '"span"', description: "The element to render." },
        { name: "variant", type: '"wave" | "bounce" | "scatter" | "flip"', default: '"wave"', description: "Wave rises and settles with a little tilt; bounce hops under gravity and lands with a squash; scatter knocks letters loose in a stable pseudo-random direction and pulls them home; flip rolls each letter over like a small cube to a copy of itself, once per entry, and lands it without a swing back." },
        { name: "trigger", type: '"hover" | "in-view" | "both" | "manual"', default: '"both"', description: "What starts it. In view sweeps once when 60% of the text is on screen." },
        { name: "amplitude", type: "number", default: "0.4", description: "Peak lift as a share of the font size." },
        { name: "stagger", type: "number (ms)", default: "32", description: "Delay between neighbouring letters in a ripple." },
        { name: "color", type: "string", default: "the accent", description: "The colour a letter takes at the top of its travel; \"currentColor\" keeps one colour." },
        { name: "paused", type: "boolean", default: "false", description: "Stops all motion and puts every letter home. Offscreen and hidden tabs do the same." },
        { name: "ref", type: "Ref<{ play(from?) }>", description: "play(index) sends a wave out from a letter." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root. Size the text here." },
      ],
    },
  ],
  handles: [
    "A pointer lingering on a letter cannot pump it higher: a new kick replaces the speed instead of adding to it",
    "Words stay whole when the line wraps; spaces are real text",
    "Emoji, accents and flags stay one letter (grapheme clusters)",
    "Right-to-left and joining scripts (Hebrew, Arabic, Indic) move word by word, so shaping and order stay intact",
    "The frame loop runs only while a letter is moving, and stops offscreen, in hidden tabs and when paused",
  ],
  states: [
    { state: "Hover enter", moves: "A ripple runs out from the letter under the pointer through the whole line", timing: "32ms a letter" },
    { state: "Hover move", moves: "A short swell of two letters each side follows the pointer", timing: "per letter spring" },
    { state: "In view", moves: "One sweep from the first letter", timing: "once" },
    { state: "In flight", moves: "A letter tints toward the lift colour the farther it is from home", timing: "per frame" },
    { state: "Reduced motion", moves: "Letters stay at rest; the text is plain", timing: "0ms" },
  ],
  worksWith: [
    { slug: "text-animate", title: "Text Animate", note: "An entrance for text that should then stay still." },
    { slug: "in-view-title", title: "In-View Title", note: "Section headings that reveal once in view." },
    { slug: "slot-text", title: "Slot Text", note: "A value that spins when it changes." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Screen readers read the text once from a visually hidden copy; the moving letters are hidden from them, so nothing is spelled letter by letter. The effect is decorative: no information depends on it.",
        "A mixed-direction string (English with a Hebrew phrase) moves word by word in the Hebrew part; the letters' layer is isolated with dir=auto, so a fully right-to-left text keeps its order in any page.",
      ],
    },
  ],
  whenToUse: ["Short display text where a moment of play fits: a hero word, a 404, a launch screen.", "A heading people hover on a marketing page."],
  whenNotToUse: [
    "Body copy, labels or anything people read while working: motion pulls the eye.",
    "An entrance that should play once and stop: use [Text Animate](/docs/text-animate).",
  ],
};

export default meta;
