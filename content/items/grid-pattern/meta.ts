import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "grid-pattern",
  title: "Grid Pattern",
  description: "A crisp hairline grid with a few lit cells that trade places now and then. One SVG pattern on whole pixels, with dashes, a tilt and a fade mask.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Grid Pattern",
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
        "Pause Dashed Tilt"
      ],
      registry: [
        "grid-pattern"
      ],
    }
  ],
  registry: [
    "grid-pattern"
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
          default: "\"radial\"",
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
          name: "cell",
          type: "number",
          default: "40",
          description: "Cell size in px before density."
        },
        {
          name: "strokeWidth",
          type: "number",
          default: "1",
          description: "Line width in px."
        },
        {
          name: "dashed",
          type: "boolean | string",
          default: "false",
          description: "true for \"4 4\", or any stroke-dasharray."
        },
        {
          name: "offset",
          type: "[x, y]",
          default: "[0, 0]",
          description: "Shift of the grid in px."
        },
        {
          name: "squares",
          type: "[col, row][] | number",
          default: "9",
          description: "Lit cells: a list, or how many to pick at random (seeded)."
        },
        {
          name: "rotate",
          type: "boolean | number",
          default: "false",
          description: "Move about a third of the lit cells every 4 s (or every n seconds), divided by speed."
        },
        {
          name: "skew",
          type: "number",
          default: "0",
          description: "Tilt in degrees (skewY)."
        },
        {
          name: "seed",
          type: "number",
          default: "5",
          description: "Which cells light up."
        },
        {
          name: "Motion",
          type: "-",
          description: "SVG <pattern>, lines snapped to device pixels. Only the lit cells fade, through a CSS opacity transition; the timer runs only while on screen."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A calm, structured backdrop for a hero, a pricing header or a sign-in, with a few lit cells for life.",
    "Long-lived pages where a background should cost nothing: one SVG pattern and no animation loop."
  ],
  whenNotToUse: [
    "Behind dense tables or forms: the lines compete with real borders.",
    "A grid with depth and motion: use [Perspective Grid](/docs/perspective-grid)."
  ]
};

export default meta;
