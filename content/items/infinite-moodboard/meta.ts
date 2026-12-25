import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "infinite-moodboard",
  title: "Infinite Moodboard",
  description:
    "A board of photos that never runs out in any direction. Drag it and let go to send it gliding, scroll it with two fingers or a mouse wheel, or step it a cell at a time with the arrow keys. Each photo lags the movement by its own small amount, so the board loosens while it travels and tightens when it stops. Press a photo and it swells out of its place until it fills the frame, the rest going soft behind it; press it again or hit Escape and it returns.",
  section: "Components",
  category: "Media",
  usedFor: ["Inspiration and reference boards meant for wandering", "A large set of pictures shown in a small frame with no pages", "Portfolio or brand image walls"],
  examples: [{ title: "Infinite Moodboard", controls: ["Open"], registry: ["infinite-moodboard"] }],
  registry: ["infinite-moodboard"],
  props: [
    {
      rows: [
        { name: "photos", type: "MoodboardPhoto[]", default: "required", description: "Each is { src, alt, width, height }; tiles keep the file's proportions. The set tiles the board so that, from 20 photos up, no photo sits next to a copy of itself." },
        { name: "cellSize", type: "number", default: "frame width / 4 (130 to 240)", description: "Px per cell; every cell holds one photo." },
        { name: "onOpenChange", type: "(photo | null) => void", description: "The photo that grew to fill the frame, then null when it goes back." },
        { name: "label", type: "string", default: "\"Moodboard\"", description: "Names the board region." },
        { name: "aspectRatio", type: "string", default: "\"16 / 11\"", description: "Frame proportions as a CSS aspect-ratio value." },
      ],
    },
  ],
  handles: [
    "A drag moves the board exactly with the hand; on release the last 90ms of movement carries on and slows away like a scrolled page (frame step capped at 64ms)",
    "Tiles lag the view by different amounts, so the layout loosens as the board travels and snaps back into its grid when it stops",
    "Only the cells around the frame are mounted (one ring beyond the edges); React renders only when that range changes and the loop stops at rest",
    "Tab stops on one photo and then leaves the board; the arrow keys walk from photo to photo, and one that is partly outside the frame glides fully into view, and the frame itself never scrolls",
    "The open photo grows from its tile's exact place and flies back to it; focus moves to it on open and back to the tile on close",
    "Wheel and trackpad panning are captured inside the frame; Ctrl + wheel is left to the browser's zoom",
  ],
  states: [
    { state: "Drag / throw", moves: "Board follows the hand, then glides and slows; tiles trail by depth", timing: "325ms decay" },
    { state: "Arrow key", moves: "Focus goes to the next photo; the board glides if it is outside", timing: "eased, about 300ms" },
    { state: "Photo opens", moves: "Photo grows to fill the frame; the board blurs, dims and shrinks a little", timing: "420ms glide" },
    { state: "Photo closes", moves: "Photo flies back to its tile", timing: "280ms" },
    { state: "Reduced motion", moves: "No glide after a throw, no trail; the open photo fades in and out", timing: "180ms fade" },
  ],
  worksWith: [
    { slug: "photo-grid", title: "Photo Grid", note: "An ordered library with a count and zoom levels." },
    { slug: "folder-stack", title: "Folder Stack", note: "A handful of photos revealed from a folder." },
    { slug: "cover-flow", title: "Cover Flow", note: "A short set seen one at a time." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The frame is a region named by label with the role description \"pannable board\". Each mounted tile is a button named by its alt text; focus rings show for the keyboard only. Tab stops on one photo, because the board has no end, and the arrow keys go to the photo beside it.",
        "Enter or Space grows the focused photo; the open photo is a button named with the alt text and \"Close\", and it takes focus. Escape or a press closes it and focus goes back to its tile. The board behind is inert while a photo is open.",
      ],
    },
  ],
  whenToUse: ["Collections meant for browsing without an order.", "Showing many pictures in a fixed frame."],
  whenNotToUse: ["Sets that need an order, a count or a position: use [Photo Grid](/docs/photo-grid) or [Carousel](/docs/carousel).", "Product photos with variants: use [Product Gallery](/docs/product-gallery)."],
};

export default meta;
