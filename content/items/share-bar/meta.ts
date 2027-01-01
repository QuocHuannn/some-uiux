import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "share-bar",
  title: "Share Bar",
  description: "One bar of thin ticks that splits a total into parts, ranked largest first. Breakdown slides each part into its own row and Collapse plays it back; point at a part and the headline reads its figure.",
  section: "Blocks",
  category: "Analytics & Maps",
  usedFor: [
    "Spend by agent",
    "Tokens by model",
    "Traffic by source",
    "Storage by folder"
  ],
  examples: [
    {
      title: "Share Bar",
      controls: [
        "Data",
        "Cost by agent Tokens by model",
        "Breakdown"
      ],
      registry: [
        "share-bar"
      ],
    }
  ],
  registry: [
    "share-bar"
  ],
  props: [
    {
      rows: [
        {
          name: "items",
          type: "{ key, label, value, color? }[]",
          description: "The parts. Ranked largest first; zero, negative and non-finite values are left out. Colours default to the chart palette (--chart-1 to --chart-5)."
        },
        {
          name: "expanded / defaultExpanded / onExpandedChange",
          type: "boolean / (expanded) => void",
          default: "false",
          description: "Show each part in its own row. Controlled or uncontrolled. The toggle is hidden when there is only one part."
        },
        {
          name: "title / caption",
          type: "ReactNode",
          default: "- / \"Total\"",
          description: "A label above the headline, and the line under it while nothing is pointed at. Pointing at a part shows its name and share instead."
        },
        {
          name: "format / locale",
          type: "(value) => string / string",
          default: "grouped number / \"en-US\"",
          description: "How values are written in the headline, the rows and the table. Percentages use the locale."
        },
        {
          name: "a11y",
          type: "button, table",
          description: "The toggle is a disclosure button (aria-expanded). Each part is a focusable button named with its label, value and share, and a hidden table lists every part."
        }
      ]
    }
  ],
  handles: [
    "Ranks the parts largest first, so the bar and the rows always read in the same order.",
    "Draws each part as thin ticks in its own hue from the theme chart colours, with a minimum so a tiny part stays visible.",
    "Slides each part into its own row for Breakdown and back for Collapse, with the same width on both sides.",
    "Reads a part when you point at it, focus it with Tab or touch it: the others dim, the headline and the caption follow.",
    "Leaves out zero, negative and missing values instead of drawing a gap.",
    "Keeps a hidden table of every part with its value and share for screen readers."
  ],
  states: [
    {
      state: "Open",
      moves: "Each part slides to its row, the bar's space grows to fit",
      timing: "280ms, ease in-out, up to 4 steps of 40ms"
    },
    {
      state: "Close",
      moves: "The rows fade, each part slides back into the bar",
      timing: "280ms, ease in-out"
    },
    {
      state: "Point",
      moves: "The other parts dim, the headline digits roll to this part",
      timing: "120ms dim, 280ms roll"
    },
    {
      state: "First render",
      moves: "The ticks fade in once",
      timing: "120ms, opacity only"
    },
    {
      state: "Reduced motion",
      moves: "Every change lands at once, no movement",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "animated-number",
      title: "Animated number",
      note: "Installed with it. The headline total rolls to the part you point at."
    },
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. The Breakdown and Collapse toggle."
    },
    {
      slug: "usage-meter",
      title: "Usage meter",
      note: "Pairs with it: the meter shows the budget used, the share bar says where it went."
    }
  ],
  notes: [],
  whenToUse: [
    "Splitting one total into a few parts: cost by agent, tokens by model, traffic by source.",
    "A card that reads at a glance and opens into a ranked list when someone asks."
  ],
  whenNotToUse: [
    "Spend against a plan limit, with quotas and a reset date: use [Usage Meter](/docs/usage-meter).",
    "A trend over time: use [Chart](/docs/chart)."
  ]
};

export default meta;
