import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "photo-details",
  title: "Photo Details",
  description:
    "A photo with its file details tucked under it. Details raises a sheet of facts over the lower half of the picture while the picture slides up by half that height, so its middle stays in view and nothing below the card moves. Copy every line at once, or add your own buttons beside it.",
  section: "Components",
  category: "Media",
  usedFor: ["Press and brand asset pages: size, licence and credit next to the picture", "Archives and collections with shelf marks, scan data and checksums", "A photographer's page with camera settings for those who want them"],
  examples: [
    { title: "Photo Details", controls: [], registry: ["photo-details"] },
    { title: "In a grid, one open at a time", controls: [], registry: ["photo-details"] },
  ],
  registry: ["photo-details"],
  props: [
    {
      rows: [
        { name: "src / srcSet / sizes / alt / width / height", type: "as on <img>", default: "src, alt, width, height required", description: "The photo." },
        { name: "fileName", type: "string", default: "required", description: "The line under the photo; names the sheet and is the first line copied." },
        { name: "details", type: "{ label, value, mono? }[]", default: "required", description: "The facts in reading order. mono sets a checksum or a path in the monospace font." },
        { name: "note", type: "ReactNode", description: "A sentence over the facts. Left out, the file name stands there in full." },
        { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void", default: "- / false / -", description: "Whether the sheet is up. Control it to keep one open in a grid." },
        { name: "copyable", type: "boolean", default: "true", description: "A button on the sheet that copies the file name and every fact as \"Label: value\" lines." },
        { name: "actions", type: "ReactNode", description: "Your own buttons before Details, such as Download." },
        { name: "photoClassName", type: "string", default: '"aspect-[4/3]"', description: "The photo's shape. Leave room for the facts: the sheet stops 64px short of the top and scrolls after that." },
        { name: "className", type: "string", description: "Classes for the card." },
      ],
    },
  ],
  handles: [
    "Measures the sheet and moves the picture by half of it, so what shows above is the middle of the photo and not its sky.",
    "Never changes the card's height: a grid of these stays aligned when one opens.",
    "Scrolls inside the sheet when there are more facts than room, and wraps long names, paths and checksums.",
    "Keeps the closed sheet out of the Tab order and away from screen readers and find in page.",
  ],
  states: [
    { state: "Open", moves: "The sheet rises from behind the bar, the photo slides up, the arrow turns", timing: "glide (about 410ms)" },
    { state: "Close", moves: "The same, back", timing: "glide (about 410ms)" },
    { state: "Copied", moves: "The copy glyph becomes a drawn check", timing: "base (180ms), back after 1.8s" },
    { state: "Reduced motion", moves: "The sheet and the photo are in place at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "photo-reflow", title: "Photo Reflow", note: "A few photos as one block." },
    { slug: "description-list", title: "Description List", note: "The same facts when they should always show." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Details is a button that says whether the sheet is open and points at it. The sheet is a labelled region with a real description list. Escape closes it from anywhere inside the card and puts focus back on Details.",
      ],
    },
  ],
  whenToUse: ["Facts that some people need and most do not.", "A grid of files whose cards must keep their size."],
  whenNotToUse: ["Editing alt text, tags or a focal point: use [Media Library](/docs/media-library).", "A plain caption: put it under the photo."],
};

export default meta;
