import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-finance-overview",
  title: "Finance Overview",
  description: "A money dashboard on the App Shell for a person or a small studio: accounts with balances and saving goals in the sidebar, the total balance as a row of dots over 30 or 90 days, what is left of the budget, bills and fixed costs you can mark paid, daily spend and spend by category as a solid donut.",
  section: "Templates",
  category: "Dashboards",
  usedFor: ["Personal finance dashboard", "Small studio money overview", "Budgeting app home screen", "Bills and fixed costs board", "Bookkeeping first screen"],
  examples: [{ title: "Finance Overview", controls: [], registry: ["template-finance-overview"] }],
  registry: ["template-finance-overview"],
  props: [
    {
      rows: [
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls." },
        { name: "embedded", type: "boolean", default: "false", description: "For a page shown inside another page: no second main or aside landmark." },
        { name: "labelPrefix", type: "string", description: "Prefixes the shell's landmark names so several previews on one page stay unique." },
        { name: "className", type: "string", description: "On the outer box, for example a height with layout fill." },
        { name: "Data", type: "arrays in the file", description: "BALANCE_90, SPEND_30, CATEGORIES, BUDGET_PARTS, BILLS, ACCOUNTS, GOALS, NAV and GROUPS at the top of the file. A fictional studio in US dollars, dated to November 29, 2026; replace it with yours." },
      ],
    },
  ],
  handles: [
    "Lays out a whole money page on the App Shell: a sidebar with the main nav, accounts with their balances on tinted tiles and saving goals under caps group labels, and the month's budget at the foot.",
    "Draws the total balance as one row of dots over 30 or 90 days, with the last 14 days in the accent; the labels under the chart are the first day shown and today, and the change follows the range.",
    "Shows what is left of the month's budget, the next bill, and the budget split into fixed, everyday and studio costs as a segmented bar.",
    "Puts bills and fixed costs on status cards (Paid, Overdue, Due soon, Scheduled) for this month or the next 30 days; an open bill can be marked paid, and focus stays on its card.",
    "Shows daily spend as dot bars with the busiest day highlighted, and spend by category as a solid donut with the total in the middle and a legend of names, shares and amounts.",
    "Keeps every number and name as plain arrays at the top of the file, so you swap in your own data.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves; the charts draw at their final values", timing: "none" },
    { state: "Balance range", moves: "The dots, the change and the first date follow the range", timing: "none" },
    { state: "Mark paid", moves: "The card turns Paid and says Paid today; a screen reader hears it", timing: "none" },
    { state: "Next 30 days, all paid", moves: "A dashed note says nothing is left to pay", timing: "none" },
  ],
  worksWith: [
    { slug: "app-shell", title: "App Shell", note: "The frame: caps group labels, account tiles with balances, a footer for the budget." },
    { slug: "dither-bar-chart", title: "Dither Bar Chart", note: "The balance trail and the daily spend, both with fill set to dots." },
    { slug: "chart", title: "Chart", note: "The solid donut for spend by category." },
    { slug: "live-metrics", title: "Live Metrics", note: "The card shells with a title, controls and a menu." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The charts are figures with a name and a data table for screen readers; the dot bars take the arrow keys. The balance range and the bills period are segmented controls with their own names.",
        "Mark paid names its bill. When it is pressed, focus moves to the bill's card and a polite live region says the bill is marked paid. The category legend lists the names, shares and amounts as text, so nothing depends on colour.",
      ],
    },
  ],
  whenToUse: ["A money dashboard for a person or a small studio: the balance across accounts, what is left of the month's budget, the bills still due and where the money went.", "A first screen for a budgeting or bookkeeping app, with accounts and saving goals in the sidebar."],
  whenNotToUse: ["Spending, receipts and budgets on a phone: use [Expense App](/docs/template-expense-app).", "Credits and spend of an AI product: use [Spend Overview](/docs/template-spend-overview)."],
};

export default meta;
