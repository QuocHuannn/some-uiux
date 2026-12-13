import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "rain-field",
  title: "Rain Field",
  description: "Thin streaks of light falling at different speeds behind a fine dot screen, so they read as lit pixels. Canvas: the dot screen is baked once and only the lit cells are drawn each frame.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Rain Field",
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
        "Dot pitch",
        "5px 7px 10px",
        "Pause"
      ],
      registry: [
        "rain-field"
      ],
    }
  ],
  registry: [
    "rain-field"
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
          default: "7",
          description: "Dot pitch of the screen in px."
        },
        {
          name: "dot",
          type: "number",
          default: "0.6",
          description: "Size of a lit dot as a share of the pitch, 0.2 to 0.9."
        },
        {
          name: "length",
          type: "[number, number]",
          default: "[12, 30]",
          description: "Shortest and longest tail in cells (dots)."
        },
        {
          name: "glow",
          type: "number",
          default: "0.5",
          description: "Bloom around each head, 0 to 1."
        },
        {
          name: "seed",
          type: "number",
          default: "17",
          description: "Starting streaks."
        },
        {
          name: "Motion",
          type: "-",
          description: "Canvas. The unlit dot screen is baked once; each frame draws only the lit cells, with speed × dt steps, so the pace is the same at any refresh rate. Pauses offscreen and in hidden tabs; reduced motion draws one still frame."
        },
        {
          name: "Dark only",
          type: "-",
          description: "Made for a dark surface: put it inside a dark scope (the demo wraps it in the dark class). Streaks come in three depths, far ones slower and dimmer."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A night-sky backdrop for an agent or developer hero: light falling down a fine dot screen, in your accent colour."
  ],
  whenNotToUse: [
    "Pages people read for a long time: constant motion draws the eye.",
    "Small squares that flicker instead of fall: use [Flickering Grid](/docs/flickering-grid).",
    "A still dot pattern: use [Grid Pattern](/docs/grid-pattern)."
  ]
};

export default meta;
