import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "cancel-flow",
  title: "Cancel Flow",
  description: "A cancellation that tries to keep the customer without trapping them: a short reason survey, an offer that fits the reason (a pause, a discount or a smaller plan), a plain list of what stops and when, and a confirmation with an undo window. Every step keeps a one-press way out.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["Cancel button of a subscription page", "Retention offers by cancel reason", "Pausing a subscription", "Ending a past-due plan"],
  examples: [
    {
      title: "Cancel flow",
      controls: ["Result", "Succeeds Fails", "Payment", "Current Past due", "Plan", "Reset"],
      registry: ["cancel-flow"],
    },
  ],
  registry: ["cancel-flow"],
  props: [
    {
      rows: [
        { name: "open / onOpenChange", type: "boolean / (open) => void", description: "Controlled. The flow starts over at the survey each time it opens; it cannot close while a step is saving." },
        { name: "plan", type: "{ name: string; amount: number; interval: \"month\" | \"year\" }", description: "The plan being canceled; amount in cents per charge prices the discount offer." },
        { name: "periodEnd", type: "string (ISO)", description: "When the paid period ends: access lasts until then and a pause starts then." },
        { name: "losses", type: "{ label: string; detail?: string }[]", description: "What stops when the plan ends, in the customer's terms: seats, scheduled agents, tokens, history." },
        { name: "reasons", type: "CancelReason[]", default: "CANCEL_REASONS", description: "{ id, label } for the survey. The default has seven, from price to setup effort." },
        {
          name: "offers",
          type: "Partial<Record<reasonId, CancelOffer>>",
          description: "The offer a reason leads to: { kind: \"pause\", months: number[] }, { kind: \"discount\", percentOff, charges } or { kind: \"downgrade\", plan, amount, keeps }, each with an optional title and description. A reason without an offer goes straight to the summary.",
        },
        { name: "pastDue", type: "boolean", default: "false", description: "The last payment failed: the summary warns that canceling ends the plan today and stops retrying the card, and the button reads Cancel now." },
        { name: "onAcceptOffer", type: "(offer, { reason, comment, months? }) => Promise<{ ok: true } | { ok: false; error }>", description: "The offer was taken. An error keeps the offer on screen with the reason." },
        { name: "onCancel", type: "({ reason, comment, immediately }) => Promise<CancelResult>", description: "Cancel confirmed. immediately is true for a past-due plan." },
        { name: "onUndo / undoSeconds", type: "() => Promise<CancelResult> / number", default: "— / 10", description: "Undo on the confirmation for that many seconds (paused while the tab is hidden). 0 hides it." },
        { name: "currency / locale", type: "string", default: "\"USD\" / \"en-US\"", description: "Prices and dates." },
        { name: "Helpers", type: "functions", description: "offerCopy, addMonths, cancelDate and cancelMoney are exported so emails and your server say the same thing." },
      ],
    },
  ],
  handles: [
    "Asks why first, with an optional comment, and points to the reason list if Continue is pressed without one.",
    "Shows the offer that fits the reason: pause for one, two or three months with the date it comes back, a discount with the new price for a set number of charges, or a smaller plan with what it keeps.",
    "Lists what stops and when, in the customer's own terms, and says that nothing is deleted and everything works until the end of the period.",
    "Handles a past-due plan: canceling ends it today and stops retrying the card, said up front.",
    "Confirms the result and leaves Undo on screen for a few seconds, counting down.",
    "Keeps a way out on every step: Keep plan, Back, No thanks, Done; Escape and the backdrop close it too.",
  ],
  states: [
    { state: "Survey", moves: "Step 1 of 2 or 3, depending on whether the reason has an offer", timing: "none" },
    { state: "Saving", moves: "The pressed button spins and the others wait; the dialog cannot close", timing: "none" },
    { state: "Failed", moves: "A red alert in the step with the reason; the step stays", timing: "none" },
    { state: "Canceled", moves: "Undo with a seconds count beside Done; it disappears when the window ends and focus moves to Done", timing: "10 s" },
    { state: "Offer taken", moves: "A confirmation with the pause dates or the discount, the check pops in", timing: "280ms ease out" },
    { state: "Reduced motion", moves: "The dialog fades without sliding and the check appears without the pop", timing: "none" },
  ],
  worksWith: [
    { slug: "template-billing", title: "Billing", note: "Its plan card's Cancel can open this flow instead of the simple confirm." },
    { slug: "upgrade-gate", title: "Upgrade Gate", note: "The opposite moment: moving up a plan." },
    { slug: "checkout", title: "Checkout", note: "Where a customer who left comes back." },
  ],
  notes: [
    {
      title: "Fair retention",
      paragraphs: [
        "The flow offers one alternative, once, and never hides the cancel button: No thanks, cancel sits beside the offer. Keep it that way; a flow that makes canceling hard costs trust and, in some places, breaks consumer law.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "One native modal dialog with a step count read out on every change. Focus lands on the first control of each step: the reason list, the offer's main button, Keep plan on the summary (the safe choice) and Done after canceling. The reasons are a radio group with arrow keys; Undo is named \"Undo the cancellation\" and its countdown is hidden from screen readers so it does not chatter.",
      ],
    },
  ],
  whenToUse: [
    "A self-serve subscription where people cancel from the app, and you want to learn why and offer one fair alternative.",
    "A plan with a period end, so canceling keeps access until then.",
  ],
  whenNotToUse: [
    "A plain confirm for a free or trial plan: use the Cancel dialog in [Billing](/docs/template-billing).",
    "Deleting the account and its data: use a dedicated delete-account confirmation.",
  ],
};

export default meta;
