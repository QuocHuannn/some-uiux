import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "signal-headline",
  title: "Signal Headline",
  description:
    "A headline that comes in like a weak signal. Coarse blocks of dither split into finer and finer ones, letter by letter, until the real type stands there. Move the pointer over it and it breaks up again around you, then heals. The headline is real text in any language, and once it is clear nothing is running.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["The first line of a launch, a broadcast, a festival or a game", "A title that changes with a choice below it, such as a station or a chapter", "A page that should feel received, not loaded"],
  examples: [
    { title: "Signal Headline", controls: ["Tune in"], registry: ["signal-headline"] },
    { title: "Changing words", controls: ["Station", "88.4 93.1 101.7"], registry: ["signal-headline"] },
    { title: "Coarse and fine", controls: ["Blocks", "4 px 8 px 16 px 32 px", "Edge colour", "Accent None", "Duration", "Play"], registry: ["signal-headline"] },
  ],
  registry: ["signal-headline"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", default: "required", description: "The headline: text, or text with simple inline tags such as em. When a plain text changes, the new one arrives the same way." },
        { name: "as", type: '"h1" to "h6"', default: '"h2"', description: "The heading level." },
        { name: "start", type: '"view" | "mount" | "manual"', default: '"view"', description: "view: once, when it is first on screen. mount: at once. manual: only when you call play; until then, and when the text changes, it just stands there." },
        { name: "duration", type: "number", default: "1700", description: "Length of the arrival in ms." },
        { name: "progress", type: "number", description: "How clear the signal is, 0 (only blocks) to 1 (the plain headline), to hold it half way or drive it from a scroll. A change glides at the pace of duration. Left out, it always becomes clear." },
        { name: "cell", type: "number", description: "The coarsest blocks, in CSS px: 4, 8, 16 or 32. Left out, they follow the text size: 8 for a headline of 60 px, 16 for one of 110." },
        { name: "accent", type: "string", default: "the theme's accent", description: "Colour of the edge that is coming into focus: a theme token, a CSS variable or any CSS colour. transparent leaves it out." },
        { name: "interactive", type: "boolean", default: "true", description: "The pointer scrambles the letters near it, and a press sends a ring through them." },
        { name: "onSettled", type: "() => void", description: "Called when the headline is clear after an arrival; at once where there is nothing to play, as with reduced motion or without WebGL2." },
        { name: "ref", type: "{ play() }", description: "play() runs the arrival again. A clear headline breaks up first." },
        { name: "className / style", type: "-", description: "On the root. Set size, weight and line height here; the heading takes them over." },
      ],
    },
  ],
  handles: [
    "Never makes words you are already reading vanish: on a slow page, where the text is up before the script, the letters break up first and then arrive.",
    "Splits blocks only into halves, so the picture sharpens in clean steps and never shimmers.",
    "Starts at the reading side: from the right in a right-to-left script.",
    "Reads the headline as the browser laid it out, with wrapping, inline tags and their colours, emoji, zoom and late web fonts.",
    "Swaps back to the plain HTML text the moment it is clear, so the resting headline is as sharp as the rest of the page and costs nothing.",
    "Holds still while someone selects the text.",
  ],
  states: [
    { state: "First on screen", moves: "Blocks gather, then lock into letters across the line", timing: "duration, 1.7s" },
    { state: "Pointer near", moves: "Letters break up around it, and heal when it leaves or rests", timing: "in 90ms, heals in about 1s" },
    { state: "Press", moves: "A ring runs outwards through the letters", timing: "900ms" },
    { state: "New text", moves: "The new words arrive the same way", timing: "duration" },
    { state: "Held by progress", moves: "A still picture, part blocks and part letters", timing: "none" },
    { state: "Clear", moves: "Plain text", timing: "none" },
    { state: "Reduced motion, no WebGL2, high contrast mode", moves: "Plain text from the start; with reduced motion a held signal shows as a still", timing: "none" },
  ],
  worksWith: [
    { slug: "decode-text", title: "Decode Text", note: "Settles character by character with ordinary letters, good at small sizes." },
    { slug: "dither-field", title: "Dither Field", note: "The same dots as a background." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "It is one ordinary heading and is read as soon as it is in the page, whatever the drawing is doing. The arrival plays once and nothing blinks for longer than that. A headline held below about 0.7 is hard to read by eye: say the same thing in the text next to it.",
        "If you change the text to report something, put it in a live region yourself; the component does not announce.",
      ],
    },
  ],
  whenToUse: ["One short headline, set at 40 px or more."],
  whenNotToUse: ["Text people are waiting for: a price, a result, an error.", "Several at once: each uses its own graphics context.", "Small labels: use [Decode Text](/docs/decode-text)."],
};

export default meta;
