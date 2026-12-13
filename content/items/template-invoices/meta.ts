import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-invoices",
  title: "Invoices",
  description: "The invoices ledger of an AI workspace: status tabs with counts, four money stats with sparklines, and a filterable table of every invoice, days late in red and due soon in amber, with a Calculate footer for sum, average and count per column.",
  section: "Templates",
  category: "Dashboards",
  usedFor: ["Invoice ledger", "Accounts receivable with days late", "Finance screen of a small company", "Table with per-column totals", "Part of the AI Workspace suite"],
  examples: [{ title: "Invoices", controls: [], registry: ["template-invoices"] }],
  registry: ["template-invoices"],
  props: [
    {
      rows: [
        { name: "defaultTab", type: "\"all\" | \"Draft\" | \"Sent\" | \"Overdue\" | \"Paid\" | \"Upcoming\"", default: "\"all\"", description: "The status tab to open on." },
        { name: "onAction", type: "(action: \"export\" | \"new\", rows) => void", description: "Export passes the rows of the tab." },
        { name: "installed", type: "Screen[]", default: "[\"invoices\"]", description: "Screens that exist in your app. The other sidebar rows are dimmed and marked not installed." },
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a preview inside another page: no second main landmark, and unique landmark names." },
        { name: "Data", type: "ai-workspace-data", description: "Larchmere Supply Co., a made-up company, dated to November 21, 2026. The invoices are worked out from its contracts. Every suite template reads them." },
      ],
    },
  ],
  handles: [
    "Filters by status with tabs that count the whole ledger: drafts, sent, overdue, paid and upcoming.",
    "Shows what is outstanding, what is overdue with the oldest, what was collected this month with the average days to pay, and the next 30 days.",
    "Lists every invoice with the customer, status, amount, issue and due dates, contract, paid date and method, filterable by customer, status, amount and method.",
    "Writes days late in red, darker past 60, and due soon in amber.",
    "Ends the table with a Calculate footer: each column picks sum, average, minimum, maximum, count or unique over the filtered rows.",
    "Opens Quick chat with the finance agent, who drafts a reminder for the oldest late invoice.",
  ],
  states: [
    { state: "First render", moves: "All invoices, newest first; Amount totals itself", timing: "none" },
    { state: "Tab or filter", moves: "The rows and the footer follow", timing: "none" },
    { state: "Pick an aggregate", moves: "The footer cell shows it with its name", timing: "none" },
  ],
  worksWith: [
    { slug: "data-table", title: "Data Table", note: "The ledger and its Calculate footer." },
    { slug: "template-revenue-dashboard", title: "Revenue Dashboard", note: "The same money as charts." },
    { slug: "template-ai-workspace", title: "AI Workspace", note: "All five screens together, linked." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: ["The Calculate footer is a row of menus, one per column, each named by its column; the value is read with its aggregate. Days late are words, not only red."],
    },
  ],
  whenToUse: ["Every invoice of a small company with who is late and totals per column.", "A finance screen where the agent chases late invoices for you."],
  whenNotToUse: ["Plans, payment methods and a customer's own invoices: use [Billing](/docs/template-billing)."],
};

export default meta;
