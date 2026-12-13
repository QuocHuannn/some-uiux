import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "breadcrumb",
  title: "Breadcrumb",
  description: "The path to the current page, with the middle folded into a menu when it gets long.",
  section: "Components",
  category: "Navigation",
  usedFor: [
    "Project path",
    "Run in a pipeline",
    "Doc location",
    "Folder trail"
  ],
  examples: [
    {
      title: "Breadcrumb",
      controls: [],
      registry: [
        "breadcrumb"
      ],
    }
  ],
  registry: [
    "breadcrumb"
  ],
  props: [
    {
      rows: [
        {
          name: "items",
          type: "{ label, href?, icon?, onClick? }[]",
          description: "Root first; the last item is the current page (aria-current)."
        },
        {
          name: "maxItems",
          type: "number",
          default: "4",
          description: "Longer trails fold the middle into a … Menu."
        },
        {
          name: "keepStart / keepEnd",
          type: "number",
          default: "1 / 2",
          description: "Items kept before and after the fold."
        },
        {
          name: "separator",
          type: "\"chevron\" | \"slash\"",
          default: "\"chevron\"",
          description: "Drawn between items, hidden from screen readers."
        },
        {
          name: "size",
          type: "\"sm\" | \"md\"",
          default: "\"md\"",
          description: "12.5 or 13.5px text."
        }
      ]
    }
  ],
  handles: [
    "Renders a nav with an ordered list of crumbs, root first, where the last item is the current page with aria-current page.",
    "Makes a crumb a link when it has href, a button when it only has onClick, and runs onClick on a link too for client-side routing.",
    "Folds the middle of a trail longer than maxItems into a menu button, keeping keepStart items first and keepEnd last (1 and 2 by default).",
    "Lists the folded crumbs in a Menu labelled with how many are hidden, and runs each crumb's onClick when chosen.",
    "Truncates a long label at 16rem and lets the row wrap instead of scrolling sideways.",
    "Separates crumbs with a chevron or a slash, shows an optional icon before a label, and comes in sm and md."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The trail paints as it is",
      timing: "none"
    },
    {
      state: "Crumb hover",
      moves: "The text colour moves to the foreground",
      timing: "120ms, ease out"
    },
    {
      state: "Overflow button hover",
      moves: "The three dots get a muted background",
      timing: "120ms, ease out"
    },
    {
      state: "Overflow menu opens",
      moves: "The folded crumbs open in the Menu panel",
      timing: "none"
    },
    {
      state: "Trail changes",
      moves: "It updates at once",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "menu",
      title: "Menu",
      note: "Installed with it. The folded middle crumbs open in a Menu."
    },
    {
      slug: "tabs",
      title: "Tabs",
      note: "Pairs with it: Breadcrumb locates the page, Tabs switch the view inside it."
    },
    {
      slug: "stepper",
      title: "Stepper",
      note: "Pairs with it: use Stepper when the order is a flow rather than a hierarchy."
    }
  ],
  notes: [],
  whenToUse: [
    "Showing where a page sits in a hierarchy, with long trails folding into a menu."
  ],
  whenNotToUse: [
    "A full page header with title, status and actions: use [Page Header](/docs/page-header)."
  ]
};

export default meta;
