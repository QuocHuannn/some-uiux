import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-billing",
  title: "Billing",
  description: "The billing pages of a SaaS workspace on the App Shell: the current plan with Change plan (plans, monthly or yearly, seats, a proration summary) and Cancel or Resume, the next invoice, usage meters with a daily chart, cards on file with a checked card form, the billing contact, and invoices as a searchable table that opens each one as a printable page.",
  section: "Templates",
  category: "Admin apps",
  usedFor: [
    "Billing page of a SaaS app",
    "Plan, usage and invoices for a workspace",
    "Subscription settings with proration",
    "Invoice history with download and print",
    "Cards on file and billing address",
  ],
  examples: [
    {
      title: "Billing",
      controls: [],
      registry: ["template-billing"],
    },
  ],
  registry: ["template-billing"],
  props: [
    {
      rows: [
        {
          name: "layout",
          type: "\"page\" | \"fill\"",
          default: "\"page\"",
          description: "page: the window scrolls and the sidebar and topbar stick. fill: the page fills its parent and the main column scrolls.",
        },
        {
          name: "embedded",
          type: "boolean",
          default: "false",
          description: "For a page shown inside another page: no second main or aside landmark.",
        },
        {
          name: "labelPrefix",
          type: "string",
          description: "Prefixes the shell's landmark names so several previews on one page stay unique.",
        },
        {
          name: "className",
          type: "string",
          description: "Classes on the outer element.",
        },
        {
          name: "Data",
          type: "billing-data.tsx",
          description: "PLANS, SUBSCRIPTION, API_DAILY, CARDS, CONTACT and INVOICES, plus prorate() and the overage rule. A fictional workspace in US dollars, amounts in cents; replace them with your billing provider's data.",
        },
      ],
    },
  ],
  handles: [
    "Lays out three billing views on the App Shell: Overview, Invoices and Payment methods. The sidebar row, the breadcrumb and the header search switch between them, and focus moves to the new page's heading.",
    "Shows the current plan with its price, seats, period and renewal. Change plan opens a dialog with the plans, a monthly or yearly switch and a seat count, and shows the credit for unused time, the new charge and what is due today before you confirm. A plan too small for your storage is disabled and says why.",
    "Confirms a cancellation and keeps access until the end of the period, with Undo in the toast and a Resume button while the plan is canceling.",
    "Estimates the next invoice from the plan, API calls over the limit and any credit, with subtotal, sales tax and total.",
    "Meters seats, storage and API calls against the plan's limits, marks Near limit and Over limit in words as well as colour, and charts calls or storage per day with the days past the limit in red.",
    "Lists cards with Default, Expires soon and Expired badges; a card form checks the name, the number (length and checksum), the expiry and the security code, and makes the card the default if you ask. Removing a card has Undo.",
    "Edits the billing email and address with a save bar that tracks unsaved changes and points to the first field to fix.",
    "Lists invoices in a data table with search, a status filter, sorting, paging, a selection with CSV export, and a download per row. One invoice opens as a page with lines, subtotal, tax, total, who was billed and how it was paid; Download saves it as an HTML file, Print prints the invoice alone (Save as PDF from there), Email receipt confirms in a toast, and an open invoice can be paid.",
  ],
  states: [
    { state: "Over limit", moves: "The API calls meter turns red with an Over limit badge, the next invoice gets an overage line and the chart marks the days past the limit", timing: "none" },
    { state: "Canceling", moves: "The plan badge reads Canceling, Cancel becomes Resume, the next invoice drops the plan line and the sidebar shows when it ends", timing: "none" },
    { state: "Plan changed", moves: "Prices, limits and meters follow the new plan; a charge adds a paid invoice at the top of Invoices, a downgrade adds a credit to the next invoice", timing: "none" },
    { state: "No matching invoices", moves: "The table shows an empty state that suggests another search or clearing the filter", timing: "none" },
    { state: "Paying an invoice", moves: "The Pay button spins, then the invoice reads Paid and a toast confirms the card", timing: "0.8 s" },
    { state: "Reduced motion", moves: "Dialogs, sheets and toasts appear without sliding", timing: "none" },
  ],
  worksWith: [
    { slug: "app-shell", title: "App Shell", note: "The frame: sidebar, breadcrumb, search and the user menu." },
    { slug: "settings-billing", title: "Billing settings", note: "The same plan, usage and invoice data as one settings section; this template shares its helpers and save bar." },
    { slug: "data-table", title: "Data Table", note: "The invoice list: search, status filter, sorting, selection and paging." },
    { slug: "chart", title: "Chart", note: "Daily API calls and storage." },
  ],
  notes: [
    {
      title: "Card data",
      paragraphs: ["Card numbers never leave the page in this demo. In a real app, put your payment provider's hosted card field in the card dialog so card data never touches your servers."],
    },
    {
      title: "Download and print",
      paragraphs: ["Download saves an HTML file rather than a PDF, so the template needs no PDF library; Print with Save as PDF gives a PDF of the invoice alone."],
    },
    {
      title: "Dates and billing rules",
      paragraphs: [
        "Dates come from one fixed NOW in billing-data.tsx so the server and the browser render the same text.",
        "Usage runs by calendar month and is billed on the 1st; the plan line joins that invoice only when the plan renews the same day. Plan changes credit the unused part of the period.",
      ],
    },
  ],
  whenToUse: [
    "The billing area of a SaaS product: plan, usage against limits, the next charge, cards and invoices in one place.",
    "A starting point for a subscription page backed by a billing provider: swap the arrays for its API and keep the views.",
  ],
  whenNotToUse: [
    "One billing section inside a settings page: use [Billing settings](/docs/settings-billing).",
    "Spend on AI credits and budgets across teams: use [Spend Overview](/docs/template-spend-overview).",
  ],
};

export default meta;
