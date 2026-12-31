import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "glass-ball-gallery",
  title: "Glass Ball Gallery",
  description:
    "A wall of pictures behind a glass ball. The wall has no end; the ball bends the pictures towards its rim, splits their light into colour and glows in the colours of the one in front. Drag, swipe or use the arrow keys to turn it, and one picture always comes to rest in the middle. Press that one and it opens large, out of the ball. A button shows the same pictures as a plain grid.",
  section: "Components",
  category: "Media",
  usedFor: ["The pictures of a house, a trip or an exhibition", "A portfolio that should be played with before it is read", "A landing page with many small photos and no order to keep"],
  examples: [
    { title: "Glass Ball Gallery", controls: [], registry: ["glass-ball-gallery"] },
    { title: "A hundred pictures, one of them missing", controls: [], registry: ["glass-ball-gallery"] },
    { title: "Five drawings and a list, right to left", controls: [], registry: ["glass-ball-gallery"] },
  ],
  registry: ["glass-ball-gallery"],
  props: [
    {
      rows: [
        { name: "images", type: "{ id, src, alt, thumb?, caption?, description? }[]", default: "required", description: "The pictures, any number, in the shape Lightbox takes. `alt` names the picture; `caption` is the line under the ball. The ball uses `thumb` when there is one (640px wide is enough) and loads only what it can see. Landscape pictures with the subject in the middle suit it best. Pictures from another site must allow cross-origin use to show in the ball; the grid and the lightbox show them either way." },
        { name: "label", type: "string", default: "required", description: "Names the gallery." },
        { name: "index / defaultIndex", type: "number", default: "0", description: "The picture in front, controlled or not. If you refuse a new one, the ball rolls back." },
        { name: "onIndexChange", type: "(index) => void", description: "Another picture came to the front: rolling, keys, buttons, or stepping in the lightbox." },
        { name: "onOpen", type: "(image, index) => void", description: "A picture was opened large." },
        { name: "view / defaultView", type: '"ball" | "grid"', default: '"ball"', description: "The ball or the plain grid, controlled or not. Without WebGL2 it is always the grid." },
        { name: "onViewChange", type: "(view) => void", description: "The button in the corner was pressed." },
        { name: "viewSwitch", type: "boolean", default: "true", description: "The button that changes between ball and grid." },
        { name: "text", type: "Partial<GlassBallText>", description: "The words of the interface, for other languages: previous, next, toGrid, toBall, place, hint, empty, missing (said under the ball when the picture in front did not load)." },
        { name: "className / style", type: "-", description: "On the box. It is 34rem high; set another height and the ball fits itself in." },
      ],
    },
  ],
  handles: [
    "Rolls on with your speed when let go, and stops at the picture it would have reached.",
    "Keeps at most 24 pictures on the GPU, whatever the length of the list, and fades each one in when it arrives.",
    "Shows a drawn frame for a picture that does not load, and says so under the ball.",
    "Keeps the pictures it has when the list changes, and drops slow ones that rolled out of sight.",
    "Hands the focus to the picture in front when the one that has it goes away.",
    "Lets a finger scroll the page up and down over the ball; a sideways pull rolls it.",
    "Opens the picture in front out of the ball, and flies back to the one you looked at last.",
    "Hangs its wall from right to left on right-to-left pages.",
  ],
  states: [
    { state: "At rest", moves: "Nothing, and nothing is drawn", timing: "none" },
    { state: "Pointer over the ball", moves: "The wall behind the glass follows it a little", timing: "about 200ms" },
    { state: "Rolling", moves: "The pictures slide past, the glass gets a little longer, a press sends a ripple", timing: "settles in about 900ms" },
    { state: "A new picture in front", moves: "The light around the ball takes its colour", timing: "about 400ms" },
    { state: "Reduced motion", moves: "The next picture is in front at once; dragging still works", timing: "none" },
    { state: "Before the first frame, lost GPU", moves: "A still ball with the picture in front", timing: "none" },
    { state: "No WebGL2", moves: "The plain grid", timing: "none" },
  ],
  worksWith: [
    { slug: "lightbox", title: "Lightbox", note: "Opens the pictures; comes with it." },
    { slug: "lens-carousel", title: "Lens Carousel", note: "One row of pictures behind curved glass." },
    { slug: "infinite-moodboard", title: "Infinite Moodboard", note: "An endless wall without the ball." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: ["Tab reaches the picture in front, once. Arrow Left and Right go one picture, Up and Down three, Home and End to the first and last. Enter opens it. Escape puts a ball you hold back where it was. The buttons under the ball do the same without a drag."],
    },
    {
      title: "Accessibility",
      paragraphs: ["Every picture is a button with its description as its name, in one list; focusing a button brings its picture to the front. The new picture and its place are announced. The grid holds the same buttons, all of them in the Tab order."],
    },
  ],
  whenToUse: ["The pictures are there to be enjoyed, and their order does not matter.", "There are about 8 pictures or more; with fewer, the same ones come round again on the wall."],
  whenNotToUse: ["People compare pictures or look for a certain one: use the grid of [Lightbox](/docs/lightbox).", "The pictures hold text or details at their edges: the glass bends them. Use [Carousel](/docs/carousel)."],
};

export default meta;
