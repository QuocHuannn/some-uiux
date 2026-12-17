import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "skeleton-morph",
  title: "Skeleton Morph",
  description:
    "Placeholders that turn into the content they stood for instead of being swapped out. Each piece of a card is a skeleton of its own size while the data is on its way; when it lands, every placeholder stretches to the size of the real piece and fades as the content comes up beneath it, one piece after another in reading order, and the card settles to the loaded height rather than jumping.",
  section: "Components",
  category: "Feedback",
  usedFor: ["A tracking, profile or summary card that loads in a second or two", "Dashboard tiles whose layout is known before the numbers arrive", "Anywhere a hard cut from grey bars to content feels abrupt"],
  examples: [{ title: "Skeleton Morph", controls: ["Network", "Quick Slow", "Data", "Fetch again"], registry: ["skeleton-morph", "button", "segmented-control"] }],
  registry: ["skeleton-morph"],
  props: [
    {
      title: "SkeletonMorph",
      rows: [
        { name: "loading", type: "boolean", description: "While true every block shows its placeholder and the region reports itself busy. Turning it back on is immediate and cancels a morph that is still running." },
        { name: "children", type: "ReactNode", description: "The finished layout, with a MorphBlock around every piece that should morph. Anything outside a block simply appears." },
        { name: "staggerMs", type: "number", default: "45", description: "Gap between two blocks starting their morph, in reading order." },
        { name: "label", type: "string", default: "\"Loading\"", description: "Said by a screen reader while the region loads." },
        { name: "as", type: "\"div\" | \"section\" | \"article\" | \"aside\" | \"li\"", default: "\"div\"", description: "The root element. Give it the card's border and padding so the border rides the height ease." },
        { name: "className / style", type: "string / CSSProperties", description: "On the root." },
      ],
    },
    {
      title: "MorphBlock",
      rows: [
        { name: "children", type: "ReactNode", description: "The real content of this piece; it is not rendered while loading." },
        { name: "width", type: "number | string", default: "\"100%\"", description: "Placeholder width, in px or any CSS length." },
        { name: "height", type: "number | string", default: "14, or lines × lineHeight", description: "Placeholder height." },
        { name: "round", type: "number | \"circle\"", default: "6", description: "Placeholder corner radius in px; circle for an avatar or an icon tile." },
        { name: "lines", type: "number", description: "Draw the placeholder as lines of text, each bar centred in its line and the last of several shorter." },
        { name: "lineHeight", type: "number", default: "20", description: "The line height of the real text in px, so the placeholder and the text are the same height and nothing moves." },
        { name: "as", type: "\"div\" | \"li\" | \"header\" | \"footer\" | \"section\" | \"figure\"", default: "\"div\"", description: "The block element. Put paragraphs and headings inside it rather than making the block one." },
        { name: "className / style", type: "string / CSSProperties", description: "On the block." },
      ],
    },
  ],
  handles: [
    "Placeholders are the kit's Skeleton, so they share the one light sweep every skeleton on the page uses",
    "Every block takes one measurement as it resolves and morphs where it stands: a copy of its placeholder grows to the block's size on the glide spring while fading, and the content fades up underneath",
    "Blocks go in reading order, 45 ms apart, and the card eases from its loading height to its loaded height with its edges clipped for the duration",
    "A reload snaps back to the placeholders at once, so a quick second fetch never leaves a block caught halfway",
    "No shared layout pass or projection: one measure per block per load keeps long cards cheap",
  ],
  states: [
    { state: "Loading", moves: "Placeholders sized like the content, under the shared sweep", timing: "2.6s sweep" },
    { state: "Resolve", moves: "Each placeholder grows to its block and fades; content fades up beneath", timing: "glide spring, 45ms stagger" },
    { state: "Card height", moves: "Eases from the loading height to the loaded height", timing: "glide spring" },
    { state: "Back to loading", moves: "Placeholders return at once", timing: "instant" },
    { state: "Reduced motion", moves: "Short crossfade, no growth, no height ease", timing: "140ms" },
  ],
  worksWith: [
    { slug: "skeleton", title: "Skeleton", note: "Plain placeholders and presets, or a gate that crossfades without morphing." },
    { slug: "spinner", title: "Spinner", note: "When the wait is longer than a few seconds and needs a clear sign of work." },
  ],
  notes: [
    {
      title: "Sizing the placeholders",
      paragraphs: [
        "Give text a fixed pixel line height and pass the same number as lineHeight with the line count, and set width near the usual length of the text: the placeholder then has the size of the real line and the morph only has to grow sideways.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "While the data is on its way the region sets aria-busy and an off-screen status line reads the label. Screen readers skip the placeholders and the growing copies, and a block's children only mount once the data is there, so nobody hears a half-filled card. Because each block stays where it is in the DOM, Tab visits things in one order whether the card is loading or not.",
      ],
    },
  ],
  whenToUse: ["A card or a short list that loads within a couple of seconds and whose layout you know in advance."],
  whenNotToUse: ["Hundreds of rows: use [Skeleton](/docs/skeleton) presets.", "The layout of the result is unknown until it arrives: show a [Spinner](/docs/spinner) or a plain skeleton."],
};

export default meta;
