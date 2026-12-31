import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "fit-headline",
  title: "Fit Headline",
  description:
    "A headline that always fills its box from edge to edge, at any width. One line or several, sharing one size or each filling the width like a poster. In a narrow box it takes another line before the letters get too small. Change the text and it fits at once, then springs to its new height.",
  section: "Components",
  category: "Text Animation",
  usedFor: [
    "The one big line of a landing page, an event or a campaign",
    "Cover and poster editors where people type the title themselves",
    "Cards of different widths that carry headlines of any length",
  ],
  examples: [
    { title: "Fit Headline", controls: [], registry: ["fit-headline", "button"] },
    { title: "Type the title", controls: ["Lines", "1 2 3", "Fill the width", "Every line Longest line"], registry: ["fit-headline", "input", "segmented-control"] },
    { title: "Any width", controls: ["Width"], registry: ["fit-headline", "slider"] },
  ],
  registry: ["fit-headline"],
  props: [
    {
      rows: [
        { name: "children", type: "string", description: "The headline, as plain text. A line break in it is kept as a line of its own." },
        { name: "as", type: "\"h1\" … \"h6\" | \"p\" | \"div\"", default: "\"h2\"", description: "The element to render." },
        { name: "lines", type: "number", default: "1", description: "Lines to start with. The words are shared out so the letters come out as large as they can." },
        { name: "maxLines", type: "number", default: "4", description: "Lines it may grow to in a narrow box, before the letters would go under min." },
        { name: "fit", type: "\"block\" | \"line\"", default: "\"block\"", description: "With several lines: block keeps one size and the longest line fills the box; line makes every line fill it." },
        { name: "min", type: "number (px)", default: "28", description: "Smallest letters. In a box too narrow even for maxLines they stay at this size and wrap." },
        { name: "max", type: "number (px)", description: "Largest letters. Text that reaches it no longer fills the width." },
        { name: "leading", type: "number", default: "0.95", description: "Line height, as a share of the font size." },
        { name: "tracking", type: "number (em)", default: "-0.03", description: "Letter spacing. Set it here and not with a class, so the first paint can count on it." },
        { name: "spring", type: "boolean", default: "true", description: "Letters spring to their new height when the text changes." },
        { name: "className / style / …heading props", type: "string / CSSProperties", description: "On the heading: font, weight, colour, alignment. The font size is worked out for you." },
      ],
    },
  ],
  handles: [
    "Sizes with CSS alone once the words are measured: the letters follow a resize by themselves and cannot lag behind the box or spill out of it. One check runs after the box has come to rest.",
    "Lines up the ink, not the letter boxes: the first and last letters touch the edges like in print, italics too. Joined scripts such as Arabic keep the small space around their letters.",
    "Measures again when a web font arrives, or when the weight, the case or the family changes.",
    "Stays one piece of ordinary text: select it, copy it, find it on the page, translate it. The line breaks are not in the copy.",
    "Fits at once from side to side while someone types; only the height springs, and what is below moves with it.",
  ],
  states: [
    { state: "At rest", moves: "Nothing; no script runs", timing: "-" },
    { state: "Box resizes", moves: "Size follows the box; a line more or less where the letters would get too small", timing: "Same frame, in CSS" },
    { state: "Text changes", moves: "Fits the width at once, springs to the new height", timing: "Spring, about 400ms" },
    { state: "Web font arrives", moves: "Fits again", timing: "None" },
    { state: "Reduced motion", moves: "The new size is simply there", timing: "None" },
  ],
  worksWith: [
    { slug: "footer-wordmark", title: "Footer Wordmark", note: "A brand word as wide as the page, at the end of it." },
    { slug: "word-rotate", title: "Word Rotate", note: "One word of a headline that changes." },
    { slug: "inline-object-headline", title: "Inline Object Headline", note: "A headline with small pictures among the words." },
  ],
  notes: [
    {
      title: "First paint",
      paragraphs: [
        "Server HTML already fills the width: it uses average letter widths, which land within a few percent for most sans fonts. The browser swaps in the real widths before React's first paint. The number of lines comes from container queries, so a phone gets its extra lines from the server HTML too.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "It is one heading with plain text inside. Browser zoom makes the box narrower in page pixels, so letters that fill it keep their size until they reach min; from there they grow and wrap like the rest of the page. Keep min at a size that is comfortable to read.",
      ],
    },
  ],
  whenToUse: ["One headline is the design, and it has to look set by hand at every width."],
  whenNotToUse: [
    "Section headings on the same page: sizes that change with the words break the hierarchy. Use fixed sizes there.",
    "Long sentences: past ten words or so the letters get small, and a normal heading reads better.",
  ],
};

export default meta;
