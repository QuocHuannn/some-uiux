import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-docs-site",
  title: "Docs Site",
  description: "A docs site in one component: a home with search and category cards, then pages with the docs sidebar, page header, install steps, callouts, table of contents and previous and next links.",
  section: "Templates",
  category: "Docs sites",
  usedFor: [
    "Product docs site",
    "API reference start",
    "Docs home with search",
    "Install steps page",
    "Docs frame demo"
  ],
  examples: [
    {
      title: "Docs site",
      controls: [],
      registry: ["template-docs-site"],
    }
  ],
  registry: [
    "template-docs-site"
  ],
  props: [
    {
      rows: [
        {
          name: "defaultView",
          type: "\"home\" | \"install\" | \"flows\" | \"approvals\" | \"webhooks\"",
          default: "\"home\"",
          description: "The page to start on."
        },
        {
          name: "scrollRoot",
          type: "HTMLElement | null",
          description: "The element that scrolls, when the site sits in a box instead of the window."
        },
        {
          name: "Data",
          type: "arrays in the file",
          description: "SECTIONS, PAGES, CATEGORIES and TOC at the top of the file. The text is demo copy for a fictional product."
        }
      ]
    }
  ],
  handles: [
    "Switches between a docs home and a docs page in place, so the template shows in a single frame; in your app each page is a route.",
    "Draws the home with a how-can-we-help headline, a search button with a Cmd K hint and three category cards that link to pages.",
    "Builds a page from the real docs blocks: a sidebar of sections, a page header with breadcrumb, a table of contents and a previous and next pager.",
    "Fills the article with install steps, a command block with npm, pnpm, yarn and bun tabs, and a callout.",
    "Sets the page to start on with `defaultView`, and `scrollRoot` makes the header stick to a scrolling box.",
    "Writes its copy for a fictional product, Northwind Flow, as plain data you replace with your own."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The home paints as it is",
      timing: "none"
    },
    {
      state: "Open a page",
      moves: "The view swaps to the docs layout at once",
      timing: "none"
    },
    {
      state: "Hover a category card",
      moves: "The card background changes",
      timing: "120ms, ease out"
    },
    {
      state: "Previous or next",
      moves: "The article is replaced at once",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "site-header",
      title: "Site header",
      note: "Installed with it. The minimal header carries the brand, the nav, search and a dashboard button."
    },
    {
      slug: "sidebar",
      title: "Sidebar",
      note: "Pairs with it: an app can use it for its own nav tree beside the docs."
    },
    {
      slug: "command-menu",
      title: "Command menu",
      note: "Pairs with it: connect the search button's onOpen to show your search."
    }
  ],
  notes: [],
  whenToUse: [
    "Starting a docs site: a home with search and categories, then pages with sidebar, table of contents and pager.",
    "Seeing how the docs blocks fit together before wiring them to your own content."
  ],
  whenNotToUse: [
    "Only the navigation tree: use [Sidebar](/docs/sidebar).",
    "A blog or changelog: use [Changelog Feed](/docs/changelog-feed)."
  ]
};

export default meta;
