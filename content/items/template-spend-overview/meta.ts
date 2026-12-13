import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-spend-overview",
  title: "Spend Overview",
  description: "A money page for an AI product on the App Shell: a sidebar with run counts, three KPI cards (credits as a dot matrix, tokens, spend as a segmented bar), tabs with a team filter and a period switch, and a board of running jobs, things to review, budget goals and invoices.",
  section: "Templates",
  category: "Dashboards",
  usedFor: [
    "AI spend and usage page",
    "Credits and budget dashboard",
    "Cost board for teams",
    "Billing overview",
    "Finance view of an AI product"
  ],
  examples: [
    {
      title: "Spend Overview",
      controls: [],
      registry: [
        "template-spend-overview"
      ],
    }
  ],
  registry: [
    "template-spend-overview"
  ],
  props: [
    {
      rows: [
        {
          name: "layout",
          type: "\"page\" | \"fill\"",
          default: "\"page\"",
          description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls."
        },
        {
          name: "embedded",
          type: "boolean",
          default: "false",
          description: "For a page shown inside another page: no second main or aside landmark."
        },
        {
          name: "labelPrefix",
          type: "string",
          description: "Prefixes the shell's landmark names so several previews on one page stay unique."
        },
        {
          name: "Data",
          type: "arrays in the file",
          description: "NAV, BURN_14, TOKENS_14 and CARDS at the top of the file. A fictional workspace in US dollars; replace it with yours."
        }
      ]
    }
  ],
  handles: [
    "Lays out a whole money page on the App Shell: a sidebar with run counts, a page header with Export, Share and Add budget, three KPI cards, tabs and a four-column board.",
    "Shows credits left as dither bars, tokens as small bars with their change against last month, and spend as one segmented bar split into model calls, tools and storage.",
    "Keeps the work in four columns: running jobs, things that need review, budget goals with progress toward a cap, and invoices that are paid, due or overdue.",
    "Filters the board by team and switches the credits chart between 7 and 14 days; the tabs show the columns that belong to each view, and Alerts gathers the cards that need attention.",
    "Lets you drag cards between columns, add one from a dashed row at the bottom, and move cards with the keyboard.",
    "Keeps every number and name as plain arrays at the top of the file for a fictional workspace, so you swap in your own data."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing moves; the dither bars ease in with the chart",
      timing: "none"
    },
    {
      state: "Team filter",
      moves: "Cards of other teams leave the board and the tab counts follow",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "The numbers and bars show their final values at once",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "app-shell",
      title: "App Shell",
      note: "The frame: sidebar with counts, topbar, breadcrumb and search."
    },
    {
      slug: "kanban-board",
      title: "Kanban Board",
      note: "The four columns. The add row can be dashed with its own label."
    },
    {
      slug: "dither-bar-chart",
      title: "Dither bar chart",
      note: "The credits card. Turn the axes off for a small chart in a card."
    }
  ],
  notes: [],
  whenToUse: [
    "A money page for a product that runs AI: credits left, tokens, spend against a budget, and who is over their cap.",
    "A board that puts running jobs, alerts, budget goals and invoices side by side for a small team."
  ],
  whenNotToUse: [
    "A first screen with agents and recent activity: use [App Dashboard](/docs/template-app-dashboard).",
    "The cost of one run in depth: use [Agent Ops Template](/docs/template-agent-ops)."
  ]
};

export default meta;
