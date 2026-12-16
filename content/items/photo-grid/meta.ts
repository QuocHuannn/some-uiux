import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "photo-grid",
  title: "Photo Grid",
  description:
    "A photo library in square cells that you zoom through a few column counts: pinch on a touch screen, hold Ctrl and scroll (or pinch a trackpad), press + and −, or pick a size in the header. Cells glide to their new places while the photo under your fingers stays put. Press a photo and it grows out of its cell into a viewer with a favourite button, a filmstrip, swipe to the next photo and a pull down to close.",
  section: "Components",
  category: "Media",
  usedFor: ["An album or a month of photos people browse and zoom through", "Picking favourites from a shoot or an upload", "A media library tab with a full-frame viewer"],
  examples: [{ title: "Photo Grid", controls: ["Columns", "Favourites", "Viewer"], registry: ["photo-grid"] }],
  registry: ["photo-grid"],
  props: [
    {
      rows: [
        { name: "photos", type: "GridPhoto[]", default: "required", description: "Each is { id, src, srcSet?, alt, width, height, title, detail? }: width and height give the file's real proportions, detail adds a subtitle in the viewer." },
        { name: "title", type: "string", default: "required", description: "Names the library in the header and the grid." },
        { name: "zoomLevels", type: "number[]", default: "[5, 3, 2]", description: "Column counts to step through, most columns first." },
        { name: "defaultColumns / onColumnsChange", type: "number / (columns) => void", default: "3 / -", description: "First column count (the nearest level), and every zoom change." },
        { name: "defaultFavorites / onFavoriteChange", type: "string[] / (id, favorite) => void", description: "Ids favourited at mount, and each toggle in the viewer." },
        { name: "onViewerChange", type: "(id | null) => void", description: "Receives the id on show whenever the viewer opens or moves, then null once closing begins." },
        { name: "className", type: "string", default: "h-[480px]", description: "The root is a container with a fixed height; set your own height here (320px at least)." },
      ],
    },
  ],
  handles: [
    "A zoom keeps the photo under the pointer, the fingers or focus at the same height on screen, and every nearby cell glides from its old box to its new one (moving and resizing)",
    "A pinch scales the grid live around the fingers and steps one level each time it passes about a third bigger or smaller, so one long pinch can step twice",
    "The viewer grows out of the photo's cell and shrinks back into it, scrolling the cell into view first when it has moved away",
    "Swipe sideways to change photo (it resists at the first and last), pull down past a quarter of the photo or flick to close; the backdrop thins as you pull",
    "Only one cell is a tab stop; the viewer keeps Tab inside it and hands focus back to the photo's cell when it closes",
    "Previous and Next buttons appear only for a mouse on frames 480px and wider; on touch and narrow frames, swipe and the filmstrip change photos",
  ],
  states: [
    { state: "Zoom", moves: "Cells move and resize to the new column count around the anchored photo", timing: "420ms glide" },
    { state: "Pinch in progress", moves: "The grid scales with the fingers (85% to 118%)", timing: "live" },
    { state: "Viewer opens / closes", moves: "Photo grows from its cell over a fading backdrop and shrinks back", timing: "420ms / 280ms" },
    { state: "Favourite", moves: "Heart and count pop in", timing: "280ms" },
    { state: "Reduced motion", moves: "Zooms, opening and closing land at once; swipes and pulls step without following the hand", timing: "0ms" },
  ],
  worksWith: [
    { slug: "lightbox", title: "Lightbox", note: "A viewer over the page for a few images with captions and downloads." },
    { slug: "cover-flow", title: "Cover Flow", note: "A depth rail for a handful of pictures." },
    { slug: "upload-queue", title: "Upload Queue", note: "Adding photos to the library." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The grid is a list labelled by the title; each photo is a button named by its alt text, with \", favourite\" added when it is one. Arrow keys move focus (one tab stop), PageUp and PageDown jump three rows, Home and End go to the ends, + and − zoom around the focused photo, Enter or Space opens it. The size buttons are toggle buttons named by their column count.",
        "The viewer is a modal dialog labelled by the photo's title, with focus on Close. Left and Right (and Home and End) change photo anywhere in it, and the filmstrip is a slider whose value text is the position and title. Escape closes. Zoom changes, photo changes and favourites are read out in a polite live region.",
      ],
    },
  ],
  whenToUse: ["Browsing a library or an album where people change density.", "Galleries that need favourites and a full-frame viewer."],
  whenNotToUse: ["A few images with captions over the page: use [Lightbox](/docs/lightbox).", "A short slideshow: use [Carousel](/docs/carousel)."],
};

export default meta;
