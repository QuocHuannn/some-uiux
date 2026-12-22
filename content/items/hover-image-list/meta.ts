import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "hover-image-list",
  title: "Hover Image List",
  description:
    "An index of links set as large lines of type. Point at a line and its picture appears beside the pointer, trails it with a little weight, leans into the movement and rolls like a reel from one line to the next. Keyboard focus shows the picture beside the line, and on touch or in a narrow column every line carries its own thumbnail.",
  section: "Components",
  category: "Media",
  usedFor: ["Selected work on a studio or portfolio page", "A menu, an exhibition list or a season's programme", "An archive or journal index where titles come first"],
  examples: [{ title: "Hover Image List", controls: ["Picture", "With the pointer At the end"], registry: ["hover-image-list"] }],
  registry: ["hover-image-list"],
  props: [
    {
      rows: [
        { name: "items", type: "HoverImageItem[]", default: "required", description: "Each is { id, title, href, image, focus?, note?, meta? }. note is a short line under the title, meta stands at the far end, focus is a CSS object-position." },
        { name: "label", type: "string", default: "required", description: "Names the list for screen readers." },
        { name: "picture", type: '"pointer" | "aside"', default: '"pointer"', description: "pointer: the picture trails the pointer. aside: it stays at the end of the list, level with the line." },
        { name: "imageWidth / imageRatio", type: "number", default: "260 / 4 / 3", description: "Width in px, never more than 40% of the list, and shape (width over height)." },
        { name: "onSelect", type: "(item, event) => void", description: "A line was followed. Call event.preventDefault() for client-side routing." },
        { name: "onActiveChange", type: "(id | null) => void", description: "The line whose picture shows, or null." },
        { name: "className", type: "string", description: "Classes for the list's box." },
      ],
    },
  ],
  handles: [
    "Keeps the picture beside the pointer and never under it, on the other side when there is no room, and inside the list.",
    "Appears where the pointer is on the first line, then travels; leaving and coming back starts fresh.",
    "Dims the other lines only while a picture shows, to the muted text colour, which still passes contrast.",
    "Moves with transforms on two springs and renders nothing while the pointer moves; pictures load lazily.",
  ],
  states: [
    { state: "Pointer on a line", moves: "The picture fades in at the pointer; other lines dim", timing: "base (180ms)" },
    { state: "On to another line", moves: "The reel rolls to that picture while the window trails the pointer", timing: "glide (about 410ms)" },
    { state: "Keyboard focus", moves: "The picture shows toward the end of the focused line", timing: "base (180ms)" },
    { state: "Touch or under 512px", moves: "A thumbnail in every line, no floating picture", timing: "-" },
    { state: "Reduced motion", moves: "The picture stands beside the line, without trailing, leaning or rolling", timing: "0ms" },
  ],
  worksWith: [
    { slug: "image-trail", title: "Image Trail", note: "Photos scattered in the pointer's wake, with no list behind them." },
    { slug: "hover-card", title: "Hover Card", note: "A preview with text and buttons for a single link." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A plain list of links: the title, note and meta are the link's text. Pictures only repeat what the line says, so screen readers skip them; if a picture carries something the words do not, put it in the note.",
      ],
    },
  ],
  whenToUse: ["Five to fifteen entries whose names deserve the space and whose pictures help choose."],
  whenNotToUse: ["Things people pick by looking, such as products: use a grid of cards.", "Long lists that need sorting or filters: use a table."],
};

export default meta;
