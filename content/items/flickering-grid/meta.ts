import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "flickering-grid",
  title: "Flickering Grid",
  description: "Small squares that flicker toward a low ceiling, a few at a time, with an optional word that glows out of the grid. Canvas, repainting only the squares that change.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Flickering Grid",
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
        "Pause Text mask"
      ],
      registry: [
        "flickering-grid"
      ],
    }
  ],
  registry: [
    "flickering-grid"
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
          name: "size",
          type: "number",
          default: "3",
          description: "Square size in px."
        },
        {
          name: "gap",
          type: "number",
          default: "5",
          description: "Gap between squares in px; density shrinks it."
        },
        {
          name: "maxOpacity",
          type: "number",
          default: "0.3",
          description: "Highest opacity a square flickers to."
        },
        {
          name: "flicker",
          type: "number",
          default: "0.35",
          description: "How often each square changes, per second."
        },
        {
          name: "text",
          type: "string",
          description: "A word whose squares glow brighter, drawn from the grid itself."
        },
        {
          name: "font",
          type: "string",
          default: "\"600 1em system-ui, sans-serif\"",
          description: "Font for text; 1em is replaced by the fitted size."
        },
        {
          name: "seed",
          type: "number",
          default: "3",
          description: "Starting pattern."
        },
        {
          name: "Motion",
          type: "-",
          description: "Canvas, typed arrays. Each frame re-rolls about cells × flicker × dt squares and repaints only those, with no allocation per frame."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Quiet signs of life behind a hero, a status page or a waitlist, optionally with a word glowing out of the grid."
  ],
  whenNotToUse: [
    "Pages people read for a long time: constant flicker draws the eye.",
    "Something that stays still: use [Grid Pattern](/docs/grid-pattern)."
  ]
};

export default meta;
