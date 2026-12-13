import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "dot-spotlight",
  title: "Dot Spotlight",
  description: "A quiet dot grid with a soft light that follows the pointer and lifts the dots under it. Put it behind a hero, a sign-in or an empty state. Move the pointer over the preview to see it follow.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Dot Spotlight",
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
        "dot-spotlight"
      ],
    }
  ],
  registry: [
    "dot-spotlight"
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
          name: "radius",
          type: "number",
          default: "260",
          description: "Spotlight radius in px."
        },
        {
          name: "rest",
          type: "{ x, y }",
          default: "{ x: 50, y: 30 }",
          description: "Where the light rests without a pointer, in % of the box."
        },
        {
          name: "Motion",
          type: "-",
          description: "CSS only. The pointer sets two CSS variables through an eased frame loop that stops when the light settles; speed sets the easing. Reduced motion: the light jumps."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A quiet hero or feature background with a soft light that follows the pointer.",
    "Pages that should stay calm: it is CSS only and almost invisible until you move."
  ],
  whenNotToUse: [
    "Behind dense text or forms: any moving background lowers legibility there.",
    "Touch-first pages: without a pointer the spotlight barely shows: use [Aurora](/docs/aurora)."
  ]
};

export default meta;
