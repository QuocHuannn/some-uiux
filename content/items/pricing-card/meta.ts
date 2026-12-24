import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "pricing-card",
  title: "Pricing Card",
  description: "One offer on a plain hairline card, with an optional drawn pattern. Pick zigzag, diagonal stripes, grid or dots and it fills the card around a solid panel, sits in a header band, or frames it, and drifts when the card comes into view and while you hover it. Text always sits on the solid panel, so it stays readable on any pattern.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["Single plan offer", "Pricing section card", "Upgrade card with a pattern"],
  examples: [
    {
      title: "Pricing Card",
      controls: [
        "Pattern",
        "Zigzag Stripes Grid Dots",
        "Layout",
        "Plain Full Band Frame",
        "Tone",
        "Plain Accent Inverted"
      ],
      registry: [
        "pricing-card"
      ],
    },
    {
      title: "Opt in to a pattern",
      controls: [],
      registry: [
        "pricing-card"
      ],
    }
  ],
  registry: [
    "pricing-card"
  ],
  props: [
    {
      rows: [
        {
          name: "name / description / badge",
          type: "string",
          description: "The badge sits on the pattern, on its own solid chip."
        },
        {
          name: "price",
          type: "{ amount, per?, was?, note? } | Record<billing, …>",
          description: "One price, or one per billing option. Numbers animate when the billing changes; text like Custom shows as is."
        },
        {
          name: "billing",
          type: "{ options, value?, defaultValue?, onValueChange? }",
          description: "A small switch above the price, with optional badges such as -20%."
        },
        {
          name: "features / cta / footnote",
          type: "ReactNode[] / { label, href?, onClick? } / ReactNode",
          description: "Keep features to about four; the plans grid is for longer lists."
        },
        {
          name: "pattern",
          type: "\"zigzag\" | \"stripes\" | \"grid\" | \"dots\"",
          default: "\"zigzag\"",
          description: "An SVG tile used as a mask, so its colour follows the theme."
        },
        {
          name: "layout",
          type: "\"plain\" | \"full\" | \"band\" | \"frame\"",
          default: "\"plain\"",
          description: "A plain hairline card, or a pattern around a solid panel, in a header band, or as a border frame."
        },
        {
          name: "tone",
          type: "\"plain\" | \"accent\" | \"inverted\"",
          default: "\"plain\"",
          description: "The pattern's ground. The panel with the text stays the card colour."
        },
        {
          name: "accent / accentForeground",
          type: "string",
          default: "var(--primary) / var(--primary-foreground)",
          description: "Accent ground and the colour its pattern is tinted from."
        },
        {
          name: "ctaSize",
          type: "\"md\" | \"lg\"",
          default: "\"md\"",
          description: "Size of the button; \"lg\" matches the hero's and the call to action's."
        },
        {
          name: "motion / speed",
          type: "\"hover\" | \"always\" | \"none\" / number",
          default: "\"hover\" / 3",
          description: "Drift on enter and while hovered, a slow loop, or still. Seconds per tile. Stops offscreen; still with reduced motion."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "One offer that should stand out on its own: a launch price, a lifetime deal, the plan most people pick.",
    "A pricing teaser inside a landing page section, next to a short pitch or testimonial.",
    "A single plan with a monthly and yearly switch, where the price change is worth showing."
  ],
  whenNotToUse: [
    "Two to four plans side by side: use [Pricing](/docs/pricing-plans).",
    "Long feature lists: keep it to about four lines and link to a full comparison for the rest.",
    "Several patterned cards on one page: one pattern per view keeps it calm."
  ]
};

export default meta;
