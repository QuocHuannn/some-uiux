import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-revenue-dashboard",
  title: "Revenue Dashboard",
  description: "The money screen of an AI workspace: four KPI cards with sparklines, collected against invoiced per month with a 3, 6 or 12 month range, contracts by status and open pipeline by source as donuts with a value legend, and the pipeline funnel with the share that moved on at each step.",
  section: "Templates",
  category: "Dashboards",
  usedFor: ["Founder's revenue dashboard", "ARR and collections overview", "Contracts and pipeline at a glance", "Weekly money review with an agent", "Part of the AI Workspace suite"],
  examples: [{ title: "Revenue Dashboard", controls: [], registry: ["template-revenue-dashboard"] }],
  registry: ["template-revenue-dashboard"],
  props: [
    {
      rows: [
        { name: "defaultRange", type: "\"3\" | \"6\" | \"12\"", default: "\"12\"", description: "Whole months in the collected against invoiced chart; the current month is left out so it never reads as a drop." },
        { name: "installed", type: "Screen[]", default: "[\"dashboard\"]", description: "Screens that exist in your app. The other sidebar rows are dimmed; renewals link to the customer's record when Customers is installed." },
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a preview inside another page: no second main landmark, and unique landmark names." },
        { name: "Data", type: "ai-workspace-data", description: "Larchmere Supply Co., a made-up company, dated to November 21, 2026. Every number is worked out from its contracts, invoices and leads, so it agrees with the customers and invoices screens." },
      ],
    },
  ],
  handles: [
    "Shows four KPI cards with sparklines: ARR from the live contracts, what came in last month, the open pipeline and what is owed, with the late part in red.",
    "Draws collected against invoiced per month for 3, 6 or 12 whole months.",
    "Shows contracts by status and the open pipeline by source as donuts with a legend of values and shares that toggles slices.",
    "Lists the pipeline funnel since January on one line per step with the share that moved on and the largest drop marked.",
    "Switches between Overview, Revenue, Renewals (the contracts that renew in 60 days) and Pipeline.",
    "Opens Quick chat with the finance agent on the screen's numbers.",
  ],
  states: [
    { state: "First render", moves: "The charts draw at their final values", timing: "none" },
    { state: "Range", moves: "The line chart shows 3, 6 or 12 months", timing: "none" },
    { state: "Legend click", moves: "The slice hides and the rest reflow", timing: "the chart's own" },
  ],
  worksWith: [
    { slug: "chart", title: "Chart", note: "The line and the donuts with legend values." },
    { slug: "funnel-chart", title: "Funnel Chart", note: "The pipeline steps." },
    { slug: "live-metrics", title: "Live Metrics", note: "The KPI cards and card shells." },
    { slug: "template-ai-workspace", title: "AI Workspace", note: "All five screens together, linked." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The charts are figures with a name and a data table for screen readers. The donut legends are buttons that show or hide a slice, with the value and share as text. The funnel is an ordered list of named progress bars.",
      ],
    },
  ],
  whenToUse: ["The money screen of a small B2B company: ARR, what came in, what is owed, contracts and the pipeline.", "A founder's weekly look at revenue with an agent to ask about it."],
  whenNotToUse: ["Credits and spend of an AI product: use [Spend Overview](/docs/template-spend-overview).", "Every invoice line by line: use [Invoices](/docs/template-invoices)."],
};

export default meta;
