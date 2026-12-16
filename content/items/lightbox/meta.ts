import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "lightbox",
  title: "Lightbox",
  description:
    "One image at a time over the page, with the rest of the set a key away: arrows, swipe, thumbnails, click to zoom and drag to pan, a caption and download. Built on the native dialog element, so focus stays inside, Escape closes it and focus goes back to the thumbnail that opened it. A thumbnail grid that opens it is included, as even tiles or as masonry where each image grows out of its tile, swipes follow the finger, a pinch zooms and a pull down closes.",
  section: "Components",
  category: "Media",
  usedFor: ["Generated image results", "Screenshots in a changelog", "Attachments in a thread", "Product photos", "Design review"],
  examples: [
    { title: "Lightbox", controls: [], registry: ["lightbox"] },
    { title: "Single image with an action", controls: [], registry: ["lightbox"] },
    { title: "Masonry with gestures", controls: [], registry: ["lightbox"] },
  ],
  registry: ["lightbox"],
  props: [
    {
      title: "Lightbox",
      rows: [
        { name: "images", type: "{ id, src, alt, thumb?, width?, height?, caption?, description?, downloadUrl? }[]", default: "required", description: "alt is required and names the dialog; caption defaults to it." },
        { name: "index / onIndexChange", type: "number | null / (index) => void", default: "required", description: "The image shown; null closes." },
        { name: "loop", type: "boolean", default: "true", description: "Wrap from the last image to the first. Off disables the arrow at each end." },
        { name: "thumbnails", type: "boolean", default: "2 to 30 images", description: "Strip of thumbnails under the caption, from 640px up." },
        { name: "zoom", type: "boolean", default: "true", description: "Click or Z to zoom 2× at that point, drag to pan, click again to zoom out." },
        { name: "actions", type: "(image, index) => ReactNode", description: "Extra buttons in the top bar, such as Use this image." },
        { name: "gestures", type: "boolean", default: "false", description: "A sideways swipe follows the finger, a pull down (past 120px or flicked) closes, and a two-finger pinch zooms in or out." },
        { name: "getOrigin", type: "(index) => HTMLElement | null", description: "The thumbnail each image belongs to: the image grows out of it on open and flies back to the current image's thumbnail on close, which then takes focus." },
        { name: "Keyboard", type: "-", description: "Left and Right step, Home and End jump, Z or + and - zoom, Escape closes." },
      ],
    },
    {
      title: "LightboxGallery",
      rows: [
        { name: "label", type: "string", default: "required", description: "Names the grid." },
        { name: "columns", type: "2 | 3 | 4", default: "3", description: "Columns from 640px up; phones get two." },
        { name: "aspectRatio", type: "string", default: "\"4 / 3\"", description: "Tile shape in the grid layout; images cover it." },
        { name: "layout", type: "\"grid\" | \"masonry\"", default: "\"grid\"", description: "masonry: columns of tiles at each image's own shape (pass width and height), dealt to the shortest column; turns on gestures and the flight from and back to the tile." },
      ],
    },
  ],
  handles: [
    "Opens with showModal, so the page behind is inert, focus is trapped, and closing returns focus to the opener.",
    "Closes on Escape, the close button and a click on the empty stage around the image.",
    "Steps with the arrow keys from anywhere in the dialog, a horizontal swipe, the arrow buttons or a thumbnail, and keeps the current thumbnail in view.",
    "Zooms 2× at the point clicked and pans with a drag; a drag never counts as a click.",
    "Loads the next and previous images in the background so stepping is instant.",
    "Announces \"Image 3 of 6\" and the alt text as the image changes.",
    "Masonry: the image grows out of its own tile and, after you step to another image, closes into that image's tile, and focus lands on that tile; if the tile is off screen the image just fades and the tile is scrolled to as it takes focus.",
  ],
  states: [
    { state: "Open / close", moves: "Dialog fades", timing: "180ms in, 120ms out, ease out" },
    { state: "Next image", moves: "Image fades in from 98.5%", timing: "180ms, ease out" },
    { state: "Zoom", moves: "Image scales to 2× from the point clicked", timing: "180ms, ease out; none while dragging" },
    { state: "Open / close from a tile (masonry)", moves: "Image grows from its tile, flies back to the current tile; backdrop fades", timing: "420ms / 280ms" },
    { state: "Pull down (gestures)", moves: "Image follows the finger and shrinks a little while the backdrop thins; springs back if not far enough", timing: "220ms back" },
    { state: "Reduced motion", moves: "Everything is instant", timing: "0ms" },
  ],
  worksWith: [
    { slug: "carousel", title: "Carousel", note: "A row of thumbnails that opens the lightbox." },
    { slug: "image-cropper", title: "Image Cropper", note: "Crop the image people chose." },
  ],
  notes: [],
  whenToUse: ["Looking closely at images from a grid, a reply or a thread without leaving the page."],
  whenNotToUse: ["Slides people step through in place: use [Carousel](/docs/carousel).", "A card that grows into a detail view: use [Morphing Dialog](/docs/morphing-dialog)."],
};

export default meta;
