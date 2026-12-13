import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "signal-lines",
  title: "Signal Lines",
  description: "Faint routed traces with pulses travelling along them, like calls going out from agents to tools. A seeded layout, drawn in SVG.",
  section: "Blocks",
  category: "Backgrounds",
  usedFor: [],
  examples: [
    {
      title: "Signal Lines",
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
        "signal-lines"
      ],
    }
  ],
  registry: [
    "signal-lines"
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
          name: "pulseColor",
          type: "string",
          default: "color",
          description: "Colour of the travelling pulses."
        },
        {
          name: "seed",
          type: "number",
          default: "7",
          description: "Trace layout; change it for a different board."
        },
        {
          name: "Motion",
          type: "-",
          description: "SVG with CSS stroke-dashoffset pulses. Density sets the number of traces."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "Background for sections about agent traffic, data flow or infrastructure, with pulses along routed lines."
  ],
  whenNotToUse: [
    "Showing real connections between tools: use [Tool Beam](/docs/tool-beam).",
    "Behind long-form reading content."
  ]
};

export default meta;
