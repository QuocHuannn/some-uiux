import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "perspective-grid",
  title: "Perspective Grid",
  description: "A grid floor running toward the viewer and fading into a soft horizon. One looping CSS transform.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Perspective Grid",
      controls: [
        "Density",
        "Low Medium High",
        "Speed",
        "1× 2× Still",
        "Mask",
        "Radial Top Bottom Edges None",
        "Focus",
        "Center Band None",
        "Colour",
        "Pause"
      ],
      registry: [
        "perspective-grid"
      ],
    }
  ],
  registry: [
    "perspective-grid"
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
          name: "density",
          type: "\"low\" | \"medium\" | \"high\" | number",
          default: "\"medium\"",
          description: "How much is drawn. A number is a multiplier from 0.25 to 3."
        },
        {
          name: "speed",
          type: "number",
          default: "1",
          description: "Motion multiplier, up to 4. 0 holds a still frame."
        },
        {
          name: "color",
          type: "string",
          default: "\"foreground\"",
          description: "A theme token (\"primary\", \"muted-foreground\", \"ring\", \"chart-1\"…), a CSS variable (\"--brand\") or any CSS colour."
        },
        {
          name: "mask",
          type: "\"radial\" | \"top\" | \"bottom\" | \"edges\" | \"none\"",
          default: "\"none\"",
          description: "Where it stays visible; it fades out elsewhere."
        },
        {
          name: "focus",
          type: "\"center\" | \"band\" | \"none\"",
          default: "\"none\"",
          description: "A quiet zone behind your content: the pattern fades out there so body copy stays at AA contrast. Stacks with mask. The demos use \"center\"."
        },
        {
          name: "intensity",
          type: "number",
          default: "1",
          description: "Overall strength, 0 to 1.5."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "Stops the motion. It also stops offscreen, in hidden tabs and with prefers-reduced-motion (a still, composed frame)."
        },
        {
          name: "className / style",
          type: "-",
          description: "On the root."
        },
        {
          name: "angle",
          type: "number",
          default: "64",
          description: "Tilt of the floor in degrees; more is flatter."
        },
        {
          name: "horizon",
          type: "number",
          default: "40",
          description: "Horizon height, % from the top."
        },
        {
          name: "Motion",
          type: "-",
          description: "CSS 3D: the floor loops one cell on translate. Density sets the cell size."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A technical, structured backdrop for a hero: a grid floor fading into a horizon."
  ],
  whenNotToUse: [
    "Behind body text or forms.",
    "Something warmer and softer: use [Aurora](/docs/aurora)."
  ]
};

export default meta;
