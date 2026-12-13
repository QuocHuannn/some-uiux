import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "app-shell",
  title: "App Shell",
  description: "The frame of a signed-in app: a sidebar with a workspace switcher, nav, pinned items and a usage slot that folds to an icon rail, and a topbar with a breadcrumb, search, notifications and the account menu. On phones the sidebar is a sheet.",
  section: "Blocks",
  category: "Layout",
  usedFor: [
    "Signed-in app frame",
    "Agent dashboard layout",
    "Settings area chrome",
    "Console with a sticky topbar",
    "Embedded preview frame"
  ],
  examples: [
    {
      title: "App Shell",
      controls: [],
      registry: [
        "app-shell"
      ],
    },
    {
      title: "Icon rail",
      controls: [],
      registry: [
        "app-shell"
      ],
    }
  ],
  registry: [
    "app-shell"
  ],
  props: [
    {
      rows: [
        {
          name: "nav / active / onSelect / linkAs",
          type: "SidebarNode[] / string / (node) => void / Component",
          description: "The main tree (see Sidebar): icons, counts, badges, nested branches. The active row is marked and its branch opens."
        },
        {
          name: "workspaces / workspace / onWorkspaceChange / onCreateWorkspace",
          type: "SidebarWorkspace[] / string / …",
          description: "The switcher at the top; leave out for one workspace."
        },
        {
          name: "groups",
          type: "{ id, label, items, collapsible? }[]",
          default: "[]",
          description: "Pinned items, favourites: labelled, foldable groups under the nav."
        },
        {
          name: "sidebarFooter",
          type: "ReactNode",
          description: "The bottom of the sidebar: a usage meter or an upgrade card. Hidden in the rail."
        },
        {
          name: "sidebarWidth",
          type: "number",
          default: "256",
          description: "Expanded sidebar width in px."
        },
        {
          name: "sidebarClassName",
          type: "string",
          description: "Extra classes on the sidebar panel, e.g. [&_.h-8]:h-7 to make the nav rows 28px."
        },
        {
          name: "breadcrumb",
          type: "BreadcrumbItem[]",
          description: "Where you are. Long trails fold their middle into a menu."
        },
        {
          name: "onHome",
          type: "() => void",
          description: "Go to the app's home view: the first crumb (the workspace) becomes the home control, then the page scrolls to the top."
        },
        {
          name: "search",
          type: "{ onOpen, label? }",
          description: "A search field with a ⌘K hint from 768px, an icon below. Open your Command Menu here."
        },
        {
          name: "notifications / actions / user",
          type: "ReactNode",
          description: "Topbar slots, right to left: your UserMenu last."
        },
        {
          name: "storageKey / defaultCollapsed / hotkey / mobileBelow",
          type: "string / boolean / boolean / number",
          default: "- / false / true / 768",
          description: "State: the remembered rail, ⌘B or Ctrl+B, and the width below which the sidebar is a sheet."
        },
        {
          name: "layout",
          type: "\"page\" | \"fill\"",
          default: "\"page\"",
          description: "page: the window scrolls, the sidebar and topbar stick. fill: the shell fills its parent and the main column scrolls."
        },
        {
          name: "embedded",
          type: "boolean",
          default: "false",
          description: "Render the main column as a div and the sidebar without an aside landmark, for a shell shown inside another page (one main per page)."
        },
        {
          name: "labelPrefix",
          type: "string",
          description: "Prefixes the shell's navigation and breadcrumb labels so two shells on one page have unique names."
        }
      ]
    }
  ],
  handles: [
    "Wraps your page in a sidebar and a sticky 56px topbar, from props alone: `nav`, `groups`, `workspaces`, `breadcrumb`, `search`, `notifications`, `actions` and `user`.",
    "Marks the current row with `active` and passes every picked row to `onSelect`, with `linkAs` to swap the row link for your router's link.",
    "Adds labelled pinned groups under the main nav, each its own SidebarNav that can fold, with its open state saved under `storageKey`.",
    "Keeps the sidebar in a rail the user chose, with Cmd or Ctrl+B and a footer slot for a usage meter that hides itself in the rail.",
    "Scrolls the window with layout=\"page\", or fills its parent and scrolls only the main column with layout=\"fill\" for a preview frame.",
    "Drops its own main and complementary landmarks with `embedded`, and prefixes its names with `labelPrefix`, so several shells on one page stay unique."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The shell paints with its remembered rail state",
      timing: "none"
    },
    {
      state: "Collapse the sidebar",
      moves: "The sidebar width switches at once and its labels fade out",
      timing: "120ms, ease out"
    },
    {
      state: "Fold a pinned group",
      moves: "The group's rows grow or shrink and fade",
      timing: "180ms, ease out"
    },
    {
      state: "Search button",
      moves: "Opens your handler with no motion of its own",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Labels no longer fade and groups fold at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "sidebar",
      title: "Sidebar",
      note: "Installed with it. All the nav, rail, switcher and mobile sheet behaviour is its."
    },
    {
      slug: "breadcrumb",
      title: "Breadcrumb",
      note: "Installed with it. The topbar shows it on one line and only the current page below 640px."
    }
  ],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
