import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "stacked-sections",
  title: "Stacked Sections",
  description:
    "Sections that pin and stack like cards as you scroll. Each one slides up over the last, which shrinks back and dims a little, leaving a strip of every earlier card in view. Sticky positioning plus one scroll-linked transform per card; keyboard focus never lands under a covering card; reduced motion keeps the stack without the scaling.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "A feature tour told in steps",
    "A \"how it works\" section on a landing page",
    "Case studies or plans that should feel like a deck",
  ],
  examples: [
    { title: "Stacked Sections", controls: ["Scale back", "Dim"], registry: ["stacked-sections", "switch"] },
    { title: "Under a sticky header", controls: [], registry: ["stacked-sections"] },
  ],
  registry: ["stacked-sections"],
  props: [
    {
      rows: [
        { name: "children", type: "ReactNode", description: "One pane per child. Give each its own background and a height that fills most of the view; later panes cover earlier ones." },
        { name: "offset", type: "number (px)", default: "28", description: "How far below the previous one each pane pins: the strip of every earlier pane that stays visible." },
        { name: "top", type: "number (px)", default: "0", description: "Where the first pane pins, from the top of the scroller. Set it to your sticky header's height (plus some air)." },
        { name: "scaleStep", type: "number", default: "0.04", description: "How much smaller each level of depth ends up while covered: the first of four panes ends at 88%. 0 for no scaling." },
        { name: "dim", type: "boolean", default: "true", description: "Fade covered panes towards the background colour (up to 45%), so the stack reads as depth." },
        { name: "gap", type: "number (px)", default: "16", description: "Space between panes before they pin." },
        { name: "className / paneClassName", type: "string", description: "On the deck, and on each pane wrapper (the part that scales). Give the wrapper your card's radius so the dim follows its corners." },
      ],
    },
  ],
  handles: [
    "Pins with position: sticky alone, so the stack works without JavaScript; the script only adds the scale and the dim.",
    "Scales each covered pane from its top edge towards its depth as the next pane rises, from a passive, rAF-throttled scroll listener on the nearest scroller that is attached only while the deck is near the view.",
    "Measures in layout pixels, so it stays right inside a zoomed or scaled preview.",
    "Scrolls back when keyboard focus lands in a pane a later pane covers, so the focused element is never hidden.",
    "Pins under a sticky header with top, and pads the deck so the last pane gets to pin too.",
  ],
  states: [
    { state: "Before the deck", moves: "Panes in the flow", timing: "-" },
    { state: "Next pane rising", moves: "Current pane scales back from its top edge and dims", timing: "Tied to scroll" },
    { state: "Covered", moves: "Holds its depth scale and dim, a strip still visible", timing: "-" },
    { state: "Reduced motion", moves: "Panes still pin and stack; no scale, no dim", timing: "-" },
  ],
  worksWith: [
    { slug: "reveal-group", title: "Reveal Group", note: "Brings the content inside a pane in as it arrives." },
    { slug: "scroll-text-reveal", title: "Scroll Text Reveal", note: "A statement to open or close the tour." },
    { slug: "scroll-over-hero", title: "Scroll-over Hero", note: "A hero that the page scrolls over, the same family of effect." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The panes are ordinary content in reading order; nothing is hidden from screen readers. When a keyboard user tabs into a pane that a later one covers, the scroller moves back until the focused element is clear.",
        "Only transform and opacity change, and only as fast as the reader scrolls. With prefers-reduced-motion the panes still pin and stack (that is plain scrolling) but do not scale or dim.",
      ],
    },
  ],
  whenToUse: ["Three to six steps of a story where each step is worth a full screen."],
  whenNotToUse: [
    "Reference content people jump around in: pinned panes hide what came before.",
    "Short panes or many of them: the stack gets crowded; use a list with [Reveal Group](/docs/reveal-group).",
  ],
};

export default meta;
