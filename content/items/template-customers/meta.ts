import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-customers",
  title: "Customers",
  description: "Customers and leads for an AI workspace on the App Shell: a stat strip, a filterable table of companies with an ARR total, a Leads tab, and the customer record with open invoices, the activity timeline and company details the agent fills in.",
  section: "Templates",
  category: "CRM apps",
  usedFor: ["Customer list with a record page", "Leads table with scores", "CRM inside an AI workspace", "Company details an agent proposes", "Part of the AI Workspace suite"],
  examples: [{ title: "Customers", controls: [], registry: ["template-customers"] }],
  registry: ["template-customers"],
  props: [
    {
      rows: [
        { name: "defaultView", type: "\"customers\" | \"leads\" | \"record\"", default: "\"customers\"", description: "The screen to open on." },
        { name: "defaultCustomer", type: "string", default: "\"kestrel-freight\"", description: "With the record: the customer it shows." },
        { name: "onEnrich", type: "(customerId, signal) => Promise<EnrichmentField[]>", description: "Asks your agent for the company's details. Without it the panel proposes details from the dataset after a moment." },
        { name: "onAddNote", type: "(customerId, text) => void | Promise", description: "A note was added on the timeline. Reject to keep the text and show an error." },
        { name: "installed", type: "Screen[]", default: "[\"customers\"]", description: "Screens that exist in your app. Open invoices link to Invoices when it is installed." },
        { name: "layout", type: "\"page\" | \"fill\"", default: "\"page\"", description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a preview inside another page: no second main landmark, and unique landmark names." },
        { name: "Data", type: "ai-workspace-data", description: "Larchmere Supply Co., a made-up company, dated to November 21, 2026: 14 customers, their contracts and invoices, 8 leads. Every suite template reads it." },
      ],
    },
  ],
  handles: [
    "Shows four stats over a Data Table of companies with owner, location, employees, ARR, stage and tags, filters by owner and stage, and an ARR total in the footer.",
    "Switches to the open leads on a Leads tab, with stage, source, value and score and their totals.",
    "Opens a company's record from its row: Record Header with the ARR, contract, renewal and contact as facts.",
    "Lists the company's open invoices with the days late, from the same invoices as the invoices screen.",
    "Puts the activity in Record Timeline (add a note) and the company details the agent proposes in Enrichment Panel.",
    "Opens Quick chat with the sales agent, with the list or the record as context.",
  ],
  states: [
    { state: "First render", moves: "The table at its first sort; nothing moves", timing: "none" },
    { state: "Open a record", moves: "The record replaces the list; All customers goes back", timing: "none" },
    { state: "Find details", moves: "The panel works, then lists the proposals to accept", timing: "~1.2s" },
  ],
  worksWith: [
    { slug: "data-table", title: "Data Table", note: "The list with filters and a footer total." },
    { slug: "record-header", title: "Record Header", note: "The record's name, stage, owner and facts." },
    { slug: "record-timeline", title: "Record Timeline", note: "The activity with a note field." },
    { slug: "enrichment-panel", title: "Enrichment Panel", note: "The details the agent proposes." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A table row opens the record on click; the company name in the row is the record's name in its header. The record reuses the CRM parts, with their own keyboard handling and live regions.",
      ],
    },
  ],
  whenToUse: ["Companies and leads in an AI workspace, with a record that shows invoices, activity and details the agent fills in.", "A customer list that shares its data with the invoices and dashboard screens."],
  whenNotToUse: ["A full CRM with pipeline boards and email: use [CRM](/docs/template-crm)."],
};

export default meta;
