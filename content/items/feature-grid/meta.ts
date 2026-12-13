import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "feature-grid",
  title: "Feature Grid",
  description: "Title and a line of text in 3 or 4 columns on hairline rules, led by a small icon or a number. The bento variant mixes wide, tall and large cards; each can hold a picture or a live component on a muted inset.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Product feature list",
    "Agent capabilities",
    "Bento overview",
    "Numbered steps"
  ],
  examples: [
    {
      title: "Feature Grid",
      controls: [
        "Columns",
        "3 columns 4 columns",
        "Marker",
        "Icons Numbers"
      ],
      registry: [
        "feature-grid"
      ],
    },
    {
      title: "Bento",
      controls: [],
      registry: [
        "feature-grid"
      ],
    }
  ],
  registry: [
    "feature-grid"
  ],
  props: [
    {
      rows: [
        {
          name: "features",
          type: "{ title, text, icon?, link?, size?, visual? }[]",
          description: "Titles must be unique (they key the list). icon is a 16px line icon, shown muted beside the title. link sits at the bottom of the item: give every item one, or none. size and visual apply to the bento variant."
        },
        {
          name: "spacing",
          type: "\"default\" | \"tight\"",
          default: "\"default\"",
          description: "Section padding: 56 / 80px (phone / desktop), or 40 / 56px inside a page or a frame."
        },
        {
          name: "marker",
          type: "\"icon\" | \"number\" | \"none\"",
          default: "icon when items have icons",
          description: "Grid: what leads each title. number shows 01, 02, ... in mono."
        },
        {
          name: "variant",
          type: "\"grid\" | \"bento\"",
          default: "\"grid\"",
          description: "Even columns, or cards with mixed sizes."
        },
        {
          name: "columns",
          type: "3 | 4",
          default: "3",
          description: "Grid columns once the section is 896px wide (1024px for 4); 2 from 576px, 1 below. Sized by the space the block gets (container queries), not the viewport."
        },
        {
          name: "size",
          type: "\"sm\" | \"wide\" | \"tall\" | \"lg\"",
          default: "\"sm\"",
          description: "Bento: one cell, two columns, two rows, or two by two. Cards stack on phones."
        },
        {
          name: "cardLinks",
          type: "boolean",
          default: "false",
          description: "Bento: a card with a link is clickable as a whole, and its surface shifts a step on hover (colour only). Keep visuals inert when you turn it on."
        },
        {
          name: "eyebrow / title / lead / align",
          type: "ReactNode / \"start\" | \"center\"",
          default: "\"center\"",
          description: "The section heading."
        }
      ]
    }
  ],
  handles: [
    "Lays features out in 3 or 4 columns on hairline rules from 1024px, collapsing to 2 and then 1 by container width.",
    "Leads each title with a muted 16px icon, a number like 01 or nothing, set by the marker prop.",
    "Aligns an optional link to the bottom of every item with mt-auto, so rows stay even whatever the text length.",
    "Switches to a bento variant where each feature takes a size of sm, wide, tall or lg in a dense 4-column grid.",
    "Places a visual (picture, chart or live component) on a muted inset above the text of a bento cell.",
    "Turns a bento card into one clickable surface with cardLinks, stretching its link over the card, and adds a badge after any title."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The grid paints as it is",
      timing: "none"
    },
    {
      state: "Grid item",
      moves: "No hover effect, the item is static",
      timing: "none"
    },
    {
      state: "Bento card with cardLinks, hover",
      moves: "The card surface shifts one step in colour",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The surface changes at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "hero",
      title: "Hero",
      note: "Pairs with it: the hero makes the promise and the grid lists what backs it."
    },
    {
      slug: "stats-band",
      title: "Stats band",
      note: "Pairs with it: put the numbers right after the features to prove them."
    },
    {
      slug: "cta-section",
      title: "CTA section",
      note: "Pairs with it: close the page with the ask once the features are read."
    }
  ],
  notes: [],
  whenToUse: [
    "Six or eight features at a glance, each with an icon, a line and an optional link.",
    "A bento overview where one or two features deserve a picture or a live preview."
  ],
  whenNotToUse: [
    "Explaining one feature in depth with a screenshot: use [Feature Split](/docs/feature-split)."
  ]
};

export default meta;
