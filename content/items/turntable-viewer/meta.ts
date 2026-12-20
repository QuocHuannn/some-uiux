import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "turntable-viewer",
  title: "Turntable Viewer",
  description:
    "A product card with a picture you can turn all the way round. The picture is a series of renders of one full revolution; the card blends each render into the next, so 40 of them pass for continuous rotation. Grab it, flick it or step it from the keyboard, and pick a glaze from round swatches without losing the angle you were looking at. The demo teapot and its three glazes were rendered for this kit.",
  section: "Blocks",
  category: "Media",
  usedFor: [
    "A launch page or product page built around one object",
    "Letting people judge glazes, finishes or colourways on the object itself",
    "Ceramics, shoes, chairs, gadgets: anything that looks different from behind",
  ],
  examples: [
    { title: "Turntable Viewer", controls: [], registry: ["turntable-viewer"] },
    { title: "Controlled finish in a narrow column", controls: ["Finish", "Celadon Chalk Iron"], registry: ["turntable-viewer"] },
  ],
  registry: ["turntable-viewer"],
  props: [
    {
      rows: [
        { name: "product", type: "{ name, price, blurb?, eyebrow?, facts? }", description: "Name and price, a line or two of copy, a short line above the name and up to four `{ label, value }` facts. Required." },
        { name: "finishes", type: "{ id, name, alt, frames, swatch }[]", description: "Each finish with its full turn of frames (same count, start angle and direction for all: clockwise seen from above, frame 0 first), the alt text of the product in it, and a CSS background for its round swatch. Required." },
        { name: "finish / defaultFinish", type: "string", default: "the first", description: "The chosen finish, controlled or not." },
        { name: "onFinishChange", type: "(id) => void", description: "When a finish is picked." },
        { name: "views", type: "{ at, label }[]", default: "Front, Right, Back, Left", description: "Names for the sides by angle in degrees, read out with the angle and shown in the readout (\"Spout · 270°\")." },
        { name: "spin", type: "boolean", default: "true", description: "One slow turn the first time the card is on screen with its frames loaded. Never plays under reduced motion, nor after the first touch, key or drag." },
        { name: "onAdd", type: "(finishId) => void", description: "Called by the main button with the chosen finish; the button confirms for a moment." },
        { name: "addLabel", type: "string", default: '"Add to order"', description: "Text on the main button." },
        { name: "className", type: "string", description: "On the outer wrapper, which centres the card (780px at most)." },
      ],
    },
  ],
  handles: [
    "Nothing loads until the card is about a screen away; then the frame for the current angle comes first, the rest of that glaze next, and other glazes once the browser is idle or the swatches are approached",
    "One decoded image per URL for the whole page, so two cards with the same renders, or a glaze picked a second time, cost nothing more",
    "The canvas is redrawn only when the angle or its size changes",
    "A vertical swipe over the picture still scrolls the page; only sideways movement turns it",
    "Keys jump exactly one frame (or a quarter, the front, the back); pointer turns keep their momentum and round off to a frame",
    "Two columns from 580px of width, one below; the picture is always square and fades out at its side edges",
  ],
  states: [
    { state: "Before frames", moves: "Frame 0 shows as a plain image", timing: "—" },
    { state: "First view", moves: "The object makes one slow revolution, once, when the card is mostly on screen", timing: "2.6s" },
    { state: "Turning", moves: "A full stage width of movement is 0.6 of a revolution; the next render fades in by the fraction", timing: "with the pointer" },
    { state: "Let go", moves: "The speed decays, then a spring rounds the angle to a frame", timing: "e-fold 320ms, then spring" },
    { state: "Readout", moves: "The drag hint gives way to the side name and degrees after the first turn", timing: "180ms" },
    { state: "New glaze", moves: "A snapshot of the old glaze fades out over the new one at the same angle", timing: "260ms pointer, 160ms keys" },
    { state: "Reduced motion", moves: "Keys and drags still turn it; the first-view revolution, momentum and glaze fade are skipped", timing: "0ms" },
  ],
  worksWith: [
    { slug: "product-gallery", title: "Product Gallery", note: "Photos, a magnifier and size pickers, when the product has no turn of renders." },
    { slug: "cart-fly", title: "Cart Fly", note: "Send the chosen finish to a cart elsewhere on the page." },
    { slug: "exploded-view", title: "Exploded View", note: "Show what is inside the object, part by part." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "The picture is a slider. Arrow Right and Up step one frame forward, Arrow Left and Down one back; Page Up and Page Down move a quarter turn, Home goes to 0° and End to 180°. The swatches are one Tab stop after it, with the arrow keys choosing a glaze, and the main button comes last.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The slider is called \"Turn the\" and the product name, its value is spoken as degrees plus the nearest side name (\"270 degrees, Spout\"), and its description explains dragging and the arrow keys. The small line under the picture is aria-hidden because the value already says the same.",
        "Frame 0 stays in the page as an <img> with the glaze's alt text; the canvases are aria-hidden. Swatches are a radio group named Finish, each radio named after its glaze. Pressing the main button also posts a short polite message.",
      ],
    },
    {
      title: "Making frames",
      paragraphs: [
        "Fix the camera and the lights and spin only the object, one equal step per frame. Every finish needs the same count, the same first angle and clockwise order (seen from above). About 40 frames are enough with blending. Export square WebP with alpha at roughly 1.4× the largest stage size, and keep the subject inside the middle 86% of the width so the edge fade never touches it.",
      ],
    },
  ],
  whenToUse: [
    "You have (or can render) a full revolution of one product and its shape is part of the pitch.",
    "Glazes or finishes are easier to compare on the object at the same angle than as swatches alone.",
  ],
  whenNotToUse: [
    "A handful of photos from different angles: [Product Gallery](/docs/product-gallery) shows them with a magnifier.",
    "Several products on one screen: a grid such as [Product Catalog](/docs/template-product-catalog).",
    "Zooming in, tilting up and down or live lighting: that needs a real 3D scene rather than renders.",
  ],
};

export default meta;
