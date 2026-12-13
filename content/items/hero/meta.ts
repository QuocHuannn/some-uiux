import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "hero",
  title: "Hero",
  description: "The first screen of a landing page in five layouts. Plain by default: a headline, one line of support and your actions. The eyebrow, facts, command chip and background are opt-in. Centered is the base; Split, Product shot and Statement are variants that build on it.",
  section: "Blocks",
  category: "Marketing",
  variants: [
    {
      title: "Hero",
      description: "Landing page hero, centred: eyebrow chip, rotating headline word, two CTAs, an install command chip, optional facts row and a background slot. align=\"start\" for a left-aligned version. Reduced motion keeps it still. Variants: hero-split, hero-product, hero-statement."
    },
    {
      title: "Hero Product",
      description: "Hero with a framed product shot and a glow that tilts flat as you scroll. Builds on hero."
    },
    {
      title: "Hero Split",
      description: "Hero with copy beside fixed-aspect lazy media (image, video or any node). Builds on hero."
    },
    {
      title: "Hero Statement",
      description: "A product-led hero: a large headline with the lead, buttons and a quiet install line tied to it, and under it a calm strip of real components in small cards, cropped at the edge. align start or center, strip on or off. Builds on hero."
    }
  ],
  usedFor: [
    "Landing page opener",
    "Product launch headline",
    "Install command promo",
    "Changelog announcement",
    "Docs home banner"
  ],
  examples: [
    {
      title: "Hero",
      controls: ["Background","Plain Dot Spotlight"],
      registry: ["hero"],
    },
    {
      title: "Left-aligned with facts",
      controls: [],
      registry: ["hero"],
    },
    {
      title: "Split with media",
      controls: [],
      registry: ["hero-split"],
    },
    {
      title: "Product shot",
      controls: [],
      registry: ["hero-product"],
    },
    {
      title: "Statement",
      controls: [],
      registry: ["hero-statement"],
    },
    {
      title: "Statement, centred",
      controls: [],
      registry: ["hero-statement"],
    },
    {
      title: "Statement, text only",
      controls: [],
      registry: ["hero-statement"],
    }
  ],
  registry: [
    "hero",
    "hero-split",
    "hero-product",
    "hero-statement"
  ],
  props: [
    {
      rows: [
        {
          "name": "title / lead",
          "type": "ReactNode",
          "description": "The headline (48 / 56 / 64px) and one or two sentences under it."
        },
        {
          "name": "primary / secondary",
          "type": "{ label, href?, onClick?, external? }",
          "description": "A primary button and a quiet text link with an arrow."
        },
        {
          "name": "eyebrow",
          "type": "{ label, href?, badge? }",
          "description": "Opt-in line above the headline. badge is one word in the accent colour, e.g. New."
        },
        {
          "name": "proof",
          "type": "{ value, label, avatars? } | null",
          "description": "Opt-in: one small line right under the actions, a real count and what it counts. Pass null until the number is worth showing: nothing renders and no space is kept."
        },
        {
          "name": "proof.avatars",
          "type": "string[]",
          "description": "Image URLs for 4 or 5 overlapping faces before the number. Decoration only: hidden from screen readers, no names, no hover, no +N (the number already says it)."
        },
        {
          "name": "facts",
          "type": "{ value, label }[]",
          "description": "Opt-in: up to 4 short facts under a hairline."
        },
        {
          "name": "command",
          "type": "string",
          "description": "Opt-in: an install command in a chip with a Copy button. A leading $ is not copied."
        },
        {
          "name": "rotate",
          "type": "string[]",
          "description": "Opt-in: words that rotate at the end of the headline. Their width is reserved, so the line does not jump."
        },
        {
          "name": "as",
          "type": "\"h1\" | \"h2\" | \"h3\"",
          "default": "\"h1\"",
          "description": "The headline's element. Use h2 when the hero is not the page's main heading."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
