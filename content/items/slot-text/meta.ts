import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "slot-text",
  title: "Slot Text",
  description:
    "Text and numbers that spin into their new value like slot machine reels. Digits count through the wheel in the direction the number moved, letters shuffle through the alphabet, and reels stop one after another from left to right on a soft landing with no overshoot.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["A headline metric that changes with a period switch", "Prices and plan totals", "A status word or a launch countdown that deserves a beat"],
  examples: [
    { title: "Slot Text", controls: ["Spins", "0 1 2"], registry: ["slot-text"] },
    { title: "Strings and edge cases", controls: ["Words", "Status Emoji RTL"], registry: ["slot-text"] },
  ],
  registry: ["slot-text"],
  props: [
    {
      rows: [
        { name: "value", type: "string | number", description: "The value. Numbers go through format; strings show as they are. Required." },
        { name: "format", type: "(value: number) => string", default: "en-US grouping", description: "Formats a number, e.g. a currency or a signed percent." },
        { name: "duration", type: "number (ms)", default: "900", description: "How long the first reel spins." },
        { name: "stagger", type: "number (ms)", default: "70", description: "Between reels stopping, left to right." },
        { name: "spins", type: "number", default: "1", description: "Extra full turns a digit makes before it lands; 0 rolls straight to the new digit." },
        { name: "align", type: '"start" | "end"', default: '"end" for numbers', description: "Which end reels are matched from when the length changes, so 999 to 1,000 grows on the left." },
        { name: "announce", type: "boolean", default: "false", description: "Announces each new value politely to screen readers." },
        { name: "paused", type: "boolean", default: "false", description: "Shows changes at once, without spinning. Offscreen and hidden tabs do the same." },
        { name: "className", type: "string", description: "On the root. Size and colour the text here." },
      ],
    },
  ],
  handles: [
    "A new value mid-spin restarts each reel from the glyph on screen, keeping its offset, so nothing jumps",
    "Separators and suffixes keep their own reels as a number grows; a leading currency sign or plus never spins into a digit",
    "Reels that appear or leave open or close their width, so the line never resizes in one frame",
    "Emoji and accents stay one reel; symbols without an alphabet swap in one step",
    "Right-to-left and joining scripts swap as a whole with a short rise, keeping their order and shaping",
    "The same change always spins the same letters (a seeded shuffle), on the server and in the browser",
  ],
  states: [
    { state: "Digit change", moves: "The reel counts through the wheel the way the number moved, with a light blur at its fastest", timing: "900ms + 70ms a reel, soft landing" },
    { state: "Letter change", moves: "The reel shuffles letters of the same case and lands on the new one", timing: "same" },
    { state: "Reel enters or leaves", moves: "Its width opens or closes; a leaving reel fades", timing: "glide / 280ms" },
    { state: "Reduced motion or offscreen", moves: "The new value shows at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "number-ticker", title: "Number Ticker", note: "Live numbers that change often; digits roll without spins." },
    { slug: "split-flap-text", title: "Split-Flap Text", note: "A departure-board look for short codes." },
    { slug: "segmented-control", title: "Segmented Control", note: "The period switch that drives a headline metric." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Screen readers read the value once from a visually hidden copy; the reels are hidden from them, so no in-between digits are read. With announce, each new value is spoken politely; leave it off for values that change many times a minute.",
      ],
    },
  ],
  whenToUse: ["A value change that deserves a beat: switching a period, a new total, a launch moment.", "Short strings and numbers up to a dozen characters."],
  whenNotToUse: ["Numbers that update every second: use [Number Ticker](/docs/number-ticker).", "Sentences or long text: every character is a reel."],
};

export default meta;
