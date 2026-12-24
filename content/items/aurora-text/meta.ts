import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "aurora-text",
  title: "Aurora Text",
  description: "A headline phrase lit from inside: soft colour fields drift through the letters in different directions and mix, with a soft glow round the letters. Real, selectable text, readable colours in light and dark, one phrase per view.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["Hero headline", "Pricing header", "Launch announcement", "Big stat"],
  examples: [
    {
      title: "Aurora Text",
      controls: ["Colours", "Aurora Theme tokens Dusk", "Motion", "Loop Hover None", "Speed", "5s 10s 18s", "Glow"],
      registry: ["aurora-text"],
    },
    { title: "In a pricing header", controls: [], registry: ["aurora-text"] },
  ],
  registry: ["aurora-text"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "The phrase. It stays real text: selectable, and read as written." },
        { name: "colors", type: "string[]", default: "aurora set", description: "Two to five CSS colours or tokens for the light. The default indigo, cyan, violet and pink are darker in light mode and lighter in dark, so large text keeps at least 4.5:1. A theme's --su-brand replaces the indigo." },
        { name: "speed", type: "number (s)", default: "10", description: "Seconds for the light to drift from one end of its path to the other (it then drifts back). At least 2." },
        { name: "motion", type: "\"loop\" | \"hover\" | \"none\"", default: "\"loop\"", description: "loop: drifts all the time. hover: drifts only while pointed at. none: holds still." },
        { name: "glow", type: "boolean", default: "true", description: "A soft glow round the letters in the first colour, a drop shadow that follows the phrase wherever it wraps." },
        { name: "as", type: "ElementType", default: "\"span\"", description: "Element to render. The root is inline, so it sits in a heading and punctuation after it stays on its line." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the light. It also holds offscreen, in hidden tabs and with prefers-reduced-motion." },
        { name: "className", type: "string", description: "On the root." },
        { name: "Motion", type: "-", description: "CSS: the fill's background position drifts on a four-stop path. Pauses offscreen and in hidden tabs; reduced motion holds it still." },
      ],
    },
  ],
  handles: [
    "Fills a phrase with four soft colour fields over a base gradient of the same colours, so every letter has colour.",
    "Drifts each field on its own path, back and forth, so the colours mix and move in two directions.",
    "Adds a soft glow round the letters, or none with `glow={false}`; it follows the phrase across lines.",
    "Loops, drifts only on hover, or holds still; pauses offscreen, in hidden tabs and with `paused`.",
    "Keeps the phrase as real text: selectable, read as written, wrapping like the words round it.",
    "Ships default colours that stay readable on light and dark pages; takes theme tokens or any colours.",
  ],
  states: [
    { state: "Loop", moves: "The colour fields drift through the letters and back", timing: "10s each way, ease in-out" },
    { state: "Hover (motion=\"hover\")", moves: "The light drifts only while pointed at and holds where it stopped", timing: "same as loop" },
    { state: "Paused / offscreen / hidden tab", moves: "Everything holds", timing: "none" },
    { state: "Reduced motion", moves: "A still mix of the colours", timing: "0ms" },
  ],
  worksWith: [
    { slug: "gradient-text", title: "Gradient Text", note: "Gradient Text flows one quiet gradient sideways (and has a chip); Aurora Text mixes several colours in two directions for a louder hero phrase." },
    { slug: "aurora", title: "Aurora", note: "The same colour fields as a background behind the whole hero." },
  ],
  notes: [
    {
      title: "Readability",
      paragraphs: [
        "Use it on one short phrase in large type. Custom colours should keep 3:1 against the page for large text: avoid light tints on white or dark shades on black.",
        "The phrase is real text with a transparent fill; the colour comes from the background clipped to the letters. Selecting it works as usual.",
      ],
    },
  ],
  whenToUse: ["One phrase in a hero headline, a launch header or a big stat that should feel alive."],
  whenNotToUse: [
    "Body copy, labels or anything read for long: the moving colour tires the eye.",
    "A quiet, single-colour accent: use [Gradient Text](/docs/gradient-text).",
  ],
};

export default meta;
