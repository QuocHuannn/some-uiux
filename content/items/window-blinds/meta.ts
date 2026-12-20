import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "window-blinds",
  title: "Window Blinds",
  description: "Low sun streaming through tilted Venetian blinds onto a limewash wall: warm beams, cool bounce in the shadows and dust drifting in the light. The pointer tilts the slats and a click sends a breeze down them. A WebGL2 shader with WebGL1 and Canvas 2D fallbacks, an optional feathered edge, and a still frame under reduced motion. A lighter CSS renderer (no WebGL) draws the blinds with swaying leaf shadows and sweeps from day through sunset to night.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      "title": "Window Blinds",
      "controls": [
        "Variant",
        "Golden Morning Dusk Paper",
        "Openness",
        "Softness",
        "Angle",
        "Edge",
        "None Organic",
        "Dust",
        "Pause"
      ],
      "registry": [
        "window-blinds"
      ],
    },
    {
      "title": "Light across the day",
      "controls": [],
      "registry": [
        "window-blinds"
      ],
    },
    {
      "title": "CSS renderer",
      "controls": ["Time", "Leaves"],
      "registry": [
        "window-blinds"
      ],
    }
  ],
  registry: ["window-blinds"],
  props: [
    {
      rows: [
        {
          "name": "renderer",
          "type": "\"webgl\" | \"css\"",
          "default": "\"webgl\"",
          "description": "css draws the scene with CSS and SVG only: lighter and painted at once, with leaf shadows and a time-of-day sweep, but no dust, pointer tilt or ripples (variant, angle, dust and interactive are WebGL only)."
        },
        {
          "name": "time",
          "type": "\"auto\" | \"day\" | \"sunset\" | \"night\"",
          "default": "\"auto\"",
          "description": "CSS renderer: the light. auto is day in light mode and night in dark mode; moving between day and night passes through a warm sunset."
        },
        {
          "name": "leaves",
          "type": "boolean",
          "default": "true",
          "description": "CSS renderer: three soft layers of leaf shadows swaying across the blinds on 13, 17 and 23 second loops."
        },
        {
          "name": "variant",
          "type": "\"golden\" | \"morning\" | \"dusk\" | \"paper\"",
          "default": "\"golden\"",
          "description": "The light and the wall, each with a light and a dark palette: late amber sun, cool morning cream, low violet dusk, or grey on paper."
        },
        {
          "name": "openness",
          "type": "number",
          "default": "0.58",
          "description": "How far the slats are open, 0.15 (thin slits) to 0.9 (wide bands)."
        },
        {
          "name": "angle",
          "type": "number",
          "default": "24",
          "description": "Angle of the beams in degrees, -45 to 45."
        },
        {
          "name": "slats",
          "type": "number",
          "default": "9",
          "description": "Number of slats across the wall, 5 to 16."
        },
        {
          "name": "softness",
          "type": "number",
          "default": "0.55",
          "description": "Shadow feathering, 0 (crisp noon) to 1 (soft afternoon)."
        },
        {
          "name": "wind",
          "type": "number",
          "default": "0.45",
          "description": "How much the slats sway, 0 to 1."
        },
        {
          "name": "dust",
          "type": "boolean",
          "default": "true",
          "description": "Specks of dust that drift and catch the light inside the beams."
        },
        {
          "name": "edge",
          "type": "\"none\" | \"organic\"",
          "default": "\"none\"",
          "description": "\"none\" fills the box; \"organic\" feathers a hand-cut paper border."
        },
        {
          "name": "interactive",
          "type": "boolean",
          "default": "true",
          "description": "The pointer eases the slats' tilt and angle; a click sends a damped ripple down them. Off under reduced motion."
        },
        {
          "name": "speed",
          "type": "number",
          "default": "1",
          "description": "Motion speed, 0 to 4. 0 holds one composed frame."
        },
        {
          "name": "intensity",
          "type": "number",
          "default": "1",
          "description": "Contrast between light and shadow, 0 to 1.5."
        },
        {
          "name": "seed",
          "type": "number",
          "default": "19",
          "description": "Wall grain, dust and slat variation."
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
          "description": "WebGL2 first, then WebGL1, then a Canvas 2D renderer with a baked plaster grain. If the context is lost it is restored on the next frame. The canvas sits in an aria-hidden, pointer-events-none layer; pointer input is read on the root, so your content stays clickable."
        }
      ]
    }
  ],
  handles: [
    "Draws slatted sunlight on a textured wall in four palettes that follow light and dark.",
    "Tilts the slats toward the pointer and sends a breeze down them on click.",
    "Falls back from WebGL2 to WebGL1 to Canvas 2D.",
    "Holds one composed frame offscreen, when paused and under reduced motion.",
    "Renders without WebGL when renderer is css: perspective blind bands, blurred leaf shadows in three depths, plaster grain, and a sunset pass between day and night; the sway pauses offscreen, in hidden tabs and under reduced motion."
  ],
  states: [
    { state: "Idle", moves: "The slats sway slightly and dust drifts in the beams", timing: "continuous, only while on screen" },
    { state: "Pointer over the wall", moves: "The slats ease toward a new tilt and angle", timing: "eased each frame" },
    { state: "Click", moves: "A breeze ripples down the slats", timing: "2.8s" },
    { state: "CSS: idle", moves: "Three leaf layers sway out of step", timing: "13s, 17s and 23s loops, only while on screen" },
    { state: "CSS: time change", moves: "Wall, glow and bands cross-fade while the blinds tilt flatter; day to night passes through a sunset", timing: "1.4s" },
    { state: "Reduced motion", moves: "One still frame", timing: "none" },
  ],
  worksWith: [
    { slug: "leaf-shadow", title: "Leaf Shadow", note: "Canopy shade for an outdoor mood." },
    { slug: "water-caustics", title: "Water Caustics", note: "Light through water." },
  ],
  notes: [],
  whenToUse: [
    "A calm editorial or architecture hero, or a writing surface that wants warm afternoon light."
  ],
  whenNotToUse: [
    "Dense dashboards or tables, where hard shadows compete with the interface.",
    "Dappled leaves over grass or crayon textures: use [Leaf Shadow](/docs/leaf-shadow)."
  ]
};

export default meta;
