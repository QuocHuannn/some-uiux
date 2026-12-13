import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "halftone-drift",
  title: "Halftone Drift",
  description: "A rotated halftone screen whose dots swell and shrink as light and shade drift across it, like a printed photo of passing clouds. Pairs with Dither Field. Canvas, one fill a frame, capped at 30 frames a second.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      "title": "Halftone Drift",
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
        "Angle",
        "0° 15° 45°",
        "Pause"
      ],
      "registry": [
        "halftone-drift"
      ],
    }
  ],
  registry: ["halftone-drift"],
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
          "default": "11",
          "description": "Screen pitch in px. Density makes it finer."
        },
        {
          "name": "angle",
          "type": "number",
          "default": "45",
          "description": "Screen angle in degrees."
        },
        {
          "name": "contrast",
          "type": "number",
          "default": "0.6",
          "description": "How far light and shade are pulled apart, 0 to 1."
        },
        {
          "name": "scale",
          "type": "number",
          "default": "420",
          "description": "Size of a patch of light in px."
        },
        {
          "name": "seed",
          "type": "number",
          "default": "3",
          "description": "The drift."
        },
        {
          "name": "Motion",
          "type": "-",
          "description": "Two octaves of noise drift under a soft diagonal sweep; each dot's area follows the tone. Reduced motion, speed 0 and paused draw one still frame."
        },
        {
          "name": "Performance",
          "type": "-",
          "description": "Canvas, one frame loop capped at 30 frames a second that runs only while the field is on screen in a visible tab. DPR is capped at 2 and the cell count is capped, so a 4K hero costs about what a laptop one does; a phone draws a quarter of that. One path and one fill per frame."
        }
      ]
    }
  ],
  handles: [
    "Draws a rotated halftone screen whose dot sizes follow drifting light and shade.",
    "Sets the screen angle, pitch, contrast and patch size.",
    "Holds one still frame offscreen, when paused and under reduced motion."
  ],
  states: [
    { state: "Idle", moves: "Shade drifts through the screen", timing: "continuous, only while on screen" },
    { state: "Reduced motion", moves: "One still frame", timing: "none" },
  ],
  worksWith: [
    { slug: "dither-field", title: "Dither Field", note: "The same ink as ordered pixels instead of round dots." },
    { slug: "dot-ripple", title: "Dot Ripple", note: "A dot grid that answers the pointer." },
  ],
  notes: [],
  whenToUse: [
    "A print-like backdrop for an editorial, media or photo product."
  ],
  whenNotToUse: [
    "Ordered pixel dither: use [Dither Field](/docs/dither-field).",
    "Behind dense text: keep a focus zone or a mask."
  ]
};

export default meta;
