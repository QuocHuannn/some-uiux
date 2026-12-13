import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dither-wave",
  title: "Dither Wave",
  description: "A band of ordered-dither cells whose edge is a soft wave that drifts slowly, fading from solid colour to sparse dots. It rises from the bottom or hangs from the top, keeps the solid part off your text, and a pointer passing over it leaves a small ripple. Canvas, paused offscreen and still under reduced motion.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Dither Wave",
      controls: [
        "Direction",
        "Rise Hang",
        "Cell",
        "3 px 4 px 6 px",
        "Grain",
        "Even Some Rough",
        "Ripple",
        "Pause"
      ],
      registry: [
        "dither-wave"
      ],
    },
    {
      title: "Under a header",
      controls: [],
      registry: [
        "dither-wave"
      ],
    }
  ],
  registry: [
    "dither-wave"
  ],
  props: [
    {
      rows: [
        {
          name: "children",
          type: "ReactNode",
          description: "Content drawn above the background. The root is relative and isolated; size it with className."
        },
        {
          name: "direction",
          type: "\"rise\" | \"hang\"",
          default: "\"rise\"",
          description: "\"rise\": the band sits at the bottom with its edge on top. \"hang\": it hangs from the top."
        },
        {
          name: "color",
          type: "string",
          default: "\"primary\"",
          description: "A theme token (\"primary\"), a CSS variable or a CSS colour. It follows light and dark."
        },
        {
          name: "level / amplitude / fade",
          type: "number",
          default: "0.5 / 0.16 / 0.45",
          description: "Where the edge rests (0.05–1 of the height from the band's side), how far it swings (0–0.45), and how deep the fade from sparse dots to solid colour is."
        },
        {
          name: "cell",
          type: "number",
          default: "4",
          description: "Cell size in CSS px, 2 to 10 (density nudges it)."
        },
        {
          name: "matrix",
          type: "4 | 8",
          default: "8",
          description: "Bayer matrix size: 4 is coarser and more patterned, 8 smoother."
        },
        {
          name: "grain",
          type: "number",
          default: "0",
          description: "Noise, 0 to 1: scatters the sparse dots and roughens the edge column by column for a hand-made look. Fixed per cell, so it never flickers."
        },
        {
          name: "peak",
          type: "number",
          default: "1",
          description: "The most light a cell can take, 0.2 to 1. Below 1 the solid part becomes a dense field of dots."
        },
        {
          name: "clear",
          type: "boolean | { x, y, w, h }",
          default: "true",
          description: "Keeps the solid part off your text: a soft hole under each line of text and each control (the children, or the content beside it when there are none). A box in fractions of the field for a fixed hole, or false."
        },
        {
          name: "clearTop",
          type: "number",
          default: "0",
          description: "A clean strip along the top edge in px, fading back in over the next 32px: the height of a header over the field (64 for the Site Header)."
        },
        {
          name: "ripple",
          type: "boolean",
          default: "true",
          description: "A pointer passing over the band leaves a small ripple in the cells. Off under reduced motion."
        },
        {
          name: "seed",
          type: "number",
          default: "0",
          description: "Phase offset, so two waves on one page do not move in step."
        },
        {
          name: "speed / paused",
          type: "number / boolean",
          default: "1 / false",
          description: "Motion multiplier, up to 4 (0 holds a still frame), and a stop. It also stops offscreen and in hidden tabs."
        },
        {
          name: "density / intensity / mask / focus",
          type: "-",
          description: "As on every background: density nudges the cell size, intensity the ink, mask (default \"none\") and focus fade it out."
        }
      ]
    }
  ],
  handles: [
    "Draws a band of square dither dots under a wave edge that drifts slowly, from solid colour to sparse dots.",
    "Rises from the bottom or hangs from the top, and keeps a clean strip for a header over it with clearTop.",
    "Thins the dots under each line of text and each control, so copy never sits on solid colour.",
    "Leaves a small ripple where a pointer passes, and holds one still frame offscreen, when paused and under reduced motion."
  ],
  states: [
    {
      state: "Idle",
      moves: "The edge drifts slowly",
      timing: "continuous, only while on screen"
    },
    {
      state: "Pointer over the band",
      moves: "A ring spreads through the cells, up to 120px; a new one every 36px of travel, six at most",
      timing: "600ms each"
    },
    {
      state: "Reduced motion",
      moves: "One still frame, no ripple",
      timing: "none"
    }
  ],
  worksWith: [
    { slug: "site-header", title: "Site Header", note: "variant=\"wave\" sits over a hero with this background." },
    { slug: "site-footer", title: "Site Footer", note: "variant=\"wave\" rises from one." },
    { slug: "dither-field", title: "Dither Field", note: "The same dots as a full-bleed light." }
  ],
  notes: [],
  whenToUse: [
    "A hero or a footer that wants a bold, graphic edge of colour.",
    "The band under a Site Header or Site Footer wave variant."
  ],
  whenNotToUse: [
    "Behind dense text or data: use a quieter background such as [Aurora](/docs/aurora) fields.",
    "A full-bleed glow that follows the pointer: use [Dither Field](/docs/dither-field)."
  ]
};

export default meta;
