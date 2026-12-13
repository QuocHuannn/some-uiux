import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "scroll-text-reveal",
  title: "Scroll Text Reveal",
  description:
    "A paragraph whose words brighten one after another as it scrolls through the view, from a muted colour to full. Scroll-driven CSS (animation-timeline: view()) does the work where the browser has it, a passive scroll listener elsewhere. With the default colours every in-between step keeps AA contrast, and reduced motion shows the full text.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "A statement or short manifesto between landing sections",
    "The \"why we built it\" paragraph of a launch page",
    "Pacing a long read so the key paragraph lands",
  ],
  examples: [
    { title: "Scroll Text Reveal", controls: [], registry: ["scroll-text-reveal"] },
    { title: "As a statement", controls: [], registry: ["scroll-text-reveal"] },
  ],
  registry: ["scroll-text-reveal"],
  props: [
    {
      rows: [
        { name: "children", type: "string", description: "The text. Whitespace splits it into words; it wraps, copies and reads like any paragraph." },
        { name: "as", type: "\"p\" | \"h2\" | \"h3\" | \"blockquote\" | \"div\"", default: "\"p\"", description: "The element to render." },
        { name: "range", type: "[number, number]", default: "[12, 52]", description: "Where in the paragraph's pass through the view the words brighten, as percentages of view() \"cover\": 0 is its top entering at the bottom of the scroller, 100 its bottom leaving at the top. The default finishes as the paragraph reaches the upper third." },
        { name: "from", type: "string (CSS colour)", default: "\"var(--muted-foreground)\"", description: "Colour of words not reached yet. Lighter colours look more dramatic but fail contrast for body sizes." },
        { name: "to", type: "string (CSS colour)", default: "\"currentColor\"", description: "Colour of revealed words." },
        { name: "className", type: "string", description: "On the element. Set the size and weight here; it works best large." },
      ],
    },
  ],
  handles: [
    "Drives every word from one progress number: each word mixes its colour across its own slice with color-mix(), and neighbouring slices overlap so the wave reads smoothly.",
    "Animates that number on the paragraph's own view() timeline where scroll-driven animations exist, with no JavaScript on scroll.",
    "Falls back to a passive, rAF-throttled scroll listener that only runs while the paragraph is near the view, on the window or the nearest scrolling box.",
    "Keeps the text plain: no aria-hidden copies, nothing to re-announce, no layout shift (only colour changes).",
  ],
  states: [
    { state: "Below the view", moves: "All words in the muted colour", timing: "-" },
    { state: "Scrolling through", moves: "Words brighten in reading order", timing: "Tied to scroll" },
    { state: "Past the range", moves: "All words in full colour", timing: "-" },
    { state: "Reduced motion or no CSS support and no JavaScript", moves: "Full text, no reveal", timing: "-" },
  ],
  worksWith: [
    { slug: "reveal-group", title: "Reveal Group", note: "Fades the cards and blocks around it in as they enter." },
    { slug: "stacked-sections", title: "Stacked Sections", note: "Another scroll-led storytelling block." },
    { slug: "scroll-progress", title: "Scroll Progress", note: "Shows how far a long read has got." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "Only colour changes, and only as fast as the reader scrolls; nothing moves or plays on its own. With prefers-reduced-motion the text shows in full colour.",
        "The muted-foreground default keeps 4.5:1 on the background at every step. If you pass a lighter from colour for a stronger effect, keep the text large (24px and up) and check the contrast of that colour.",
      ],
    },
  ],
  whenToUse: ["One paragraph or statement you want people to actually read, at display size, on a page that scrolls."],
  whenNotToUse: [
    "Body copy, forms or anything people need to read at a glance: dim words slow them down.",
    "Text that animates on its own, without scrolling: use [Text Animate](/docs/text-animate).",
  ],
};

export default meta;
