import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "expandable-card",
  title: "Expandable Card",
  description:
    "One summary card that opens its details in place. The header is the toggle; width and height grow together on one curve, so the card can widen into free room as it opens. The details fade in once there is room and out before it shrinks, a second click reverses mid-way, and changed words in the summary line rise in while the rest hold still.",
  section: "Components",
  category: "Data display",
  usedFor: ["A plan, order or invoice with optional details", "A run or job whose status line updates live", "A settings summary that opens to its full form", "Cards in a feed that should stay compact until asked"],
  examples: [
    { title: "Expandable Card", controls: ["Billing", "Yearly Monthly", "When open", "Grow wider · Same width"], registry: ["expandable-card"] },
    { title: "Live summary and edge cases", controls: [], registry: ["expandable-card"] },
  ],
  registry: ["expandable-card"],
  props: [
    {
      rows: [
        { name: "title", type: "ReactNode", description: "Card heading inside the header button. Required." },
        { name: "description", type: "string", description: "Summary line under the title. When it changes, new or moved words rise in and unchanged words hold still." },
        { name: "children", type: "ReactNode", description: "The details. Laid out at their open width the whole time, so text never reflows while the card resizes." },
        { name: "expanded / defaultExpanded / onExpandedChange", type: "boolean", default: "false", description: "Open state, controlled or not." },
        { name: "width", type: "number", description: "Collapsed width cap in px. The card is centred and never wider than its container. Fills the container when omitted." },
        { name: "expandedWidth", type: "number", default: "width", description: "Open width cap in px, so the card grows sideways into more room when opened." },
        { name: "panelClassName", type: "string", description: "Classes on the details padding box." },
        { name: "className / ...article props", type: "string", description: "On the card (an article)." },
      ],
    },
  ],
  handles: [
    "Reversal: a click while it opens or closes turns around from the current size, without the close hold",
    "Growing sideways: with expandedWidth the card widens around its centre and is never wider than its container, so on a phone it simply fills the width",
    "Closed details are inert: links and buttons inside are out of the Tab order and hidden from screen readers",
    "Escape inside an open card closes it and returns focus to the header",
    "A live summary line: only the words that changed rise in, so a status that ticks forward reads as progress",
    "Long titles wrap, and a card with no summary keeps the 64px header so a list stays even",
  ],
  states: [
    { state: "Open", moves: "Width and height grow on one curve, the arrow turns; the details fade in once there is room", timing: "glide 410ms, details 280ms after 120ms" },
    { state: "Close", moves: "Details fade out first, then the box shrinks and the arrow turns back", timing: "120ms fade, glide after 60ms" },
    { state: "Summary update", moves: "Changed words rise 0.35em and clear a slight blur, one after another", timing: "280ms, 24ms stagger" },
    { state: "Reduced motion", moves: "Opens and closes at once; the summary swaps without motion", timing: "0ms" },
  ],
  worksWith: [
    { slug: "accordion", title: "Accordion", note: "A stack of titled sections, one or several open." },
    { slug: "morphing-dialog", title: "Morphing Dialog", note: "When the details need a full modal surface." },
    { slug: "text-clamp", title: "Text Clamp", note: "When the hidden part is running text, not structured details." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The header is a native button with aria-expanded and aria-controls pointing at the panel. Enter or Space toggle it; Escape closes the card from anywhere inside it.",
        "The summary keeps a screen-reader-only copy of the full line; the animated words are hidden from assistive technology so the line is read once, as a sentence.",
      ],
    },
    {
      title: "Motion",
      paragraphs: [
        "Size changes for real (no scale), so text, borders and corners never stretch. The height opens through grid rows, like the kit Fold, so nothing is measured in JavaScript; only the width is measured, from the room around the card.",
      ],
    },
  ],
  whenToUse: ["A single standalone card with a short summary and optional details.", "A summary that updates while the card is closed, such as a job or an order status."],
  whenNotToUse: [
    "A list of titled sections or an FAQ: use [Accordion](/docs/accordion).",
    "Long running text that should be cut to a few lines: use [Text Clamp](/docs/text-clamp).",
    "Details that need their own focus scope or full screen on a phone: use [Morphing Dialog](/docs/morphing-dialog).",
  ],
};

export default meta;
