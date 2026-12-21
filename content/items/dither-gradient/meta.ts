import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dither-gradient",
  title: "Dither Gradient",
  description: "A slow, flowing gradient of up to eight colours, printed as crisp dither cells: domain-warped noise leans toward one edge, then an ordered Bayer or halftone screen picks each cell's colour from the ramp. The pointer pushes and swirls the field around it. WebGL2 with WebGL1 and Canvas 2D fallbacks; theme tokens follow light and dark.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: ["Hero background", "Editorial cover", "Release banner", "Empty state backdrop"],
  examples: [
    { title: "Dither Gradient", controls: ["Pattern", "Bayer 8 Bayer 4 Bayer 2 Halftone", "Cell size", "Sweep", "Warp", "Pause"], registry: ["dither-gradient"] },
    { title: "Theme colours", controls: [], registry: ["dither-gradient"] },
  ],
  registry: ["dither-gradient"],
  props: [
    {
      rows: [
        { name: "colors", type: "string[]", default: "night blue → cream (5 stops)", description: "The ramp from low to high, 2 to 8 entries: theme tokens (\"background\", \"primary\", \"chart-2\"), CSS variables (\"--brand\") or CSS colours. Re-read when the theme changes. The first one also fills the box before the first frame." },
        { name: "pattern", type: "\"bayer8\" | \"bayer4\" | \"bayer2\" | \"halftone\"", default: "\"bayer8\"", description: "The threshold screen: Bayer 8 is the finest, Bayer 2 the chunkiest, halftone a dot screen." },
        { name: "pixelSize", type: "number", default: "3", description: "One dither cell in CSS px, 1 to 12, snapped to device pixels." },
        { name: "scale", type: "number", default: "1", description: "Size of the flowing shapes, 0.25 (broad) to 3 (busy)." },
        { name: "warp", type: "number", default: "1", description: "How far the noise folds into itself, 0 to 2.5." },
        { name: "angle", type: "number", default: "90", description: "Where the high end of the ramp gathers: 90 at the top, 270 at the bottom, 0 on the left, 180 on the right." },
        { name: "sweep", type: "number", default: "0.6", description: "How strongly the ramp leans that way, 0 (noise only) to 1.5." },
        { name: "seed", type: "number", default: "0", description: "Another arrangement of the same field, 0 to 99." },
        { name: "interactive / radius / follow", type: "boolean / number / number", default: "true / 180 / 0.6", description: "A mouse or pen swirls the field within radius CSS px (60–400) at strength follow (0–1.5). Touch scrolls the page instead. Off under reduced motion." },
        { name: "speed", type: "number", default: "1", description: "Flow speed, 0 to 3. 0 holds a still frame." },
        { name: "mask / focus", type: "BgMask / BgFocus", default: "\"none\" / \"none\"", description: "Fade the edges, or clear a quiet zone behind your content, as on every background." },
        { name: "paused", type: "boolean", description: "Holds the current frame." },
        { name: "children / className / style", type: "ReactNode / string / CSSProperties", description: "Content drawn above it, and the box." },
      ],
    },
  ],
  handles: [
    "Draws on the GPU at device-pixel-aligned cells, so the dither stays crisp at any zoom; falls back to WebGL1, then to a throttled Canvas 2D drawing.",
    "Moves only on screen, in a visible tab, not paused and without reduced motion; otherwise it holds one composed frame.",
    "Eases the pointer's swirl in and out instead of snapping, and stops the frame loop once the field is still.",
    "Re-reads theme-token colours when the theme changes, so one ramp can serve light and dark.",
    "Hands its WebGL context back when it unmounts, so a page of examples does not run out of contexts.",
  ],
  states: [
    { state: "First render", moves: "The first colour fills the box, then the frame draws", timing: "one frame" },
    { state: "Flowing", moves: "The field drifts and warps", timing: "continuous, × speed" },
    { state: "Pointer over it", moves: "The field swirls around the pointer and settles after it leaves", timing: "eased, about 0.4s" },
    { state: "Reduced motion, paused or offscreen", moves: "One still frame", timing: "none" },
  ],
  worksWith: [
    { slug: "dither-field", title: "Dither Field", note: "One colour of dots shaped as a glow, horizon or clouds, and dithered pictures." },
    { slug: "dither-wave", title: "Dither Wave", note: "Dithered wave bands." },
    { slug: "mesh-gradient", title: "Mesh Gradient", note: "The same kind of flowing colour, smooth instead of dithered." },
  ],
  notes: [
    {
      title: "Readability",
      paragraphs: [
        "The ramp runs from dark to light, so text straight on it changes contrast across the box. Put copy on a solid or frosted card, or use focus to clear a zone behind it.",
      ],
    },
  ],
  whenToUse: [
    "A bold, print-like backdrop for a hero, a cover or a launch banner.",
    "Brand colours that should feel textured rather than smooth.",
  ],
  whenNotToUse: [
    "Behind long body text.",
    "A quiet single-colour texture: use [Dither Field](/docs/dither-field) or [Grain Texture](/docs/grain-texture).",
  ],
};

export default meta;
