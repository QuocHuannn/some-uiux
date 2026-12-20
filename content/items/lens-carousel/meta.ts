import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "lens-carousel",
  title: "Lens Carousel",
  description:
    "A looping strip of pictures seen through a pane of thick glass with curved side edges. The picture in front stays flat and sharp; toward either edge the pictures are pulled outward, swell taller, smear sideways and split into faint colour fringes, as a rounded glass edge bends what is behind it. Drag and throw it, press a side picture, use the buttons or the arrow keys, or let it advance on its own. The title and place of the front picture sit under the strip.",
  section: "Components",
  category: "Media",
  usedFor: [
    "A short photo story on an about page or a travel piece",
    "This season's products, one in front and its neighbours waiting at the sides",
    "A landing-page strip that should feel physical without loading a 3D library",
  ],
  examples: [
    { title: "Lens Carousel", controls: ["Glass", "Flat Soft Default Thick", "Autoplay", "Off Every 4s"], registry: ["lens-carousel"] },
    { title: "Square pictures, controlled, with autoplay", controls: [], registry: ["lens-carousel"] },
  ],
  registry: ["lens-carousel"],
  props: [
    {
      rows: [
        { name: "slides", type: "{ src, alt, title?, caption? }[]", description: "1 to 16 pictures. The strip loops. `alt` is read for the front picture; `title` and `caption` show under the strip. Required." },
        { name: "index / defaultIndex", type: "number", default: "0", description: "The picture in front, controlled or not. Any integer; it wraps." },
        { name: "onIndexChange", type: "(index) => void", description: "Every change of the front picture, whatever caused it." },
        { name: "slideWidth", type: "number", default: "240", description: "Smallest slide width in px. Slides grow with the strip (up to 420px) so about three are in view." },
        { name: "aspect", type: "number", default: "1.25", description: "Slide height over width, 0.6 to 1.8. Pictures are cropped to fill." },
        { name: "gap / radius", type: "number", default: "16 / 18", description: "Space between slides and their corner radius, in px." },
        { name: "rim", type: "number", default: "0.22", description: "Width of each curved edge as a share of the strip, 0 to 0.45. 0 turns the glass off." },
        { name: "bend", type: "number", default: "0.55", description: "How hard the edges pull pictures outward, 0 to 1." },
        { name: "swell", type: "number", default: "0.35", description: "How much taller pictures grow at the very edge, 0 to 1. The strip leaves room for it." },
        { name: "blur / fringe", type: "number", default: "10 / 6", description: "Sideways smear (0–24px) and colour split (0–16px) at the very edge. Both fade to nothing toward the middle." },
        { name: "autoplay / interval", type: "boolean / number", default: "false / 4000", description: "Advance on its own every interval ms (1000–10000), with a Pause/Play button. Waits while the pointer is over the pictures, focus is in the carousel (other than on that button), during a drag, in a hidden tab or off screen; never runs with reduced motion." },
        { name: "controls", type: "boolean", default: "true", description: "Previous and Next buttons under the strip." },
        { name: "captions", type: "boolean", default: "true", description: "Title, caption and position of the front picture under the strip." },
        { name: "label", type: "string", default: '"Gallery"', description: "Name of the carousel." },
        { name: "className", type: "string", description: "On the outer section." },
      ],
    },
  ],
  handles: [
    "All pictures are cover-cropped into one atlas texture and drawn by a single full-screen triangle, and only when the position, the size or the pictures change",
    "The glass mapping meets the flat middle with matching value and slope, so the bend starts without a visible line",
    "Every movement ends on a whole slide, by the short way round the loop; a fast throw can skip up to three",
    "A tap that does not move brings the slide under it to the front",
    "No WebGL2, or a context the browser takes away: the same pictures as a plain moving row; the glass returns when the context does. The plain row is also the server render, so the switch does not shift anything",
    "A controlled `index` set from outside glides to its slide the short way round",
  ],
  states: [
    { state: "Idle", moves: "No frame loop", timing: "—" },
    { state: "Dragging", moves: "Position follows the pointer exactly", timing: "immediate" },
    { state: "Settling", moves: "After a step, a key, a throw or a tap the strip springs onto a whole slide, keeping any speed it had", timing: "SPRING.glide" },
    { state: "Caption", moves: "The front slide's title slides up into place", timing: "220ms" },
    { state: "Slideshow", moves: "One step per interval while nothing holds it", timing: "`interval`, 4s default" },
    { state: "Reduced motion", moves: "Steps cut straight to the slide; no slideshow and no Pause button. The bend is a still effect, so it stays", timing: "0ms" },
  ],
  worksWith: [
    { slug: "cover-flow", title: "Cover Flow", note: "Pictures turned in depth with reflections instead of bent by glass." },
    { slug: "ring-reel", title: "Ring Reel", note: "Cards riding an ellipse." },
    { slug: "carousel", title: "Carousel", note: "A plain snapping row with dots, for content cards." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Tab reaches the picture area once; Arrow Left and Right move one slide, Home and End jump to the first and last. The Pause/Play, Previous and Next buttons come next.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The outer section has aria-roledescription carousel and the `label` as its name. The picture area is a group whose name is the position and the front slide's alt text, described by a one-line hint. Moves you make are announced politely; slideshow steps are not.",
        "Both the canvas and the plain row are aria-hidden. The slideshow button's name says what it will do (\"Pause the slideshow\" / \"Play the slideshow\"), and pressing Play starts it straight away even with focus still on the button.",
      ],
    },
  ],
  whenToUse: [
    "Pictures carry the page and the bent edges are part of the mood: travel, food, objects, art.",
    "You want one slide read at a time but the next and previous ones visible.",
  ],
  whenNotToUse: [
    "Slides that are mostly text, prices or forms: they become hard to read near the edges; use [Carousel](/docs/carousel) or [Item Carousel](/docs/item-carousel).",
    "A row of covers turning in depth: use [Cover Flow](/docs/cover-flow).",
  ],
};

export default meta;
