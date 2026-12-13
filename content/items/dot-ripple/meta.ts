import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dot-ripple",
  title: "Dot Ripple",
  description: "A dot grid stirred by two slow ripples that cross and interfere: each dot grows and brightens on a crest and fades in a trough. A mouse over the field adds a third ripple. Canvas, capped at 30 frames a second.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      "title": "Dot Ripple",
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
        "Wavelength",
        "80px 120px 180px",
        "Pause"
      ],
      "registry": [
        "dot-ripple"
      ],
    }
  ],
  registry: ["dot-ripple"],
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
          "default": "18",
          "description": "Dot pitch in px. Density makes it finer."
        },
        {
          "name": "dot",
          "type": "number",
          "default": "0.5",
          "description": "Largest dot as a share of the pitch, 0.2 to 0.8."
        },
        {
          "name": "wavelength",
          "type": "number",
          "default": "120",
          "description": "Distance between two crests in px."
        },
        {
          "name": "pointer",
          "type": "boolean",
          "default": "true",
          "description": "A mouse or pen adds a third ripple that fades in and out as it enters and leaves. Touch is ignored, so scrolling a phone does not stir it."
        },
        {
          "name": "pulse",
          "type": "boolean",
          "default": "false",
          "description": "A click or tap sends one ring out from where it landed. A scroll swipe or key press starts nothing."
        },
        {
          "name": "Motion",
          "type": "-",
          "description": "Two sources drift slowly near opposite corners; each dot takes the sum of the waves at its centre. Reduced motion, speed 0 and paused draw one still frame and ignore the pointer."
        },
        {
          "name": "Performance",
          "type": "-",
          "description": "Canvas, one frame loop capped at 30 frames a second that runs only while the field is on screen in a visible tab. DPR is capped at 2 and the cell count is capped, so a 4K hero costs about what a laptop one does; a phone draws a quarter of that. Dots are drawn in 8 alpha batches, one path and one fill each."
        }
      ]
    }
  ],
  handles: [
    "Draws a dot grid sized and lit by two interfering ripples.",
    "Adds a third ripple under a mouse or pen, never under touch.",
    "Holds one still frame offscreen, when paused and under reduced motion."
  ],
  states: [
    { state: "Idle", moves: "Two ripples cross the grid", timing: "continuous, only while on screen" },
    { state: "Pointer over the field", moves: "A third ripple fades in around it", timing: "eased in and out" },
    { state: "Reduced motion", moves: "One still frame, no pointer ripple", timing: "none" },
  ],
  worksWith: [
    { slug: "dot-spotlight", title: "Dot Spotlight", note: "The same grid with a light that only follows the pointer." },
    { slug: "halftone-drift", title: "Halftone Drift", note: "A print-like dot field." },
  ],
  notes: [],
  whenToUse: [
    "A hero for a voice, signal or realtime product."
  ],
  whenNotToUse: [
    "Pages people read for a long time: constant motion pulls the eye.",
    "A light that only follows the pointer: use [Dot Spotlight](/docs/dot-spotlight)."
  ]
};

export default meta;
