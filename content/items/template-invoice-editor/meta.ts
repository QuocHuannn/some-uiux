import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-invoice-editor",
  title: "Invoice Editor",
  description:
    "Invoicing for a small business, on the App Shell. Invoices are grouped by where they stand today (drafts, late, waiting for payment, paid) with each group's total, and the clients in the sidebar show what they still owe. The middle pane is the invoice as the client will see it: while it is a draft you edit every line, quantity, price and the note right on the page, totals roll to their new value as you type, lines move by dragging their grip or with Alt and the arrow keys, and an autosave status follows your edits. Client, time to pay, VAT, ways to pay and late nudges live in a details panel. Drafts go out through a send dialog, sent invoices take a nudge or a recorded payment, paid ones copy into a new draft, and each of those can be undone.",
  section: "Templates",
  category: "Dashboards",
  usedFor: ["The billing area of a service business, studio or freelancer tool", "Writing a draft straight onto the printed layout, totals updating live", "Following invoices from draft to paid"],
  examples: [
    { title: "Invoice Editor", controls: [], registry: ["template-invoice-editor"] },
    { title: "A paid invoice", controls: [], registry: ["template-invoice-editor"] },
  ],
  registry: ["template-invoice-editor"],
  props: [
    {
      rows: [
        { name: "invoices", type: "EditorInvoice[]", default: "nine sample invoices", description: "{ id, number, client, status, issued, terms, vat, lines, notes, methods, reminders, activity, paidOn?, paidBy? }. status is draft, sent or paid (a sent invoice past issued + terms days counts as late). lines: { id, description, quantity, unitPrice }." },
        { name: "clients", type: "InvoiceClient[]", default: "six clients", description: "{ id, name, contact, email, address: [line1, line2] }." },
        { name: "business", type: "InvoiceBusiness", default: "Birchmoor Landscapes", description: "{ name, address, email, bank }: the sender printed on every invoice and signed under the send message." },
        { name: "today", type: "string", default: '"2026-12-17"', description: "The ISO day due dates are measured from. Pass the real date from your server." },
        { name: "defaultInvoice / defaultView", type: "string / InvoiceView", default: 'first draft / "all"', description: 'Where it opens. Views: "all", "draft", "late", "waiting", "paid" or "client:<id>".' },
        { name: "onSave", type: "(invoice) => void | Promise<void>", description: "Autosave: 700 ms after you stop editing a draft, as long as no line is missing its text; at once when the editor goes away before that. Throw to show Not saved." },
        { name: "onSend", type: "(invoice, { to, message, attachPdf, payLink }) => void | Promise<void>", description: "Runs from the send dialog. If it throws, the dialog stays up and shows what went wrong. Leave it out and a short stand-in wait takes its place, which the toast mentions." },
        { name: "onRecordPayment / onInvoicesChange", type: "(invoice) => void / (invoices) => void", description: "A payment recorded on an invoice; the whole list after every change." },
        { name: "layout", type: '"fill" | "page"', default: '"fill"', description: "fill: fills its parent, which needs a height, and each pane scrolls on its own. page: one viewport tall under a sticky topbar." },
        { name: "embedded / labelPrefix", type: "boolean / string", default: "false / -", description: "For a screen shown inside another page: no second main landmark, and unique navigation labels." },
      ],
    },
  ],
  handles: [
    "Works out each invoice's stage from today's date, groups the list by it with a total per group, and writes how many days are left or how late it is.",
    "Edits a draft in place: text fields for every line that look like the printed page until you hover or focus them, numbers that accept a comma or a point, and an amber hint on a line without a description.",
    "Rolls line amounts, the VAT line and the total to their new value instead of jumping.",
    "Moves a line by dragging its grip, by the grip's Up and Down keys, or with Alt + Up / Down from any field of the line; the move is announced and focus stays on the same field.",
    "Autosaves 700 ms after the last edit through onSave, and shows Saving…, Saved, Not saved or what is missing.",
    "Sends through a dialog with the address checked, a message, a PDF option and a card pay link when card is on; ⌘ or Ctrl + Enter sends.",
    "Offers Undo for sending, recording a payment, copying, deleting a draft and removing a line.",
    "Counts up the month's received money in the sidebar each time you mark an invoice paid.",
  ],
  states: [
    { state: "Type a quantity or price", moves: "The line amount and the totals count to their new value", timing: "~420ms" },
    { state: "Drag a line", moves: "It lifts with a shadow and the others make room as it passes their middle", timing: "none" },
    { state: "Record a payment", moves: "The month's received total counts up in the sidebar", timing: "900ms" },
    { state: "Open the send dialog", moves: "It fades up 4px; on a phone it rises as a sheet", timing: "180ms" },
    { state: "Reduced motion", moves: "Numbers change at once; the dialog only fades", timing: "0ms" },
  ],
  worksWith: [
    { slug: "app-shell", title: "App shell", note: "Installed with it. Stages and clients are its sidebar." },
    { slug: "segmented-control", title: "Segmented control", note: "Installed with it. Time to pay and the VAT rate." },
    { slug: "switch", title: "Switch", note: "Installed with it. Ways to pay and late nudges." },
    { slug: "dialog", title: "Dialog", note: "Installed with it. The send dialog." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "Outside text fields, press N for a fresh draft and / to search. Tab reaches the invoice list once; inside it the arrow keys, Home and End travel and open what they land on (on a phone they move focus and Enter opens; Escape goes back).",
        "On a draft, Tab walks through each line's grip, description, quantity, price and remove button. The grip moves its line with Up and Down; Alt + Up / Down does the same from any field of the line.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "Every field on the invoice has its own label naming the line (\u201cLine 2 unit price\u201d). Rows in the list are buttons with aria-current on the open invoice, grouped under their stage heading.",
        "Every stage colour comes with its word. Moves, sends, payments, nudges and autosave problems are read once from a polite live region; Undo sits in the toast.",
        "Focus never drops: removing a line moves it to the next line's remove button (or Add a line), deleting a draft moves it to the main action button of the invoice that opens next, and the send dialog returns it to the main action, which keeps its place as it turns from Send into Record payment.",
      ],
    },
  ],
  whenToUse: ["A service business, studio or freelancer that bills a handful of clients and wants to edit, send and chase invoices in one place."],
  whenNotToUse: ["A ledger of many invoices to filter and total: use [Invoices](/docs/template-invoices).", "A signed-in customer looking at what they pay you: use [Billing](/docs/template-billing)."],
};

export default meta;
