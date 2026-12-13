import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "leaf-shadow",
  title: "Leaf Shadow",
  description: "Bright dappled sunlight through a swaying canopy over five textured surfaces: grass, crayon, pastel, meadow and paper. The pointer parts the leaves and a click sends a gust. A WebGL2 shader with a Canvas 2D fallback, optional feathered edges, and a still frame under reduced motion.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      "title": "Leaf Shadow",
      "controls": [
        "Variant",
        "Grass Crayon Pastel Meadow Paper",
        "Wind",
        "Canopy",
        "Softness",
        "Edge",
        "Bleed Organic",
        "Pause"
      ],
      "registry": [
        "leaf-shadow"
      ],
    },
    {
      "title": "Surfaces",
      "controls": [],
      "registry": [
        "leaf-shadow"
      ],
    }
  ],
  registry: ["leaf-shadow"],
  props: [
    {
      rows: [
        {
          "name": "variant",
          "type": "\"grass\" | \"crayon\" | \"pastel\" | \"meadow\" | \"paper\"",
          "default": "\"grass\"",
          "description": "The surface under the canopy, each with a light and a dark palette."
        },
        {
          "name": "edge",
          "type": "\"bleed\" | \"organic\"",
          "default": "\"bleed\"",
          "description": "\"bleed\" fills the box; \"organic\" frays the edge to match the surface, over a transparent background."
        },
        {
          "name": "wind",
          "type": "number",
          "default": "1",
          "description": "How fast and far the leaves sway, 0 to 2. 0 holds still."
        },
        {
          "name": "density",
          "type": "number",
          "default": "0.58",
          "description": "How much of the light the canopy covers, 0.2 to 1."
        },
        {
          "name": "softness",
          "type": "number",
          "default": "0.55",
          "description": "Shadow blur and edge feathering, 0 to 1."
        },
        {
          "name": "angle",
          "type": "number",
          "default": "-35",
          "description": "Direction of the sun in degrees."
        },
        {
          "name": "interactive",
          "type": "boolean",
          "default": "true",
          "description": "The pointer parts the leaves a little; a click sends a gust across the canopy. Off under reduced motion."
        },
        {
          "name": "lightColor / shadowColor",
          "type": "string",
          "description": "Optional CSS colours for the sunlit pockets and the shade (hex, rgb, hsl, oklch or a CSS variable)."
        },
        {
          "name": "seed",
          "type": "number",
          "default": "13",
          "description": "The canopy."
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
          "description": "WebGL2 first, then a Canvas 2D renderer that draws the leaves into a small shadow mask and blends two baked surface plates. If the context is lost it is restored on the next frame. The canvas sits in an aria-hidden, pointer-events-none layer; pointer input is read on the root, so your content stays clickable."
        }
      ]
    }
  ],
  handles: [
    "Draws dappled canopy shade over five textured surfaces that follow light and dark.",
    "Parts the leaves under the pointer and sends a gust on click.",
    "Falls back from WebGL2 to Canvas 2D.",
    "Holds one composed frame offscreen, when paused and under reduced motion."
  ],
  states: [
    { state: "Idle", moves: "Boughs sway and leaves flutter", timing: "continuous, only while on screen" },
    { state: "Pointer moving", moves: "The canopy parts slightly around it", timing: "eased each frame" },
    { state: "Click", moves: "A gust sweeps across the canopy", timing: "about 2s" },
    { state: "Reduced motion", moves: "One still frame", timing: "none" },
  ],
  worksWith: [
    { slug: "water-caustics", title: "Water Caustics", note: "Light through water." },
    { slug: "window-blinds", title: "Window Blinds", note: "Sun through slats indoors." },
  ],
  notes: [],
  whenToUse: [
    "An outdoor, garden, wellness or kids' landing that wants warm, playful light.",
    "Textured swatches: the organic edge turns each surface into a cut-out."
  ],
  whenNotToUse: [
    "Behind long text: the contrast is high; keep a focus zone or a card.",
    "Slatted indoor light: use [Window Blinds](/docs/window-blinds)."
  ]
};

export default meta;
