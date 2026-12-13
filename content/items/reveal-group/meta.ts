import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "reveal-group",
  title: "Reveal Group",
  description:
    "A wrapper that brings its children in one after another when it scrolls into view: fade, slide, scale, blur or zoom, once or every time. IntersectionObserver and CSS transitions, no animation library and no frames after the reveal. Focus inside shows an item at once, and reduced motion shows everything immediately.",
  section: "Components",
  category: "Effects",
  usedFor: [
    "Feature grids, pricing cards and testimonials on a landing page",
    "Steps of a how-it-works list",
    "Any block that should arrive rather than already be there",
  ],
  examples: [
    { title: "Reveal Group", controls: ["Preset", "Fade Slide Scale Blur", "Replay", "Play again"], registry: ["reveal-group", "segmented-control", "button"] },
    { title: "On scroll", controls: [], registry: ["reveal-group"] },
  ],
  registry: ["reveal-group"],
  props: [
    {
      rows: [
        { name: "preset", type: "\"fade\" | \"slide\" | \"scale\" | \"blur\" | \"blur-slide\" | \"zoom\"", default: "\"slide\"", description: "How each item enters: slide rises 16px, scale grows from 94%, zoom from 80%, blur sharpens from 8px; all fade in." },
        { name: "stagger", type: "number (ms)", default: "80", description: "Delay between one item and the next. Counts at most ten items, so long lists do not keep people waiting." },
        { name: "duration / delay", type: "number (ms)", default: "600 / 0", description: "Length of each item's transition, and a wait before the first one." },
        { name: "once", type: "boolean", default: "true", description: "Reveal once. false hides the group again when it goes out below the view and replays it on the way back down; scrolling on never blanks what is above." },
        { name: "amount / rootMargin", type: "number, string", default: "0.15 / \"0px 0px -8% 0px\"", description: "How much of the group must be in view, and the view's margins, as for IntersectionObserver." },
        { name: "as / itemAs", type: "\"div\" | \"section\" | \"ul\" | \"ol\", \"div\" | \"li\"", default: "\"div\" / \"div\"", description: "The group and item elements. For a list use as=\"ul\" and itemAs=\"li\"." },
        { name: "className / itemClassName", type: "string", description: "On the group (make it a grid or a stack) and on every item (in a grid the items are the cells)." },
      ],
    },
  ],
  handles: [
    "Uses one IntersectionObserver per group and CSS transitions with each item's index as its delay; nothing runs once the reveal is done.",
    "Moves only opacity, transform and filter, so the layout never shifts; content is in the page from the start for search and screen readers.",
    "Shows a hidden item at once when focus lands inside it, so a keyboard user never tabs into something invisible.",
    "Shows everything at once with reduced motion, without IntersectionObserver, and without JavaScript (a noscript style).",
  ],
  states: [
    { state: "Before view", moves: "Items hidden (opacity 0 plus the preset's offset)", timing: "-" },
    { state: "Entering", moves: "Items transition in, in order", timing: "duration + index × stagger" },
    { state: "Left below (once false)", moves: "Hidden again, instantly", timing: "0ms" },
    { state: "Reduced motion", moves: "Everything visible, no transition", timing: "0ms" },
  ],
  worksWith: [
    { slug: "text-animate", title: "Text Animate", note: "For a heading that should animate word by word." },
    { slug: "scroll-text-reveal", title: "Scroll Text Reveal", note: "A paragraph that brightens as it scrolls." },
    { slug: "bento-section", title: "Bento Section", note: "A grid that reads well revealed cell by cell." },
  ],
  notes: [
    {
      title: "Motion and accessibility",
      paragraphs: [
        "The items are ordinary content in the page from the start; only how they look waits for the reveal. Before hydration they render hidden, as the reveal needs; without JavaScript a noscript style shows them.",
        "With prefers-reduced-motion everything shows at once with no transition.",
      ],
    },
  ],
  whenToUse: ["A few blocks of a landing or marketing page that should arrive as the reader gets to them."],
  whenNotToUse: [
    "App screens, tables and forms people work in: content should be there when they look.",
    "Animating the words of one heading: use [Text Animate](/docs/text-animate).",
  ],
};

export default meta;
