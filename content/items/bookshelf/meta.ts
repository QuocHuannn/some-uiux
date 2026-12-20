import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "bookshelf",
  title: "Bookshelf",
  description:
    "Books standing spine out on a shelf. Press one and it turns on a spring to face you, the cover swinging round from behind the spine while its neighbours slide over to make room; press it again, pick another or hit Escape and it turns back. The book under the pointer or keyboard lifts off the shelf, spines darken as they turn away and covers brighten as they come round. Drawn spines and covers in nine cloth colours, or your own artwork.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "A reading list, a library or a book club's picks on a personal site",
    "A shelf of guides, reports or course modules where each one has a cover worth showing",
    "A playful picker for a small set of named things: recipe collections, sketchbooks, albums",
  ],
  examples: [
    { title: "Bookshelf", controls: [], registry: ["bookshelf"] },
    { title: "Your own covers", controls: [], registry: ["bookshelf"] },
  ],
  registry: ["bookshelf"],
  props: [
    {
      rows: [
        { name: "books", type: "BookshelfBook[]", description: "The books in shelf order: { id, title, author?, tone?, height?, thickness?, spine?, cover? }." },
        { name: "value / defaultValue", type: "string | null", default: "null", description: "Id of the open book, controlled or uncontrolled. At most one book is open." },
        { name: "onValueChange", type: "(id: string | null) => void", description: "Called with the opened book's id, or null when it turns back." },
        { name: "label", type: "string", description: "Accessible name of the shelf, e.g. \"Reading list\"." },
        { name: "coverRatio", type: "number", default: "0.68", description: "Cover width as a share of each book's height, so short and tall books keep a book's proportions." },
        { name: "gap", type: "number", default: "4", description: "Space between books in px." },
        { name: "className / style", type: "string / CSSProperties", description: "The root's class and style." },
      ],
    },
    {
      title: "BookshelfBook",
      rows: [
        { name: "id / title / author", type: "string", description: "The button is named \"title, author\". The drawn spine prints the title and the author's initials; the drawn cover prints both." },
        { name: "tone", type: '"moss" | "ink" | "clay" | "saffron" | "plum" | "sky" | "rust" | "sand" | "slate"', default: '"slate"', description: "Cloth colour of the drawn spine and cover, with a matching ink and an accent for the bands." },
        { name: "height / thickness", type: "number", default: "220 / 40", description: "Book height and spine thickness in px." },
        { name: "spine / cover", type: "ReactNode", description: "Your own artwork for either face. Both render inside the book's button and are hidden from assistive technology: no links or controls inside." },
      ],
    },
  ],
  handles: [
    "Neighbours glide on transforms: books sit at positions computed from each turned book's projected width, so the shelf never re-lays out during a turn",
    "One frame loop steps every book's turn and lift springs, catches a book mid-turn when you change your mind, caps its time step, and stops once everything is still",
    "One Tab stop for the shelf: ArrowLeft, ArrowRight, Home and End move between books, Enter or Space opens and closes, Escape closes (without closing an enclosing dialog)",
    "The focus ring is drawn on the face you see, the spine when closed and the cover when open, so it turns with the book",
    "A lift that follows the book, not the hit area, so hovering the bottom edge cannot make it flicker",
    "Wider than its box, the shelf scrolls sideways and an opened book is scrolled fully into view",
  ],
  states: [
    { state: "Hover or focus", moves: "Book lifts 8px off the shelf", timing: "spring, about 300ms" },
    { state: "Open", moves: "Book turns 90° to show its cover, spine darkens, cover brightens, neighbours slide aside", timing: "spring, about 500ms" },
    { state: "Close", moves: "The reverse; another book opening closes the first at the same time", timing: "spring, about 500ms" },
    { state: "Reduced motion", moves: "Books cut open or shut with a 150ms fade; nothing lifts", timing: "150ms" },
  ],
  worksWith: [
    { slug: "cover-flow", title: "Cover Flow", note: "Browse many covers face on, one at a time." },
    { slug: "page-curl", title: "Page Curl", note: "Open a short book and turn its pages." },
    { slug: "folder-stack", title: "Folder Stack", note: "The same playful reveal for a set of photos." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each book is a button named by its title and author, with aria-expanded while it shows its cover. The drawings are decorative. Put what the open book means somewhere readable, as both examples do with a line or card beside the shelf, because a cover is a picture.",
      ],
    },
  ],
  whenToUse: ["Up to a dozen or so items whose physical metaphor helps: books, guides, collections."],
  whenNotToUse: [
    "Long catalogues or search results: use a grid of cards, or [Cover Flow](/docs/cover-flow) for browsing covers.",
    "Choosing between options in a form: use [Choice Cards](/docs/choice-cards).",
  ],
};

export default meta;
