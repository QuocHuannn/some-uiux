import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "transfer-modal",
  title: "Transfer Modal",
  description: "Review one outgoing payment and send it: the amount, both accounts, the exchange rate and what arrives on the other side. Confirm stretches to the full width and runs through its status lines while the details soften behind a rising wash; when the money lands, a wave of light sweeps up into the sent view and the button draws a check on Done. A decline brings the review back with the reason in place.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["Pay a supplier", "Payout approval", "Wallet transfer", "Treasury tools"],
  examples: [{ title: "Transfer Modal", controls: ["Outcome", "Sent Declined"], registry: ["transfer-modal"] }],
  registry: ["transfer-modal"],
  props: [
    {
      rows: [
        { name: "open / onOpenChange", type: "boolean / (open) => void", description: "Controlled. Every open starts a fresh review, even after a send." },
        { name: "transfer", type: "Transfer", description: "{ amount (in cents), currency, from: { name, detail? }, to: { name, detail? }, rate?, recipientReceives?: { amount, currency } }. detail is a masked account or bank line under the name." },
        { name: "onConfirm", type: "(transfer) => Promise<void>", description: "Moves the money. Resolve once it has left; reject with an Error whose message the person should read. It is called once per Confirm, however fast the presses." },
        { name: "stageMs", type: "number", default: "1500", description: "How long each status line (sending, verifying) shows while the promise is pending. At least 600." },
        { name: "labels", type: "Partial<TransferModalLabels>", description: "Every string, for another language or tone. sentSubtitle is a function of the recipient's name." },
        { name: "fixed", type: "boolean", default: "true", description: "Cover the viewport (an app), or fill the nearest positioned parent (a framed demo)." },
        { name: "className", type: "string", description: "Class on the overlay." },
      ],
    },
  ],
  handles: [
    "Runs every press through one small state machine, so a double press or Enter while sending cannot send twice.",
    "Drops a late answer from a run that was closed, and starts clean when it opens again.",
    "Keeps the review on a decline with the error in place of the subtitle, so Confirm becomes a retry.",
    "Shows the from and to accounts with their masked lines, the rate and the amount received in its own currency.",
    "Traps Tab inside the card, starts on Cancel (the safe choice) and returns focus to where it came from.",
  ],
  states: [
    { state: "Open", moves: "The backdrop fades in and the card scales up from 96%", timing: "base" },
    { state: "Sending", moves: "Cancel slides out, Confirm stretches to full width, the details soften and a wash rises; status lines cross-fade", timing: "glide, then stageMs per line" },
    { state: "Sent", moves: "A wave of light sweeps up into the sent view, the card swells once and the check draws on Done", timing: "celebrate" },
    { state: "Declined", moves: "Confirm shrinks back to its place and Cancel returns; the reason replaces the subtitle", timing: "base" },
    { state: "Reduced motion", moves: "Each state appears at once; the wash shows still", timing: "none" },
  ],
  worksWith: [
    { slug: "payment-form", title: "Payment Form", note: "Collect a card before a charge; this modal confirms a transfer from an account." },
    { slug: "receipt-card", title: "Receipt Card", note: "A receipt to show after Done." },
    { slug: "two-step-button", title: "Two-step Button", note: "A lighter confirm for actions that move less." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a modal dialog named by its title and described by the subtitle (or the error). It is aria-busy while sending, and a polite live line reads each status, the sent message or the error.",
        "When the money lands, focus moves to Done so Enter finishes. While sending, focus waits on the card itself, since Cancel has gone. Escape closes in review and once sent, but not while the money is in flight; the close button always works.",
      ],
    },
  ],
  whenToUse: [
    "Confirming one payment out of an account, with the details a person checks before money moves.",
    "Any send that deserves a clear in-flight state and a moment of relief when it is done.",
  ],
  whenNotToUse: [
    "Taking a card payment at checkout: use [Payment Form](/docs/payment-form).",
    "Bulk payouts that need a table and per-row results.",
  ],
};

export default meta;
