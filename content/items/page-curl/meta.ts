import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "page-curl",
  title: "Page Curl",
  description: "A short flip book of fixed-size pages. Pull a page by its corner and it folds along a crease that follows the hand, its back lit at the curl and a shadow falling on the page beneath; let go past the middle or flick it and it turns, otherwise it lies back. Tap a page, press an arrow key or use the buttons below and it swings over through a raised arc.",
  section: "Components",
  category: "Effects",
  usedFor: ["Lookbooks, zines and brand stories where the paper itself sets the mood", "Menus, catalogues and reports with only a few spreads", "A portfolio or yearbook teaser on a landing page"],
  examples: [
    { title: "Page Curl", controls: [], registry: ["page-curl"] },
    { title: "Lunch menu", controls: ["Jump", "Mains Close the menu"], registry: ["page-curl", "button"] },
    { title: "Edge cases", controls: ["Case", "288px, two pages Sixteen pages No controls"], registry: ["page-curl", "segmented-control"] },
  ],
  registry: ["page-curl"],
  props: [
    {
      rows: [
        { name: "pages", type: "ReactNode[]", description: "Page contents in reading order. Each renders into a page-sized slot, so keep them simple and fixed in layout. Page one is the cover, shown by itself in the right slot; with an even number of pages the last one closes the book from the left." },
        { name: "view / defaultView", type: "number", default: "0", description: "Controlled or initial view: 0 is the cover, view v shows pages 2v and 2v + 1 (one-based). A host change of one step plays the turn; a bigger jump swaps at once." },
        { name: "onViewChange", type: "(view: number) => void", description: "Called once a page has finished turning (or after Home and End)." },
        { name: "ratio", type: "number", default: "0.7", description: "Page width divided by page height. The book takes the width of the root and the height follows." },
        { name: "label", type: "string", default: '"Flip book"', description: "Accessible name of the book." },
        { name: "intro", type: "boolean", default: "true", description: "One corner lift on the cover when the book first scrolls into view." },
        { name: "hint", type: "ReactNode | null", default: '"Pull a corner to turn"', description: "Line under the outer corner of the cover, gone after the first touch or key. null hides it." },
        { name: "nav", type: "boolean", default: "true", description: "Previous and next buttons with the visible pages and the total under the book." },
        { name: "labels", type: "{ previous?, next?, cover?, back?, instructions?, status? }", description: "Button names, the count words for the covers, the keyboard description and the status text (a function of the first page, last page and total)." },
        { name: "className / style", type: "string / CSSProperties", description: "Applied to the root. The open spread fills its width, which is why a 288px root still gives two legible pages." },
      ],
    },
  ],
  handles: [
    "The crease crosses the line from the grabbed corner to the hand at right angles, halfway along it; the page follows from wherever it was grabbed, and the nearer outer corner (top or bottom) is the one that travels",
    "Paper cannot stretch: the dragged corner is clamped to one page width from the spine along its own edge, and to one page diagonal from the far end of the spine",
    "The back of the sheet is the next page, reflected across the crease with its content pre-mirrored, lit along the curl; the page beneath gets a shadow at the fold that darkens as the sheet stands up",
    "Let go past the middle, or flick toward the spine faster than 0.35px/ms, and the page finishes the turn on a spring seeded with the hand's speed; a flick back or a short pull lays it down again",
    "A mouse near an outer corner lifts it; a tap, a key (arrows, Page Up, Page Down) or a nav button swings the page over in a raised 720ms arc, and pressing again mid-turn lands the running turn first, so rapid presses all count",
    "On its first appearance (60% visible) the cover's lower corner rises and drops back once; the hint under the corner goes for good after the first touch or key",
    "A closed book (the cover, or the back cover alone) slides to the centre; the turn layers only exist during a turn, and one rAF loop writes clip paths and matrices",
  ],
  states: [
    { state: "Cover", moves: "Book centred on its cover, hint under the corner", timing: "-" },
    { state: "Intro", moves: "Lower cover corner rises by a quarter page, then settles", timing: "Spring, holds 900ms" },
    { state: "Corner hover (mouse)", moves: "The corner lifts 26px", timing: "Spring" },
    { state: "Dragging", moves: "Crease follows the hand; curl light and shadow track it", timing: "Every frame" },
    { state: "Released", moves: "Turns or lies back with the release speed", timing: "Spring" },
    { state: "Tap, key or button", moves: "Lifted arc to the other side", timing: "720ms, ease in-out" },
    { state: "Opening or closing", moves: "The book slides between centred and open", timing: "500ms" },
    { state: "Reduced motion", moves: "No curl, intro or hover lift: spreads swap with a short fade; a sideways drag of 40px turns", timing: "160ms fade" },
  ],
  worksWith: [
    { slug: "cover-flow", title: "Cover flow", note: "A rail of covers that opens one of these books." },
    { slug: "carousel", title: "Carousel", note: "Use it instead for long or searchable sequences." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Tab stops on the book itself: a group announced as a \"flip book\" through aria-roledescription, named by label and described by the keyboard hint: arrow keys and Page Up/Down turn, Home and End go to the covers.",
        "While a page turns, the settled pages go inert and the moving copies are aria-hidden, so assistive tech never reads a page twice. A polite status reads the pages now open after each turn the user makes, for example \"Showing pages 4 and 5 (7 in all)\".",
        "The two arrow buttons under the book carry names (Previous page, Next page). At the covers they stay focusable with aria-disabled, so focus never drops. The page counter and the corner hint are hidden from screen readers, since the status already says the same.",
      ],
    },
  ],
  whenToUse: ["Short visual sequences of four to sixteen pages where turning a page is part of the experience: lookbooks, zines, menus, reports, portfolios."],
  whenNotToUse: [
    "Long or searchable material: a [Carousel](/docs/carousel) or a plain scrolling page.",
    "Documents people zoom into or copy from: a PDF or document viewer serves them better.",
  ],
};

export default meta;
