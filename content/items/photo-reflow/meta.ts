import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "photo-reflow",
  title: "Photo Reflow",
  description:
    "Two to eight photos in one frame that rearranges instead of opening a viewer. Switch between a mosaic, a feature with a strip under it and an even row; press any photo to give it the large place, and press the large one to fill the frame. Photos glide to their new places and re-crop on the way, so nothing stretches and the page around them never moves.",
  section: "Components",
  category: "Media",
  usedFor: ["The photos of a story, a trip or a listing, set as one block in the text", "A project page where the reader picks which picture leads", "A shop or venue page with a handful of photos that should not open a popup"],
  examples: [
    { title: "Photo Reflow", controls: [], registry: ["photo-reflow"] },
    { title: "Driven by the page", controls: [], registry: ["photo-reflow"] },
  ],
  registry: ["photo-reflow"],
  props: [
    {
      rows: [
        { name: "photos", type: "ReflowPhoto[]", default: "required", description: "Two to eight of { id, src, alt, width, height, caption?, focus? }. width and height are the file's own size; focus is the part to keep when cropped, [left, top] in percent." },
        { name: "label", type: "string", default: "required", description: "Names the set for screen readers." },
        { name: "layout / defaultLayout / onLayoutChange", type: '"mosaic" | "feature" | "row"', default: '"mosaic"', description: "The arrangement. Leave out layout for an uncontrolled one." },
        { name: "lead / defaultLead / onLeadChange", type: "string / string / (id) => void", default: "first photo", description: "The photo in the large place." },
        { name: "controls", type: "boolean", default: "true", description: "The layout switch over the frame. Turn it off when the page drives layout." },
        { name: "captions", type: "boolean", default: "true", description: "The line under the frame: the lead's caption (or its alt text) and its place in the set." },
        { name: "frameClassName", type: "string", default: '"aspect-[4/5] @lg:aspect-[16/9]"', description: "The frame's shape. --su-gap and --su-tile-r set the gap and the corners." },
        { name: "className", type: "string", description: "Classes for the root." },
      ],
    },
  ],
  handles: [
    "Draws each photo from its old box to its new one by moving, scaling and cropping the picture, so it is reframed like a print and never squashed.",
    "Gives buttons their new place at once, so a quick second press lands on what is under the pointer; a change in mid-glide starts from where every photo is drawn.",
    "Stacks the large photo over the small ones in narrow containers, measured on the component and not on the screen.",
    "Keeps the photos behind a filled frame out of the Tab order and away from screen readers until it closes.",
    "Works before JavaScript: the arrangement is plain CSS, only the glide needs a script.",
  ],
  states: [
    { state: "Layout or lead changes", moves: "Every photo glides to its place and re-crops; growing photos pass over shrinking ones", timing: "glide (about 410ms)" },
    { state: "Large photo pressed", moves: "It fills the frame while the others fade; pressing it again or Escape puts it back", timing: "glide (about 410ms)" },
    { state: "Hover on a small photo", moves: "A light veil", timing: "base (180ms)" },
    { state: "Reduced motion", moves: "Photos are in their new places at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "lightbox", title: "Lightbox", note: "When people need the whole uncropped picture, zoom and download." },
    { slug: "photo-details", title: "Photo Details", note: "One photo with its facts." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each photo is a button named by its alt text, in the order you pass them whatever the layout; the large one is marked as pressed. Enter or Space gives a photo the large place, and on the large one fills the frame, which Escape undoes without moving focus. Each change is read out in a polite live region. The switch is a radio group with arrow keys.",
      ],
    },
  ],
  whenToUse: ["A few photos that belong to the text around them, where one of them should lead.", "A gallery next to a list, where picking a line brings its photo forward."],
  whenNotToUse: ["More than eight photos: use [Photo Grid](/docs/photo-grid).", "Photos that must be seen uncropped: use [Lightbox](/docs/lightbox)."],
};

export default meta;
