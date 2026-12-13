import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "frame",
  title: "Frame",
  description: "The structure of a crafted landing page: a centred frame with hairline rules down both sides, sections cut by hairline rows, grid cells that share their borders, tick marks where rules cross, and one full-bleed band that breaks the frame. Border token only, no shadows.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Landing page structure",
    "Hairline grid of feature cells",
    "Full-bleed accent band",
    "Rows with tick marks",
    "Frame for a crafted page"
  ],
  examples: [
    {
      title: "Frame",
      controls: [
        "Closing row",
        "Default Muted Accent Dark",
        "Columns",
        "1 2 3 4",
        "Ticks Bleed"
      ],
      registry: [
        "frame"
      ],
    }
  ],
  registry: [
    "frame"
  ],
  props: [
    {
      rows: [
        {
          name: "FrameRoot maxWidth",
          type: "string",
          default: "\"1200px\"",
          description: "The frame's width. Bleed sections keep their content to this width."
        },
        {
          name: "FrameRoot fill",
          type: "boolean",
          default: "false",
          description: "Stretch to the parent's height so the side rules reach the bottom of a short page."
        },
        {
          name: "FrameSection tone",
          type: "\"default\" | \"muted\" | \"accent\" | \"dark\"",
          default: "\"default\"",
          description: "The row's background. Parts inside follow its text, muted text and rule colours."
        },
        {
          name: "FrameSection bleed",
          type: "boolean",
          default: "false",
          description: "Break out of the frame for the full page width. Use it once. The content keeps the frame's width."
        },
        {
          name: "FrameSection ticks",
          type: "boolean",
          default: "false",
          description: "Ticks where the row's top rule meets the frame rules."
        },
        {
          name: "FrameSection pad",
          type: "\"none\" | \"md\" | \"lg\"",
          default: "\"lg\"",
          description: "\"none\" lets a grid touch the rules."
        },
        {
          name: "FrameGrid cols",
          type: "1 | 2 | 3 | 4",
          default: "3",
          description: "Columns from the breakpoint up. One column on a phone."
        },
        {
          name: "FrameGrid at",
          type: "\"md\" | \"lg\"",
          default: "\"md\"",
          description: "Where the columns start: 768px or 1024px."
        },
        {
          name: "FrameGrid ticks",
          type: "boolean",
          default: "false",
          description: "A tick where two lines inside the grid cross. Hidden on a phone."
        },
        {
          name: "FrameCell pad",
          type: "\"none\" | \"md\" | \"lg\"",
          default: "\"md\"",
          description: "Padding inside the cell."
        }
      ]
    }
  ],
  handles: [
    "Centres the page in a frame with a hairline rule down each side, the full height of the content.",
    "Cuts the page into rows with a hairline, and gives a row a muted, accent or dark tone that its contents follow.",
    "Breaks one row out of the frame to the full page width, keeping its content to the frame's width.",
    "Lays cells in one to four columns that share their lines, so no line is drawn twice, and falls to one column on a phone.",
    "Marks the crossings of the rules with small ticks, on the rows and inside the grid, and hides the inner ones on a phone.",
    "Uses only the border token and logical sides, so it has no shadows and mirrors in right-to-left."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing plays. It is layout only",
      timing: "none"
    },
    {
      state: "Narrow screen",
      moves: "The cells stack in one column and the inner ticks hide",
      timing: "none"
    },
    {
      state: "Right to left",
      moves: "The rules, lines and ticks mirror",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "display-heading",
      title: "Display heading",
      note: "Pairs with it: the intro row of a framed page."
    },
    {
      slug: "feature-grid",
      title: "Feature grid",
      note: "Pairs with it: the plain version of the cell grid, without the shared hairlines."
    },
    {
      slug: "cta-section",
      title: "CTA section",
      note: "Pairs with it: the closing row can be a tinted FrameSection."
    }
  ],
  notes: [],
  whenToUse: [
    "The structure of a crafted landing page: hairline rules down both sides, rows between sections and boxed cells.",
    "A feature grid whose cells share their borders, with ticks where the rules cross."
  ],
  whenNotToUse: [
    "Cards with gaps and shadows inside an app: use [Card](/docs/card).",
    "A plain features row: use [Feature Grid](/docs/feature-grid)."
  ]
};

export default meta;
