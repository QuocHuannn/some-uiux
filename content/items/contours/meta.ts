import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "contours",
  title: "Contours",
  description: "Topographic height lines over a slow terrain that rises and sinks in place, every fifth line slightly heavier like an index contour on a survey map. Canvas, marching squares on a coarse grid, capped at 30 frames a second.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      "title": "Contours",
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
        "Spacing",
        "Tight Default Wide",
        "Pause"
      ],
      "registry": [
        "contours"
      ],
    }
  ],
  registry: ["contours"],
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
          "name": "spacing",
          "type": "number",
          "default": "0.055",
          "description": "Height between two lines as a share of the terrain's range, 0.02 to 0.2. Smaller draws more lines."
        },
        {
          "name": "lineWidth",
          "type": "number",
          "default": "1",
          "description": "Line weight in px. Every fifth line is a little heavier."
        },
        {
          "name": "scale",
          "type": "number",
          "default": "340",
          "description": "Size of a hill in px."
        },
        {
          "name": "seed",
          "type": "number",
          "default": "7",
          "description": "The terrain."
        },
        {
          "name": "Motion",
          "type": "-",
          "description": "Time is the third axis of the noise, so hills swell and sink in place rather than sliding. Reduced motion, speed 0 and paused draw one still frame."
        },
        {
          "name": "Performance",
          "type": "-",
          "description": "Canvas, one frame loop capped at 30 frames a second that runs only while the field is on screen in a visible tab. DPR is capped at 2 and the cell count is capped, so a 4K hero costs about what a laptop one does; a phone draws a quarter of that. A frame is one noise pass on a 9px grid (about 12,000 samples at most) and two strokes."
        }
      ]
    }
  ],
  handles: [
    "Draws height lines over a slowly changing terrain, with heavier index lines.",
    "Sets line spacing, weight and hill size.",
    "Holds one still frame offscreen, when paused and under reduced motion."
  ],
  states: [
    { state: "Idle", moves: "Hills rise and sink in place", timing: "continuous, only while on screen" },
    { state: "Reduced motion", moves: "One still frame", timing: "none" },
  ],
  worksWith: [
    { slug: "grid-pattern", title: "Grid Pattern", note: "A still pattern for the sections around it." },
    { slug: "ascii-field", title: "ASCII Field", note: "An interactive field for a developer hero." },
  ],
  notes: [],
  whenToUse: [
    "A calm hero or section backdrop for a maps, data or planning product."
  ],
  whenNotToUse: [
    "Product screens and long reading pages.",
    "A pattern that never moves: use [Grid Pattern](/docs/grid-pattern)."
  ]
};

export default meta;
