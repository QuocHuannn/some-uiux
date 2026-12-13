import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "catalog-grid",
  title: "Catalog Grid",
  description: "A catalogue page: category tabs with counts over a grid of thumbnail cards, with New and Pro badges. Bring your own thumbnails, or draw them with the Sketch kit so they share one quiet visual language. Our /components and /blocks pages are built with it.",
  section: "Blocks",
  category: "Content",
  usedFor: [
    "Browse a component catalogue",
    "Template gallery",
    "Model or agent directory",
    "Category-filtered cards",
    "Live preview wall"
  ],
  examples: [
    {
      "title": "Catalog Grid",
      "controls": [],
      "registry": [
        "catalog-grid"
      ],
    },
    {
      "title": "Sketch kit",
      "controls": [],
      "registry": [
        "catalog-grid"
      ],
    },
    {
      "title": "Placeholders",
      "controls": [],
      "registry": [
        "catalog-grid"
      ],
    }
  ],
  registry: [
    "catalog-grid"
  ],
  props: [
    {
      rows: [
        {
          name: "items",
          type: "CatalogItem[]",
          description: "{ id, title, category, href?, description?, count?, isNew?, pro?, thumb? }. The whole card is the link."
        },
        {
          name: "categories / labels",
          type: "string[] / Record<string, string>",
          description: "Tab order, and tab labels when they differ from the ids. All comes first, with counts."
        },
        {
          name: "category / defaultCategory / onCategoryChange",
          type: "string",
          default: "\"all\"",
          description: "The tab (controlled or not)."
        },
        {
          name: "tabs",
          type: "boolean",
          default: "true",
          description: "Show the category tabs."
        },
        {
          name: "countNoun",
          type: "string",
          default: "\"example\"",
          description: "What `count` counts. Shown from 2 up."
        },
        {
          name: "onSelect / empty",
          type: "(item) => void / ReactNode",
          description: "For cards without href; what an empty tab says."
        },
        {
          name: "tiers / tier / onTierChange",
          type: "boolean / CatalogTier",
          default: "false / \"all\"",
          description: "Pills for All, New, Free and Pro with counts, read from each item's isNew and pro."
        },
        {
          name: "search / query / onQueryChange",
          type: "boolean / string",
          default: "false",
          description: "A search box over the titles. Controlled with query, or not."
        },
        {
          name: "layout / sectionHref",
          type: "\"tabs\" | \"sections\"",
          default: "\"tabs\"",
          description: "sections: one titled section per category with its count, no tabs. sectionHref links a section title."
        },
        {
          name: "interactive",
          type: "boolean",
          default: "false",
          description: "Live demos people can use. A live card hands the pointer to its demo and shows Pause and Open buttons over the thumbnail corner (on hover or focus with a mouse, always on touch). Runs on touch and narrow screens too, never with reduced motion or Save-Data. The grid is one column on phones, where only the card nearest the middle of the screen runs."
        },
        {
          name: "pausable (item)",
          type: "boolean",
          default: "false",
          description: "The item's preview takes `paused` and freezes in place. Without it, Pause takes a page demo off the screen back to the poster and Play brings it back."
        },
        {
          name: "liveNotice",
          type: "ReactNode | ({ live, narrow }) => ReactNode",
          description: "A line above the tabs. The function form knows whether demos run on this device, so the line never promises motion that is off."
        },
        {
          name: "liveOn",
          type: "\"view\" | \"hover\"",
          default: "\"view\"",
          description: "When a live preview mounts: as a card scrolls into view, or only while a card is hovered or focused (nothing runs at load)."
        },
        {
          name: "placeholder (item)",
          type: "ReactNode",
          description: "The poster while the card waits to go live or its preview loads, instead of thumb, e.g. <CatalogPlaceholder shape=\"block\" />. Only where cards go live in view: devices that never go live, live={false} and liveOn=\"hover\" keep thumb, so no card stays a skeleton. The live preview fades in over it (opacity, 120ms) with no layout shift."
        },
        {
          name: "columns",
          type: "2 | 3 | 5",
          default: "5",
          description: "Columns at the widest container (container-query driven): 2 is a gallery of big previews (one column under 950px), 3 the middle step."
        },
        {
          name: "autopilot",
          type: "Record<string, AutoStep[]>",
          description: "A script of real input each demo plays once when its card comes into view, keyed by item id. Cards are one link and take no input, so this is how a still demo shows its effect."
        }
      ]
    }
  ],
  handles: [
    "Builds the category tabs from your items: orderCategories puts the ids you list in `categories` first, then any others in order of first use, each with its count.",
    "Lays the cards in 2, 3 or 5 columns by container width, or 1, 2 or 3 page-sized columns with size=\"page\" for full-page items such as templates.",
    "Draws the badges for you: a New dot, a Pro badge, an outline Pro variants badge for a Free item with Pro variants, a kind label, and a count that shows from 2 examples up.",
    "Mounts the optional live `preview` of a card only when it nears the viewport, a whole row at a time, nearest the middle first, and never more than `maxLive` at once.",
    "Keeps the poster instead of a live preview on touch screens, narrow viewports, Save-Data and reduced motion, so the grid stays cheap there.",
    "Fits a preview to its card with `previewWidth`: a fixed design width scaled down from the top, or \"fit\" to measure the content and centre it, scaled up by at most 1.75x."
  ],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
