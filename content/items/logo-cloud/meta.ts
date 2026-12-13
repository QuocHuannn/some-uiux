import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "logo-cloud",
  title: "Logo Cloud",
  description: "A row of logos in equal cells: a still grid that comes into colour on hover, or a slow marquee that pauses when you point at it. Every logo is fitted to the same box.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Works with integrations",
    "Model providers row",
    "Customer logos",
    "Tool icon wall"
  ],
  examples: [
    {
      title: "Logo Cloud",
      controls: [],
      registry: [
        "logo-cloud"
      ],
    },
    {
      title: "Marquee",
      controls: [
        "Speed",
        "Slow Normal Fast",
        "Layout",
        "Stacked Split",
        "Description"
      ],
      registry: [
        "logo-cloud",
        "marquee"
      ],
    }
  ],
  registry: [
    "logo-cloud",
    "marquee"
  ],
  props: [
    {
      rows: [
        {
          name: "logos",
          type: "{ name, logo?, logoDark?, mark?, href? }[]",
          description: "logo is a full logo (img or SVG) fitted inside 128 x 28 with object-contain; logoDark swaps in on dark themes. mark is a square icon, such as toolIcon(name), in a 24px box beside the name. With neither, the name is a wordmark."
        },
        {
          name: "title",
          type: "ReactNode",
          description: "A short line above the logos."
        },
        {
          name: "color",
          type: "boolean",
          default: "false",
          description: "Show logos in colour at rest. By default they are grey until hover or focus."
        },
        {
          name: "columns",
          type: "4 | 5 | 6",
          default: "6",
          description: "LogoCloud: columns from 1024px (2 on phones, 3 on tablets)."
        },
        {
          name: "speed / direction",
          type: "\"slow\" | \"normal\" | \"fast\" / \"left\" | \"right\"",
          default: "\"normal\" / \"left\"",
          description: "LogoMarquee: drift speed (the same pixels per second at any count) and direction."
        },
        {
          name: "paused",
          type: "boolean",
          default: "false",
          description: "LogoMarquee: show the still row instead."
        },
        {
          name: "description / layout",
          type: "\"stacked\" | \"split\"",
          default: "\"stacked\"",
          description: "LogoMarquee: a line under the title. split puts the header beside the logos from 1024px wide."
        },
        {
          name: "Pause button",
          type: "-",
          default: "always",
          description: "LogoMarquee: a visible Pause / Play button under the logos (WCAG 2.2.2: motion over 5 seconds needs a control). Hover and focus still pause it."
        },
        {
          name: "cycle",
          type: "boolean | { cells?, every? }",
          description: "Show cells logos at a time and swap one cell at a time with the ones left over, every every ms (default 2600). true fills one row of columns twice over. Needs more logos than cells."
        }
      ]
    }
  ],
  handles: [
    "Draws a grid of logos in 4, 5, 6 or 8 columns, with 2 columns on phones and a single natural-width row for 8 at 1024px.",
    "Gives every logo a 28px-tall, 128px-wide box with object-contain, so no image or SVG renders at its own size.",
    "Greys each logo to 75% opacity until hover or focus, and keeps its colour from the start with the color prop.",
    "Swaps in logoDark in dark mode, and sets the name as a wordmark when a logo has no image.",
    "Shows a square mark at 24px beside the name when you only have the symbol, and ignores mark when a full logo is set.",
    "Links an item to its href in a new tab with the name as aria-label, and exports LogoMark for reuse in other rows."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The logos paint grey at 75% opacity",
      timing: "none"
    },
    {
      state: "Hover or focus",
      moves: "The logo fades to full opacity and regains its colour",
      timing: "180ms, ease out"
    },
    {
      state: "With color set",
      moves: "The logos start in colour and keep still",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The colour returns at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "hero",
      title: "Hero",
      note: "Pairs with it: a Works with row sits right under the hero."
    },
    {
      slug: "testimonials",
      title: "Testimonials",
      note: "Pairs with it: logos say who uses it, quotes say why."
    },
    {
      slug: "feature-grid",
      title: "Feature grid",
      note: "Pairs with it: the grid explains the product after the logos have set the scene."
    }
  ],
  notes: [],
  whenToUse: [
    "Social proof under a hero: companies that agreed to be named, or the tools a product works with.",
    "A long list of integrations shown as a slow marquee that pauses on hover."
  ],
  whenNotToUse: [
    "Logos you have no permission to use, or that imply a partnership that does not exist."
  ]
};

export default meta;
