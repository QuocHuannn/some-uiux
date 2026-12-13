import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "gradient-text",
  title: "Gradient Text",
  description: "Text filled with a slowly flowing gradient, alone or in a gradient-border chip. Theme colours, one phrase per view.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Gradient Text",
      controls: [
        "Colours",
        "Theme Indigo Emerald",
        "Motion",
        "Enter Hover Loop None",
        "Speed",
        "8s8s",
        "8s",
        "Replay"
      ],
      registry: [
        "gradient-text"
      ],
    }
  ],
  registry: [
    "gradient-text"
  ],
  props: [
    {
      rows: [
        {
          name: "children",
          type: "ReactNode",
          description: "The text. It stays real text, so it is selectable and read as written."
        },
        {
          name: "colors",
          type: "string[]",
          default: "theme ramp",
          description: "Gradient stops, any CSS colours. The first colour closes the loop. Default uses foreground tokens, so contrast holds in light and dark."
        },
        {
          name: "speed",
          type: "number (s)",
          default: "8",
          description: "Seconds for one full flow."
        },
        {
          name: "motion",
          type: "\"enter\" | \"hover\" | \"loop\" | \"none\"",
          default: "\"enter\"",
          description: "enter: flows once when it appears. hover: flows while pointed at. loop: flows forever. none: still."
        },
        {
          name: "pill",
          type: "boolean",
          default: "false",
          description: "A chip with a matching gradient border, like a New badge."
        },
        {
          name: "as",
          type: "ElementType",
          default: "\"span\"",
          description: "Element to render."
        },
        {
          name: "Contrast",
          type: "-",
          description: "Use one phrase per view, and pick stops that keep 4.5:1 against the background. Gradient fills on long text are hard to read."
        },
        {
          name: "Accessibility",
          type: "-",
          description: "Screen readers get the full text once; the animated layer is aria-hidden. prefers-reduced-motion shows the final text. Pauses offscreen, in hidden tabs and on paused."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "One phrase per view: a headline word, or a New chip that points at a launch."
  ],
  whenNotToUse: [
    "Whole paragraphs: gradient fills lower contrast and tire the eye.",
    "A label for work in progress: use [Shimmer Text](/docs/shimmer-text)."
  ]
};

export default meta;
