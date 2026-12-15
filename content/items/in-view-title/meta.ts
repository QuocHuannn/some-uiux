import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "in-view-title",
  title: "In-View Title",
  description:
    "A section title that reveals itself once it scrolls into view. Words sharpen out of a blur, rise out of a clip word by word or line by line, open from tight letter spacing, or are uncovered by a soft-edged wipe. A title the reader has already scrolled past shows at once.",
  section: "Components",
  category: "Text Animation",
  usedFor: ["Section headings on landing and feature pages", "Chapter titles in long docs or reports", "Headings that should replay on every entry"],
  examples: [
    { title: "In-View Title", controls: ["Variant", "Blur Words Lines Tracking Wipe"], registry: ["in-view-title"] },
    { title: "Long, short and RTL", controls: ["Text", "Long Short Emoji RTL", "Reveal", "Once Every entry", "Variant", "Blur Words Lines Tracking Wipe"], registry: ["in-view-title"] },
  ],
  registry: ["in-view-title"],
  props: [
    {
      rows: [
        { name: "text", type: "string", description: "The title. Required." },
        { name: "variant", type: '"blur" | "word" | "line" | "tracking" | "wipe"', default: '"blur"', description: "Blur suits most headings; word and line rise out of a clip for editorial pages; tracking opens tight letter spacing; wipe uncovers the title from its start through a soft edge." },
        { name: "as", type: '"h1" | "h2" | "h3" | "h4"', default: '"h2"', description: "The heading level." },
        { name: "lines", type: "string[]", description: "Line breaks for the line variant. Default the whole text as one line." },
        { name: "once", type: "boolean", default: "true", description: "Reveal only the first time, or hide when it leaves and reveal again on every entry." },
        { name: "id", type: "string", description: "On the heading, for anchors and aria-labelledby." },
        { name: "className", type: "string", description: "On the wrapper: size and weight the title here." },
      ],
    },
  ],
  handles: [
    "A title already above the viewport when the page loads, or scrolled past quickly, shows instead of waiting",
    "Server-rendered titles show on their own after 2.4s if scripts are slow; a page whose scripts came later keeps them still instead of animating again",
    "Stagger is capped at 0.4s across the title however many words it has",
    "Clips leave room for descenders and the blur without changing layout",
    "Emoji and accents stay whole; right-to-left titles keep their order and the wipe starts from their side; joining scripts open word by word in the tracking variant",
  ],
  states: [
    { state: "Reveal", moves: "Transform settles longest, the blur clears at 78% and opacity leads at 56%, so text reads before it fully arrives", timing: "0.8–0.9s, ease out, staggered" },
    { state: "Hide (once off)", moves: "A quick fade with no stagger", timing: "140ms" },
    { state: "Reduced motion", moves: "The title shows at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "text-animate", title: "Text Animate", note: "Any text, piece by piece, with fade, blur, slide or scale presets." },
    { slug: "scroll-text-reveal", title: "Scroll Text Reveal", note: "A paragraph that follows scroll progress." },
    { slug: "wave-text", title: "Wave Text", note: "A playful heading that reacts to hover." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The heading keeps its level and its name: screen readers read the title once from a visually hidden copy, and the moving pieces are hidden from them.",
      ],
    },
  ],
  whenToUse: ["Section headings that should arrive with the section, consistently across a page.", "Editorial pages where a clipped rise or a wipe sets the tone."],
  whenNotToUse: [
    "Body text, captions or anything that is not a heading: use [Text Animate](/docs/text-animate).",
    "Text that should follow the scroll position: use [Scroll Text Reveal](/docs/scroll-text-reveal).",
  ],
};

export default meta;
