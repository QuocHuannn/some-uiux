import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "water-caustics",
  title: "Water Caustics",
  description: "Sunlight bending through clear shallow water onto four beds: pale limestone, a tiled pool, dark river stone and cotton paper. A WebGL2 shader with WebGL1 and Canvas 2D fallbacks, a light spectral fringe on the brightest lines, ripples where you click, an optional feathered print edge, and a still frame under reduced motion.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      "title": "Water Caustics",
      "controls": [
        "Variant",
        "Shallow Pool Onsen Paper",
        "Clarity",
        "Dispersion",
        "Scale",
        "Edge",
        "None Organic",
        "Pause"
      ],
      "registry": [
        "water-caustics"
      ],
    },
    {
      "title": "Surface study",
      "controls": [],
      "registry": [
        "water-caustics"
      ],
    }
  ],
  registry: ["water-caustics"],
  props: [
    {
      rows: [
        {
          "name": "variant",
          "type": "\"shallow\" | \"pool\" | \"onsen\" | \"paper\"",
          "default": "\"shallow\"",
          "description": "The bed and water colour, each with a light and a dark palette: pale limestone shallows, a blue tiled pool, green water over dark stone, or monochrome paper."
        },
        {
          "name": "scale",
          "type": "number",
          "default": "1",
          "description": "Size of the caustic web, 0.5 to 2. Lower gives broad pools, higher a tighter lattice."
        },
        {
          "name": "clarity",
          "type": "number",
          "default": "0.62",
          "description": "How sharp the lines are, 0 to 1. Higher focuses brighter crossings over calmer troughs."
        },
        {
          "name": "dispersion",
          "type": "number",
          "default": "0.45",
          "description": "A faint warm and cool fringe along the brightest lines, 0 to 1."
        },
        {
          "name": "edge",
          "type": "\"none\" | \"organic\"",
          "default": "\"none\"",
          "description": "\"none\" fills the box; \"organic\" feathers a hand-cut print border over a transparent background."
        },
        {
          "name": "interactive",
          "type": "boolean",
          "default": "true",
          "description": "A click, tap or fine-pointer glide sends out rings (six at most) that bend the lines. Off under reduced motion."
        },
        {
          "name": "speed",
          "type": "number",
          "default": "1",
          "description": "Drift speed, 0 to 4. 0 holds one composed frame."
        },
        {
          "name": "intensity",
          "type": "number",
          "default": "1",
          "description": "Strength of the light, 0 to 1.5."
        },
        {
          "name": "seed",
          "type": "number",
          "default": "19",
          "description": "Caustic phase and bed texture."
        },
        {
          "name": "mask",
          "type": "\"none\" | \"radial\" | \"top\" | \"bottom\" | \"edges\"",
          "default": "\"none\"",
          "description": "An optional fade at the edges."
        },
        {
          "name": "focus",
          "type": "\"none\" | \"center\" | \"band\"",
          "default": "\"none\"",
          "description": "A quiet zone behind centred copy. The demo uses \"center\"."
        },
        {
          "name": "paused",
          "type": "boolean",
          "default": "false",
          "description": "Holds one composed frame and stops the frame loop. It also stops offscreen, in hidden tabs and under reduced motion."
        },
        {
          "name": "children",
          "type": "ReactNode",
          "description": "Content drawn above the canvas."
        },
        {
          "name": "className / style",
          "type": "-",
          "description": "On the root."
        },
        {
          "name": "Rendering",
          "type": "-",
          "description": "WebGL2 first, then WebGL1, then a Canvas 2D renderer that draws the same scene into a small buffer and scales it up. If the context is lost it is restored on the next frame. The canvas sits in an aria-hidden, pointer-events-none layer; pointer input is read on the root, so your content stays clickable."
        }
      ]
    }
  ],
  handles: [
    "Draws moving caustic light over a textured bed in four palettes that follow light and dark.",
    "Sends rings through the water where you click or glide.",
    "Falls back from WebGL2 to WebGL1 to Canvas 2D.",
    "Holds one composed frame offscreen, when paused and under reduced motion."
  ],
  states: [
    { state: "Idle", moves: "Caustic lines drift over the bed", timing: "continuous, only while on screen" },
    { state: "Click or glide", moves: "A ring spreads and bends the lines; six at most", timing: "3.4s each" },
    { state: "Reduced motion", moves: "One still frame, no ripples", timing: "none" },
  ],
  worksWith: [
    { slug: "leaf-shadow", title: "Leaf Shadow", note: "Dappled canopy light in the same spirit." },
    { slug: "window-blinds", title: "Window Blinds", note: "Sun through slats on a wall." },
  ],
  notes: [],
  whenToUse: [
    "A calm editorial, wellness or architecture hero lit by water instead of a flat gradient.",
    "Swatches of a mood: the organic edge turns each variant into a print plate."
  ],
  whenNotToUse: [
    "Dense tables or busy workspaces, where moving light competes with controls.",
    "A product-style glow tied to your brand colour: use [Caustics Background](/docs/caustics-background).",
    "Leaf-filtered light rather than water: use [Leaf Shadow](/docs/leaf-shadow)."
  ]
};

export default meta;
