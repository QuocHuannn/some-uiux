import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "receipt-card",
  title: "Receipt Card",
  description: "The bill after a payment: the amount paid with a Paid mark, the receipt number, date and the card or method used, the lines with any discount, tax and total, and buttons to download the PDF or send the receipt again.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["After a checkout", "A row opened from billing history", "Order confirmation", "Email receipt preview"],
  examples: [{ title: "Receipt Card", controls: ["Promo", "Next step"], registry: ["receipt-card"] }],
  registry: ["receipt-card"],
  props: [
    {
      rows: [
        { name: "lines / promo / tax", type: "OrderLine[] / Promo | null / TaxLine | null", description: "The order as it was shown before paying, so the totals match. Amounts are in cents." },
        { name: "currency / locale", type: "string", default: "\"usd\" / \"en-US\"", description: "How the money is written." },
        { name: "result", type: "{ receiptNumber, paidAt, method }", description: "What the payment came back with. method is { brand, last4 } for a card or { label } for anything else." },
        { name: "timeZone / dateLocale", type: "string", default: "viewer's zone / \"en-GB\"", description: "How the paid-at time is printed. Pass a fixed zone such as \"UTC\" (or your customer's zone) whenever the receipt is rendered on a server or exported statically, so the server HTML and the browser show the same time; leave it out only for a receipt that renders in the browser alone." },
        { name: "merchant / title", type: "ReactNode", default: "— / \"Payment received\"", description: "Who sold it, and the line above the amount." },
        { name: "email / onEmail", type: "string / (email) => Promise<void>", description: "Where the receipt went, and a resend. Throw an Error to show why it failed." },
        { name: "downloadHref / onDownload", type: "string / () => void", description: "A PDF or hosted receipt link, or a callback when there is no link." },
        { name: "action / note", type: "ReactNode", description: "The next step at the bottom, and a line under the total such as the renewal date." },
      ],
    },
  ],
  handles: [
    "Opens with the amount paid and a Paid mark, then the receipt number, date and the card or method that paid.",
    "Adds up the lines with the same discount and tax rules as the order before payment, so the numbers match.",
    "Downloads a PDF from a link or your callback, and resends the receipt with a busy button, a Sent line or the reason it failed.",
    "Takes the next step (Open workspace) as a slot at the bottom.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves", timing: "none" },
    { state: "Sending", moves: "Email receipt spins", timing: "until onEmail settles" },
    { state: "Sent or failed", moves: "The line under the buttons says so", timing: "none" },
  ],
  worksWith: [
    { slug: "payment-form", title: "Payment Form", note: "The pay step before it." },
    { slug: "pixel-wave", title: "Pixel Wave", note: "A wave to carry the pay step into the receipt." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is an article named Receipt, and the details and totals are description lists.",
        "The network glyph is hidden from screen readers; the network and last four digits are read as text.",
        "The line under the buttons is a status region, so Sent and failures are announced.",
      ],
    },
  ],
  whenToUse: ["The paid state after a checkout, with download and resend.", "One receipt opened from billing history."],
  whenNotToUse: ["A list of past invoices.", "Scanning a paper receipt from a photo."],
};

export default meta;
