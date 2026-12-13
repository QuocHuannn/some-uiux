import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "node-field",
  title: "Node Field",
  description: "Drifting nodes that link with hairlines when they come close; the pointer joins as one more node. Canvas, and only drawn while it can be seen. Hover the preview to join the field.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Node Field",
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
        "node-field"
      ],
    }
  ],
  registry: [
    "node-field"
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
          name: "interactive",
          type: "boolean",
          default: "true",
          description: "The pointer links to nearby nodes."
        },
        {
          name: "seed",
          type: "number",
          default: "11",
          description: "Starting layout."
        },
        {
          name: "Motion",
          type: "-",
          description: "Canvas, DPR-aware, one frame loop that runs only while on screen and moving. Density sets the node count (capped at 160). Re-reads the colour when the theme changes."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Interactive heroes about networks or agents, where the pointer joins the field as a node."
  ],
  whenNotToUse: [
    "Low-power or long-lived pages: canvas drawing costs more than CSS backgrounds: use [Dot Spotlight](/docs/dot-spotlight).",
    "Showing a real graph: use [Agent Graph](/docs/agent-graph)."
  ]
};

export default meta;
