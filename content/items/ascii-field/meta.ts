import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ascii-field",
  title: "ASCII Field",
  description: "A field of monospace characters that crowd toward the pointer, step up to denser glyphs and brighten around it, then drift back as it leaves. With no pointer (touch, keyboard) a slow idle focus wanders the field. Canvas with a baked glyph atlas, capped at 30 frames a second.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      "title": "ASCII Field",
      "controls": [
        "Density",
        "Low Medium High",
        "Speed",
        "1× 2× Still",
        "Mask",
        "Radial Top Bottom Edges None",
        "Focus",
        "Center Band None",
        "Colour",
        "Glyphs",
        "Default Binary Blocks",
        "Pause"
      ],
      "registry": [
        "ascii-field"
      ],
    }
  ],
  registry: ["ascii-field"],
  props: [
    {
      rows: [
        {
          "name": "children",
          "type": "ReactNode",
          "description": "Content drawn above the background. The root is relative and isolated; size it with className."
        },
        {
          "name": "density",
          "type": "\"low\" | \"medium\" | \"high\" | number",
          "default": "\"medium\"",
          "description": "How much is drawn. A number is a multiplier from 0.25 to 3."
        },
        {
          "name": "speed",
          "type": "number",
          "default": "1",
          "description": "Motion multiplier, up to 4. 0 holds a still frame."
        },
        {
          "name": "color",
          "type": "string",
          "default": "\"foreground\"",
          "description": "A theme token (\"primary\", \"muted-foreground\", \"chart-1\"…), a CSS variable (\"--brand\") or any CSS colour. It follows light and dark."
        },
        {
          "name": "mask",
          "type": "\"radial\" | \"top\" | \"bottom\" | \"edges\" | \"none\"",
          "default": "\"radial\"",
          "description": "Where it stays visible; it fades out elsewhere."
        },
        {
          "name": "focus",
          "type": "\"center\" | \"band\" | \"none\"",
          "default": "\"none\"",
          "description": "A quiet zone behind your content: the pattern fades out there so body copy keeps AA contrast. Stacks with mask. The demos use \"center\"."
        },
        {
          "name": "intensity",
          "type": "number",
          "default": "1",
          "description": "Overall strength, 0 to 1.5."
        },
        {
          "name": "paused",
          "type": "boolean",
          "default": "false",
          "description": "Stops the motion. It also stops offscreen, in hidden tabs and under reduced motion (one still, composed frame)."
        },
        {
          "name": "className / style",
          "type": "-",
          "description": "On the root."
        },
        {
          "name": "cell",
          "type": "number",
          "default": "16",
          "description": "Row height in px; a column is about 0.6 of it. Density makes it finer."
        },
        {
          "name": "glyphs",
          "type": "string",
          "default": "\" .·:-=+*%#@\"",
          "description": "Characters from light to dense. A leading space leaves the quietest cells empty."
        },
        {
          "name": "radius",
          "type": "number",
          "default": "180",
          "description": "How far the focus reaches, in px."
        },
        {
          "name": "pointer",
          "type": "boolean",
          "default": "true",
          "description": "A mouse or pen is the focus while it moves. After 2.5s still, or on touch and keyboard, the idle focus takes over."
        },
        {
          "name": "seed",
          "type": "number",
          "default": "5",
          "description": "The resting pattern."
        },
        {
          "name": "Motion",
          "type": "-",
          "description": "Near the focus, glyphs climb the ramp, brighten and lean up to half a cell toward it, then ease back. The font is the theme's --font-mono. Reduced motion, speed 0 and paused draw one still frame with the focus at rest."
        },
        {
          "name": "Performance",
          "type": "-",
          "description": "Canvas, one frame loop capped at 30 frames a second that runs only while the field is on screen in a visible tab. DPR is capped at 2 and the cell count is capped, so a 4K hero costs about what a laptop one does; a phone draws a quarter of that. Each glyph is baked once per size and theme at six brightness steps; a frame is one image copy per visible glyph (7,000 at most)."
        }
      ]
    }
  ],
  handles: [
    "Draws a grid of monospace glyphs that gather, densify and brighten around the pointer.",
    "Falls back to a slowly wandering focus on touch, keyboard or an idle pointer.",
    "Takes any glyph ramp, from binary to block shades.",
    "Holds one still frame offscreen, when paused and under reduced motion."
  ],
  states: [
    { state: "Idle", moves: "A soft focus wanders the field", timing: "continuous, only while on screen" },
    { state: "Pointer moving", moves: "Glyphs within the radius climb the ramp, brighten and lean in", timing: "eased each frame" },
    { state: "Reduced motion", moves: "One still frame", timing: "none" },
  ],
  worksWith: [
    { slug: "contours", title: "Contours", note: "A calmer field for the sections below." },
    { slug: "dot-spotlight", title: "Dot Spotlight", note: "A lighter pointer light for product pages." },
  ],
  notes: [],
  whenToUse: [
    "A developer, terminal or agent hero where visitors play with the background."
  ],
  whenNotToUse: [
    "Product screens and settings: it is a showpiece.",
    "A quiet field with no interaction: use [Contours](/docs/contours)."
  ]
};

export default meta;
