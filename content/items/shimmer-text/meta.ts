import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "shimmer-text",
  title: "Shimmer Text",
  description: "A soft bright band sweeping through in-progress labels: Thinking…, Searching…, Running tests. Or one shine across an announcement pill.",
  section: "Components",
  category: "Text Animation",
  usedFor: [],
  examples: [
    {
      title: "Shimmer Text",
      controls: [
        "Variant",
        "Wave Sweep",
        "Duration",
        "2s2s",
        "2s",
        "Spread",
        "66",
        "6",
        "Working",
        "![Shimmer Text preview]"
      ],
      registry: [
        "shimmer-text"
      ],
    },
    {
      title: "Shimmer Text 2",
      controls: [],
      registry: [
        "shimmer-text"
      ],
    }
  ],
  registry: [
    "shimmer-text"
  ],
  props: [
    {
      rows: [
        {
          name: "text",
          type: "string",
          description: "The label."
        },
        {
          name: "active",
          type: "boolean",
          default: "true",
          description: "Run the sweep. false shows plain text, e.g. once the step is done."
        },
        {
          name: "duration",
          type: "number (s)",
          default: "2",
          description: "Time for the band to cross the text."
        },
        {
          name: "spread",
          type: "number",
          default: "6",
          description: "Width of the bright band, in characters."
        },
        {
          name: "variant",
          type: "\"wave\" | \"sweep\"",
          default: "\"wave\"",
          description: "wave: each letter fades up and back. sweep: one soft light band glides across the label."
        },
        {
          name: "pill",
          type: "boolean",
          default: "false",
          description: "Wrap the label in a rounded chip (uses the sweep), e.g. an announcement."
        },
        {
          name: "color",
          type: "string",
          default: "currentColor",
          description: "Colour of the band; the rest of the text dims."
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
    "Short in-progress labels such as Thinking… or Searching the web."
  ],
  whenNotToUse: [
    "Showing the actual steps behind the label: use [Thinking State](/docs/thinking-state).",
    "Loading a block of content: use [Skeleton](/docs/skeleton)."
  ]
};

export default meta;
