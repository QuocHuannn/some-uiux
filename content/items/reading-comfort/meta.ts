import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "reading-comfort",
  title: "Reading Comfort",
  description: "Lets a reader set an article to suit them: text size, line spacing, column width and paper colour, remembered on the device. It changes one region and nothing around it, never the page's zoom, and the line being read stays in place while the text reflows.",
  section: "Blocks",
  category: "Content",
  usedFor: [
    "Articles, essays and newsletters",
    "Recipes and instructions read from a distance",
    "Course texts and long documents"
  ],
  examples: [
    {
      title: "Reading Comfort",
      controls: [
        "Reading settings"
      ],
      registry: [
        "reading-comfort"
      ]
    },
    {
      title: "Beside a recipe",
      controls: [
        "Text size",
        "Line spacing",
        "Paper"
      ],
      registry: [
        "reading-comfort"
      ]
    }
  ],
  registry: [
    "reading-comfort"
  ],
  props: [
    {
      title: "useReadingComfort",
      rows: [
        {
          name: "storageKey",
          type: "string",
          default: "\"su:reading\"",
          description: "Where the choice is kept. Pages with the same key share it, in every tab."
        },
        {
          name: "defaults",
          type: "Partial<ReadingSettings>",
          default: "100, normal, normal, page",
          description: "{ size, spacing, width, paper }: what Reset goes back to."
        },
        {
          name: "returns",
          type: "{ settings, set, reset, isDefault }",
          description: "Pass it to the controls, and settings to the region."
        }
      ]
    },
    {
      title: "ReadingRegion",
      rows: [
        {
          name: "settings",
          type: "ReadingSettings",
          default: "required",
          description: "What to apply."
        },
        {
          name: "children",
          type: "ReactNode",
          default: "required",
          description: "Plain headings, paragraphs, lists, quotes and figures get a reading layout in em. Style anything else in em too, so it grows with the rest."
        },
        {
          name: "className",
          type: "string",
          description: "A text class sets the size that counts as 100%. Default 17px."
        }
      ]
    },
    {
      title: "ReadingButton and ReadingControls",
      rows: [
        {
          name: "reading",
          type: "what the hook returns",
          default: "required",
          description: "The settings and how to change them."
        },
        {
          name: "hide",
          type: "(\"size\" | \"spacing\" | \"width\" | \"paper\")[]",
          default: "none",
          description: "Controls to leave out."
        },
        {
          name: "align / messages / className",
          type: "…",
          default: "end",
          description: "ReadingButton opens the controls in a popover; ReadingControls is the panel on its own."
        }
      ]
    }
  ],
  handles: [
    "Someone in the middle of the page keeps their line: the paragraph at the top of the view is still there after the text grows.",
    "Six sizes from 90% to 170%. The buttons stay focusable at either end.",
    "The papers are theme tokens inside the region, so rules, quotes and kit components on them change too.",
    "A browser that refuses storage still applies the choice until the page is left.",
    "Broken or old stored values fall back one by one instead of losing the rest.",
    "The column width is left out on phones, where it would do nothing."
  ],
  states: [
    {
      state: "Size, spacing, width",
      moves: "The text reflows at once, with the reader's line held",
      timing: "0ms"
    },
    {
      state: "Paper",
      moves: "The colours cross over",
      timing: "base (180ms)"
    },
    {
      state: "Reduced motion",
      moves: "The colours change at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "popover",
      title: "Popover",
      note: "Holds the controls."
    },
    {
      slug: "theme-customizer",
      title: "Theme Customizer",
      note: "For the team that builds the theme, not the reader."
    },
    {
      slug: "theme-toggle",
      title: "Theme Toggle",
      note: "Light or dark for the whole site."
    }
  ],
  notes: [
    {
      title: "First paint",
      paragraphs: [
        "The server does not know the choice, so a page renders with your defaults and changes when it wakes up. Someone with their own settings sees that for a moment on a slow phone."
      ]
    },
    {
      title: "Not a replacement for zoom",
      paragraphs: [
        "Browsers zoom the whole page and remember it per site. This is for the text alone, where the bar above it should keep its size."
      ]
    }
  ],
  whenToUse: [
    "Pages people spend minutes on."
  ],
  whenNotToUse: [
    "A whole-site light and dark switch: use [Theme Toggle](/docs/theme-toggle).",
    "Interface text such as tables and forms."
  ]
};

export default meta;
