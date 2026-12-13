import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "bento-section",
  title: "Bento Section",
  description: "A heading and a wall of tiles of mixed sizes, each holding any component. It fits the space it is given and the tiles rise in once on scroll.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Product overview",
    "Feature wall",
    "Launch page",
    "Dashboard teaser",
    "Capability map"
  ],
  examples: [
    {
      title: "Bento Section",
      controls: [],
      registry: [
        "bento-section"
      ],
    }
  ],
  registry: [
    "bento-section"
  ],
  props: [
    {
      rows: [
        {
          name: "tiles",
          type: "BentoTile[]",
          description: "{ id?, label?, cols?, rows?, pad?, className?, children }. Children is a node or (revealed) => node."
        },
        {
          name: "cols / rows",
          type: "1-4 / 1-3",
          default: "1 / 1",
          description: "The span. From 576px a tile of 2 or more columns takes the row; from 896px the span is as asked. Out of range clamps."
        },
        {
          name: "label",
          type: "ReactNode",
          description: "A 12px muted caption on top of the tile."
        },
        {
          name: "pad",
          type: "boolean",
          default: "true",
          description: "Padding inside the tile. Turn it off for a picture or a component that has its own surface."
        },
        {
          name: "eyebrow / title / lead",
          type: "ReactNode",
          description: "The heading above the wall."
        },
        {
          name: "align",
          type: "start | center",
          default: "center",
          description: "Heading alignment."
        },
        {
          name: "reveal",
          type: "boolean",
          default: "true",
          description: "Play the one-time rise on scroll."
        },
        {
          name: "spacing",
          type: "default | tight",
          default: "default",
          description: "Section padding, 56/80px or 40/56px."
        },
        {
          name: "label (section)",
          type: "string",
          description: "An accessible name for the list when there is no title."
        },
        {
          name: "Motion",
          type: "-",
          description: "A 6px rise and fade, 180ms ease-out, 40ms apart (four steps at most), once. Visible on the server and before JavaScript, and still under reduced motion."
        }
      ]
    }
  ],
  handles: [
    "Lays tiles of mixed sizes on one grid: a tile takes 1 to 4 columns and 1 to 3 rows, and the rest flow around it.",
    "Fits the box it is given, not the screen: one column under 576px, two from 576px, four from 896px, with no horizontal scroll.",
    "Clamps a wide tile to the columns there are, so a four-wide tile on a phone or a tablet never leaves a hole.",
    "Lets row height follow the content, so a live component is never cut off.",
    "Holds any component in a tile, with an optional 12px caption and optional padding.",
    "Brings the tiles in once on scroll, 40ms apart, and shows them at once for a reader who asked for no motion."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The tiles paint in place, on the server and before JavaScript",
      timing: "none"
    },
    {
      state: "Below the fold",
      moves: "Each tile rises 6px and fades in, once, when the section scrolls into view",
      timing: "180ms, ease out, 40ms apart, 4 steps"
    },
    {
      state: "Already on screen",
      moves: "The tiles show at once, with no entrance to replay",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The tiles show at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "feature-grid",
      title: "Feature Grid",
      note: "Its bento variant is fixed cards (title, text, a picture). Use this one for free tiles."
    },
    {
      slug: "feature-trio",
      title: "Feature Trio",
      note: "Shares the same reveal. Three large claims instead of a wall."
    },
    {
      slug: "stats-band",
      title: "Stats Band",
      note: "A row of numbers under the wall."
    }
  ],
  notes: [],
  whenToUse: [
    "A wall of small live parts that show the product at work: a composer, a calendar, a few switches and a diff.",
    "An overview where tiles of mixed sizes read faster than a list of features."
  ],
  whenNotToUse: [
    "Features with an icon, a line and a link: use [Feature Grid](/docs/feature-grid).",
    "Three claims that each need one big live moment: use [Feature Trio](/docs/feature-trio)."
  ]
};

export default meta;
