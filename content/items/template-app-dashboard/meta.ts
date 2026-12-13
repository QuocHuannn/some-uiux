import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-app-dashboard",
  title: "App Dashboard",
  description: "A signed-in dashboard on the App Shell: workspaces, sidebar, topbar with search and notifications, page header, stat band, a fleet of agents that need you, recent activity and a usage card.",
  section: "Templates",
  category: "Dashboards",
  usedFor: [
    "Signed-in home screen",
    "Agent fleet overview",
    "Dashboard starter",
    "Usage and plan card",
    "Workspace switcher demo"
  ],
  examples: [
    {
      title: "App Dashboard",
      controls: [],
      registry: [
        "template-app-dashboard"
      ],
    }
  ],
  registry: [
    "template-app-dashboard"
  ],
  props: [
    {
      rows: [
        {
          name: "layout",
          type: "\"page\" | \"fill\"",
          default: "\"page\"",
          description: "page: the window scrolls, the sidebar and topbar stick. fill: the dashboard fills its parent and the main column scrolls."
        },
        {
          name: "embedded / labelPrefix",
          type: "boolean / string",
          default: "false / -",
          description: "For a dashboard shown inside another page: no second main or aside, and unique navigation labels."
        },
        {
          name: "Data",
          type: "arrays in the file",
          description: "NAV, WORKSPACES, AGENTS, STATS and ACTIVITY at the top of the file. Replace them with your own."
        },
        {
          name: "Page header",
          type: "plain header",
          description: "A title, a status badge, a line and two buttons. Page Header is a drop-in upgrade: breadcrumbs, tabs, owner, progress and an overflow menu."
        }
      ]
    }
  ],
  handles: [
    "Builds the home screen of a product on the App Shell: workspace switcher, nav, topbar with search, a bell and a user menu, and a usage card in the sidebar footer.",
    "Greets the user in a page header with a live badge, a one-line status of the agents and Invite and New run buttons.",
    "Shows a three-figure stat band, then an AgentFleet of agents that need you, then a list of recent activity.",
    "Keeps the data as plain arrays at the top of the file, so you replace the nav, the workspaces, the agents and the activity with your own.",
    "Scrolls the window with layout=\"page\" or fills a box with layout=\"fill\", and `embedded` drops its own landmarks for use inside another page.",
    "Keeps demo links on the page by cancelling link navigation and moving the active row and the breadcrumb on pick, with Cmd or Ctrl+B turned off."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The dashboard paints as it is",
      timing: "none"
    },
    {
      state: "Pick a nav row",
      moves: "The active row and the breadcrumb change at once",
      timing: "none"
    },
    {
      state: "Collapse the sidebar",
      moves: "The width switches at once and labels fade out",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "Sidebar labels no longer fade",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "app-shell",
      title: "App shell",
      note: "Installed with it. The whole template is one shell with the dashboard as its page."
    },
    {
      slug: "agent-fleet",
      title: "Agent fleet",
      note: "Installed with it. It draws the agents that are working, waiting or stopped."
    },
    {
      slug: "progress",
      title: "Progress",
      note: "Installed with it. The runs-this-month meter in the sidebar footer is a small progress."
    },
    {
      slug: "user-menu",
      title: "User menu",
      note: "Installed with it. The account menu in the topbar is one, with a sign out."
    }
  ],
  notes: [],
  whenToUse: [
    "A first screen for a signed-in product: sidebar, topbar, header, stats, a list of agents and recent activity.",
    "A shape to build on when your data is a list of runs or agents that sometimes need a person."
  ],
  whenNotToUse: [
    "A page with one run in depth: use [Agent Ops Dashboard](/docs/dashboard-agent-ops)."
  ]
};

export default meta;
