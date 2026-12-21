import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "invoice-pleat",
  title: "Invoice Pleat",
  description:
    "A billing row that opens its invoice as paper. A small folded slip leaves the row, grows toward the middle of the screen and unfolds in 3D, top panel first and then the bottom, into a readable sheet with Download and Close; closing folds it back into the row it came from. The open sheet is a modal dialog with a focus trap, Escape and focus return, and reduced motion opens it flat at once.",
  section: "Components",
  category: "Data display",
  usedFor: [
    "Billing pages and member accounts that list past invoices or receipts",
    "Order histories where people want a quick look at one bill without leaving the list",
    "Expense tools that show the paper record behind a line item",
  ],
  examples: [{ title: "Invoice Pleat", controls: [], registry: ["invoice-pleat"] }],
  registry: ["invoice-pleat"],
  props: [
    {
      rows: [
        { name: "number", type: "string", default: "required", description: "Invoice number, on the sheet and in the dialog's name." },
        { name: "issuer", type: "string", default: "required", description: "Who issued it." },
        { name: "date", type: "string", default: "required", description: "Issue date as display text." },
        { name: "lines", type: "{ label, amount }[]", default: "required", description: "Line items, amounts as display text. Two to five fit the sheet best." },
        { name: "total", type: "string", default: "required", description: "The total, drawn in a hand stamp." },
        { name: "status", type: '"paid" | "due"', default: '"paid"', description: "Stamp colour and the total's label: Total paid in green, Total due in amber." },
        { name: "note", type: "string", default: "by status", description: "A short line at the foot of the sheet, such as payment terms." },
        { name: "downloadHref", type: "string", description: "A link to the file. Adds Download beside Close on the open sheet." },
        { name: "downloadName", type: "string", default: '"<number>.pdf"', description: "File name for the download." },
        { name: "children", type: "ReactNode", default: '"Invoice <number>"', description: "Content of the row button that opens it." },
        { name: "open", type: "boolean", description: "Open state (controlled)." },
        { name: "defaultOpen", type: "boolean", default: "false", description: "Open at first render (uncontrolled)." },
        { name: "onOpenChange", type: "(open: boolean) => void", description: "Called on open and on every way of closing." },
        { name: "className", type: "string", description: "Classes for the row button." },
      ],
    },
  ],
  handles: [
    "The sheet launches from the slip's measured place in the row and lands centred, so it reads as the same piece of paper; closing folds it back to wherever the row is now.",
    "One rAF loop writes the fold straight to the DOM (no React render per frame), with a capped time step; a close during the opening reverses from where the paper is.",
    "The folding panels are decorative copies; once the paper is flat they are swapped for one real sheet whose text can be read and selected.",
    "A modal dialog in a portal: focus goes to Close, Tab stays inside, Escape or a press on the dim backdrop closes, the page does not scroll behind it, and focus returns to the row after the paper has folded away.",
    "Only transform and opacity move. Reduced motion opens and closes the flat sheet at once.",
    "Paper tone is the card colour with a trace of warm chart colour, so it holds in light and dark.",
  ],
  states: [
    { state: "Open", moves: "The slip grows and travels to the centre, the top panel swings open, then the bottom; the backdrop dims; text fades in as the panels open", timing: "740ms" },
    { state: "Flat", moves: "Download and Close fade in under the sheet", timing: "180ms" },
    { state: "Close", moves: "The panels fold back and the slip returns to the row", timing: "480ms, easing out" },
    { state: "Reduced motion", moves: "The flat sheet appears and goes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "receipt-card", title: "Receipt Card", note: "The full receipt right after a payment." },
    { slug: "download-fold", title: "Download Fold", note: "Offer the invoice file with real progress." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The row is a button with aria-haspopup=\"dialog\" and aria-expanded. The open sheet is a modal dialog named \"Invoice <number> from <issuer>\"; its lines are plain text in reading order.",
        "Escape, Close and the backdrop all close it, and focus goes back to the row that opened it.",
      ],
    },
  ],
  whenToUse: ["A list of bills where opening one should feel light, like taking a slip out of a folder."],
  whenNotToUse: [
    "Long invoices with many lines or pages: link to the PDF or a full page.",
    "Editing an invoice: use [Invoice editor](/docs/template-invoice-editor).",
  ],
};

export default meta;
