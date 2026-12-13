import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-ecommerce-admin",
  title: "E-commerce Admin",
  description: "A store admin on the App Shell with four working views: an overview of revenue, orders, average order value and conversion over a period switch, with top products, low stock and recent orders; an orders table with filters, bulk fulfilment and an order sheet that refunds with confirmation; products with a validated add and edit sheet and archive with Undo; and customers with their lifetime spend and orders.",
  section: "Templates",
  category: "Admin apps",
  usedFor: [
    "Online store admin",
    "Order management and fulfilment",
    "Product catalogue and stock",
    "Customer list with lifetime value",
    "Sales dashboard for a small shop"
  ],
  examples: [
    {
      title: "E-commerce Admin",
      controls: [],
      registry: [
        "template-ecommerce-admin"
      ],
    }
  ],
  registry: [
    "template-ecommerce-admin"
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
          name: "defaultView",
          type: "\"overview\" | \"orders\" | \"products\" | \"customers\"",
          default: "\"overview\"",
          description: "The view it opens on."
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
          type: "ecommerce-admin-data.tsx",
          description: "PRODUCTS and CUSTOMERS as arrays, and six months of ORDERS generated from a fixed seed (so server and browser agree). A fictional shop in US dollars; replace it with yours."
        }
      ]
    }
  ],
  handles: [
    "Lays out a whole store admin on the App Shell: Overview, Orders, Products and Customers in the sidebar, each a real view, with the breadcrumb following the view and search opening a command menu over views, actions, products, customers and order numbers.",
    "Computes every figure from the orders: revenue (refunds excluded), orders, average order value and conversion for 7, 30 or 90 days with the change against the previous period, a revenue or orders chart, the top products and the customers' lifetime spend. A refund moves them all at once.",
    "Lists orders in a data table with quick tabs (All, To ship, Unpaid, Refunded), payment, fulfilment, date and total filters, search, sorting, paging, and bulk Mark fulfilled and Export CSV.",
    "Opens an order in a sheet with its line items, totals, customer, shipping address and timeline. Mark paid and Mark fulfilled confirm inline with Undo; Refund asks for a reason and whether to restock, then closes the sheet and offers Undo in a toast.",
    "Shows products with a generated thumbnail, SKU, price, stock with Low and Out badges, units sold and status. Add product and Edit open one validated form (name, category, status, price, stock) that focuses the first problem; Restock from the overview opens it on the stock field; Archive and Restore can be undone.",
    "Ranks customers by lifetime spend with orders, last order and location, and opens each in a sheet with their stats and orders; an order there opens the order sheet."
  ],
  states: [
    {
      state: "First render",
      moves: "The KPI numbers roll in and the chart draws once",
      timing: "about 600 ms"
    },
    {
      state: "Period switch",
      moves: "The KPI numbers roll to the new values and the chart re-draws",
      timing: "about 400 ms"
    },
    {
      state: "Filtered to nothing",
      moves: "The table says no rows match and keeps the filters, so you can clear them",
      timing: "none"
    },
    {
      state: "Reduced motion",
      moves: "Numbers, charts and sheets show their final state at once",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "app-shell",
      title: "App Shell",
      note: "The frame: sidebar with the to-ship count, breadcrumb, search and user menu."
    },
    {
      slug: "data-table",
      title: "Data table",
      note: "Orders, products and customers: filter bar, selection with bulk actions, sorting and paging."
    },
    {
      slug: "chart",
      title: "Chart",
      note: "Revenue as an area and orders as bars, and the sparklines in the KPI cards."
    },
    {
      slug: "sheet",
      title: "Sheet",
      note: "Order, product and customer details; a bottom sheet on a phone."
    }
  ],
  notes: [
    {
      title: "Undo and sheets",
      paragraphs: [
        "Toasts sit under an open sheet's backdrop, so the actions that offer Undo in a toast (refund, archive, save) close the sheet first. Mark paid and Mark fulfilled keep the sheet open and show their Undo inside it."
      ]
    },
    {
      title: "Same render on server and browser",
      paragraphs: [
        "Dates are UTC and the demo's clock is fixed (Dec 4, 2026), and the orders come from a seeded generator, so the page renders the same on the server and in the browser."
      ]
    }
  ],
  whenToUse: [
    "An admin for a small online store: what sold, what to ship, what to restock and who buys.",
    "A starting point for any order, catalogue and customer back office."
  ],
  whenNotToUse: [
    "A first screen for a team that runs AI agents: use [App Dashboard](/docs/template-app-dashboard).",
    "Money of an AI product rather than a store: use [Spend Overview](/docs/template-spend-overview)."
  ]
};

export default meta;
