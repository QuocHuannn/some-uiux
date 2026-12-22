import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-expense-app",
  title: "Expense App",
  description: "A spending app built from the six expense blocks on the App Shell. Home puts the month against the budget with today's pace, the insight that matters most and recent activity; then Activity, Budgets, Insights with a cited Ask, Subscriptions, a trip report to approve and Scan a receipt. A sidebar on a desktop, a bottom tab bar with a scan button on a phone.",
  section: "Templates",
  category: "Dashboards",
  usedFor: ["A spending app for a person or a small team", "Monthly budget with today's pace", "Receipt scanning and trip reports to approve", "A phone-first finance app with a bottom tab bar"],
  examples: [
    {
      title: "Expense App",
      controls: [],
      registry: [
        "template-expense-app"
      ],
    }
  ],
  registry: [
    "template-expense-app"
  ],
  props: [
    {
      rows: [
        {
          name: "layout",
          type: "\"page\" | \"fill\"",
          default: "\"page\"",
          description: "page: the window scrolls and the sidebar sticks. fill: the app fills its parent and the main column scrolls."
        },
        {
          name: "embedded / labelPrefix",
          type: "boolean / string",
          default: "false / -",
          description: "For an app shown inside another page: no second main landmark, and unique navigation labels."
        },
        {
          name: "defaultView",
          type: "\"spend\" | \"activity\" | \"budgets\" | \"insights\" | \"subscriptions\" | \"reports\" | \"scan\"",
          default: "\"spend\"",
          description: "The screen it opens on."
        },
        {
          name: "Data",
          type: "expense-app-data.tsx",
          description: "TRANSACTIONS, BUDGET, SUBSCRIPTIONS, REPORT, INSIGHTS and the demo read and ask functions. A fictional studio in US dollars with one lunch in dong; replace it with yours."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [
    "A spending app for a person or a small team: the month against the budget, activity, insights with Ask, subscriptions, reports to approve and receipt scanning.",
    "A phone-first product where a bottom tab bar and sheets matter as much as the desktop sidebar."
  ],
  whenNotToUse: [
    "A money page for an AI product's runs and credits: use [Spend Overview](/docs/template-spend-overview).",
    "Just the budget: use [Category Budget](/docs/category-budget)."
  ]
};

export default meta;
