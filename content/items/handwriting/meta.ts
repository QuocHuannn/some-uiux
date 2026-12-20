import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "handwriting",
  title: "Handwriting",
  description:
    "A word written out by an invisible pen: each stroke draws in order at an even pace, the pen lifts briefly between strokes, and dots and crosses land last as a hand would add them. Ships three words drawn for the kit (welcome, hi, thanks) and takes your own strokes. Writes when it scrolls into view, at once, or on demand; can loop and sleeps off screen; reduced motion shows the finished word.",
  section: "Components",
  category: "Text Animation",
  usedFor: [
    "A greeting at the top of a landing page, an onboarding screen or an empty state",
    "A signed sign-off on a receipt, a thank-you page or a newsletter",
    "A quiet moment of character in a hero, cycling a few words",
  ],
  examples: [
    { title: "Handwriting", controls: ["Word", "welcome · hi · thanks"], registry: ["handwriting"] },
    { title: "Sign-off", controls: [], registry: ["handwriting"] },
    { title: "Words in turn", controls: [], registry: ["handwriting"] },
  ],
  registry: ["handwriting"],
  props: [
    {
      rows: [
        { name: "word", type: '"welcome" | "hi" | "thanks"', default: '"welcome"', description: "One of the drawn words. Ignored when strokes is set." },
        { name: "strokes", type: "{ viewBox: string; paths: string[] }", description: "Your own word: one SVG path per pen stroke, in the order a hand writes them. Draw it as a single centre line, not as an outlined font." },
        { name: "text", type: "string", description: "What the word says for screen readers. Defaults to word; set it for your own strokes or to say more (\"Thanks, from Noor\")." },
        { name: "duration", type: "number", description: "Time to write the whole word in ms, pen lifts included. By default the pace is even: about 1.9ms per drawing unit of ink, so longer words take longer." },
        { name: "trigger", type: '"view" | "mount" | "manual"', default: '"view"', description: "Write the first time it scrolls into view, at once, or only when playKey changes (resting finished until then)." },
        { name: "playKey", type: "string | number", description: "Change it to write the word again from the start, for example from a Replay button." },
        { name: "loop / loopDelay", type: "boolean / number", default: "false / 1600", description: "Write it again and again: rest, fade out, write. Pair a loop with a pause control." },
        { name: "onComplete", type: "() => void", description: "Called each time the word is finished." },
        { name: "strokeWidth", type: "number", default: "7", description: "Pen width in viewBox units (the drawn words use a 50-unit x-height)." },
        { name: "className / style", type: "string / CSSProperties", description: "The svg's class and style. Size it by height (h-16 by default); the ink is currentColor." },
      ],
    },
  ],
  handles: [
    "Each stroke's share of the time comes from its measured length, so the pen moves at an even pace and a dot is not as slow as a whole word",
    "The pen lifts for 110ms between strokes, so a dot or a cross stroke reads as added afterwards",
    "Hidden from the first paint (server HTML included) until the pen reaches it, so the word never flashes in whole before writing",
    "A looping word pauses its strokes off screen and in a hidden tab and carries on from the same point",
    "Replays cut any write in progress and start clean",
    "One role=\"img\" named by its text; the strokes are not read out letter by letter",
  ],
  states: [
    { state: "Writing", moves: "Strokes draw in order with short pen lifts", timing: "about 2.6s for welcome, 1.1s for hi, 3.1s for thanks" },
    { state: "Finished", moves: "The whole word at rest", timing: "-" },
    { state: "Loop", moves: "Rest, fade out, write again", timing: "1600ms rest, 320ms fade" },
    { state: "Reduced motion", moves: "The finished word, no writing", timing: "instant" },
  ],
  worksWith: [
    { slug: "marked-heading", title: "Marked Heading", note: "Hand-drawn marks and notes on a typeset heading." },
    { slug: "typewriter", title: "Typewriter", note: "Type a line of text out letter by letter instead." },
  ],
  notes: [
    {
      title: "Drawing your own word",
      paragraphs: [
        "Write the word as one or a few centre-line paths, the way a pen moves: the first path is everything joined, then each dot or cross as its own path, in the order you would add them. A smooth spline through hand-placed points works well; keep the stroke ends round. Fonts are outlines, so converting text to paths gives a double line, not handwriting.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The word is an image named by text, so a screen reader reads the word once. Anything that moves for more than five seconds needs a way to stop it: give a loop or a cycle a Pause button, as the third example does.",
      ],
    },
  ],
  whenToUse: ["One short word or two at display size, where the act of writing adds warmth."],
  whenNotToUse: [
    "Body text, labels or anything people need to read quickly: set it in type.",
    "Longer phrases that should appear progressively: use [Typewriter](/docs/typewriter) or [Text Animate](/docs/text-animate).",
  ],
};

export default meta;
