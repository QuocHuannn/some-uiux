import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-portfolio",
  title: "Illustrator Portfolio",
  description:
    "The website of one illustrator who draws things from a postage stamp to a gable wall, sorted by how big they really are. The index is a cutting mat with every piece at its true size against the others: pull the tape measure and the stamp shrinks to a speck while the poster walks in. A piece opens at its own address with the finished print over its pencil drawing, a view at actual size, three details and Smaller and Larger. Then prices, free days by month, and a commission form that asks how big the thing is. Seven drawings included, all code. Light and dark.",
  section: "Templates",
  category: "Landing pages",
  usedFor: ["An illustrator, muralist, printmaker or photographer's site", "A maker whose work comes in very different sizes: quilts, signs, ceramics, models", "A small studio's index with a page per project", "A commission page with availability and a waiting list"],
  examples: [
    { title: "Illustrator Portfolio", controls: [], registry: ["template-portfolio"] },
    { title: "A quilter with closed books", controls: [], registry: ["template-portfolio"] },
  ],
  registry: ["template-portfolio"],
  props: [
    {
      rows: [
        { name: "maker", type: "Maker", default: "a made-up illustrator in Rotterdam", description: "Everything on the page: name, headline, the pieces with their width and height in centimetres, story, inks and details, prices, free days by month and the contact copy. `open: false` turns the form into a waiting list." },
        { name: "maker.words", type: "Partial<PortfolioWords>", default: "PORTFOLIO_WORDS", description: "Every label, sentence and message the page adds around your data. Set only the ones you want to say differently, or all of them for another language." },
        { name: "maker.works[].art", type: "ComponentType<ArtProps>", description: "Draws the piece edge to edge at its own proportions. It gets `view` (a crop, as a viewBox) and `pencil`. An SVG gives you crops and the actual size view for free; a component around an <img> works for the index." },
        { name: "onSend", type: "(enquiry) => Promise<void>", description: "Sends the request: name, email, the piece it is about the size of, a start month and the message. Reject with an Error to keep the form filled in and show its message." },
        { name: "defaultIndex", type: "number", default: "2", description: "The piece the mat opens on." },
        { name: "mat", type: "[day, night]", default: "cutting mat green", description: "The mat's colour in light and dark. Keep both deep enough for white text." },
        { name: "theme / className", type: "\"auto\" | \"light\" | \"dark\" / string", default: "\"auto\" / -", description: "Follows the host page's theme, or keeps one. Classes for the page root." },
        { name: "Data", type: "portfolio-data.ts, portfolio-art.tsx", description: "MAKER, PORTFOLIO_WORDS and their types; the seven drawings, their inks and the CSS of the pencil view." },
      ],
    },
  ],
  handles: [
    "Draws every piece at its true size against the others and zooms between them about one fixed point, with a grid that switches from millimetres to metres and heights down the side.",
    "Moves by the tape measure, the arrows beside it, a swipe, a press on a neighbour or the arrow keys, and prints a coin, a pencil, a chair or a person next to the piece for scale.",
    "Opens a piece at its own address, so Back, reload and a shared link work without a router; Left and Right step through the pieces and Escape goes back to the same spot on the mat.",
    "Shows a piece whole, over its pencil drawing with a divider to drag, or at actual size to pan around with a drag or the arrow keys.",
    "Lists the same pieces as plain links, for anyone who would rather read than pull.",
    "Takes a request with checks as fields are fixed, a typo catch on the email domain, a failure that keeps every word, and a sent state that reads it back. A piece fills in the size for you.",
  ],
  states: [
    { state: "First render", moves: "The mat stands still on the third piece", timing: "none" },
    { state: "Another piece", moves: "The camera zooms to it; the tape glides with it", timing: "a spring, about 0.6s, and it turns mid-flight" },
    { state: "Open a piece", moves: "The view is replaced and the page returns to its top; focus lands on the title", timing: "at once" },
    { state: "Sending, failed, sent", moves: "The button spins; a failure explains itself above the button; a sent request replaces the form", timing: "as onSend answers" },
    { state: "Reduced motion", moves: "The mat and the tape jump to the piece", timing: "0ms" },
  ],
  worksWith: [
    { slug: "ruler-slider", title: "Ruler Slider", note: "Installed with it. The tape measure." },
    { slug: "compare-slider", title: "Compare Slider", note: "Installed with it. Pencil against print." },
    { slug: "email-input", title: "Email Input", note: "Installed with it. Catches a mistyped domain." },
    { slug: "form-field", title: "Form Field", note: "Installed with it. Labels, hints and errors that do not shift the form." },
    { slug: "lightbox", title: "Lightbox", note: "If your details are photographs rather than crops of one drawing." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The mat is a picture for the eye and is hidden from screen readers; the tape is a slider that reads each size, the title beside it is live, and the list under it links to every piece.",
        "Arrow keys step through pieces only when nothing that uses them has focus: the tape, the pencil divider, the actual size view and every field keep their own.",
      ],
    },
    {
      title: "Display font",
      paragraphs: ["Headings use a font the visitor already has: Futura on Apple, Century Gothic or Trebuchet on Windows, the system bold elsewhere. Set `--su-display` on the page or any parent to use your own: `<PortfolioTemplate className=\"[--su-display:var(--font-brand)]\" />`."],
    },
    {
      title: "Actual size",
      paragraphs: ["The view uses CSS centimetres, which come close to real ones on most screens but are never exact. If that matters to your buyers, print the measurements too; the page already does."],
    },
  ],
  whenToUse: ["One maker's work, where size is part of the story.", "A portfolio of 5 to 12 pieces that each deserve a page."],
  whenNotToUse: ["A large photo archive: use [Photo Grid](/docs/photo-grid).", "A studio that sells a product or a subscription: use [Generation studio landing page](/docs/template-studio-landing)."],
};

export default meta;
