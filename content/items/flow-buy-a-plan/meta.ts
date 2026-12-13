import type { ItemMeta } from "@/content/types";
import type { FlowSpec } from "@/app/flows/_lib/spec";

const meta: ItemMeta = {
  slug: "flow-buy-a-plan",
  title: "Buy a plan flow",
  description: "Compare the plans, pay for one with a card, and keep the receipt that forms out of the payment. Steps: Plans, Pay, Receipt.",
  section: "Flows",
  category: "Account flows",
  usedFor: ["First purchase from a free plan", "In-app checkout for a SaaS plan", "Promo codes at checkout", "Declined cards without losing the form", "A receipt to download or email"],
  examples: [
    { title: "Plans", controls: ["Restart"], registry: ["flow-buy-a-plan"] },
    { title: "Pay", controls: ["Restart"], registry: ["flow-buy-a-plan"] },
    { title: "Receipt", controls: ["Restart"], registry: ["flow-buy-a-plan"] },
  ],
  registry: ["flow-buy-a-plan", "pricing-plans", "order-summary", "payment-form", "receipt-card"],
  props: [
    {
      title: "BuyAPlanFlow",
      rows: [
        { name: "plans", type: "PricingPlan[]", description: "The plans to compare. Each plan's cta.label reads as the choice, e.g. \"Choose Team\"." },
        { name: "currentPlanId", type: "string", description: "The plan the account is on, if any: marked \"Your current plan\" and it cannot be chosen." },
        { name: "billingOptions", type: "BillingOption[]", description: "Monthly, yearly: a switch over the plans. Prices keyed by these values follow it." },
        { name: "billingCycle / defaultBillingCycle / onBillingCycleChange", type: "string", default: "the first option", description: "The cycle on show, controlled or not. orderFor and onPay get it." },
        { name: "orderFor", type: "(planId, cycle?) => PlanOrder", description: "Prices the chosen plan for the cycle: { lines, tax?, note? } in cents." },
        { name: "currency / locale", type: "string", default: "\"usd\"", description: "How the amounts read." },
        { name: "wallets", type: "ReactNode", description: "Wallet or saved-method buttons above the card fields." },
        { name: "onApplyPromo", type: "(code, signal) => Promise<Promo>", description: "Checks a promo code; throw an Error with the reason to refuse it. Without it there is no code field." },
        { name: "onPay", type: "(draft, totals, { planId, cycle }) => Promise<PaymentResult>", description: "Pays. Resolve with the receipt number, time and method; throw a decline code or a message to keep the form with the reason." },
        { name: "defaultDraft", type: "Partial<CardDraft>", description: "The form's first values, e.g. the signed-in email." },
        { name: "askPostal", type: "boolean", default: "false", description: "Ask for a postal code." },
        { name: "merchant", type: "ReactNode", description: "Who is selling, at the top of the receipt." },
        { name: "onEmailReceipt", type: "(email) => Promise<void>", description: "Sends the receipt again; throw an Error to show why it failed." },
        { name: "onDownloadReceipt", type: "() => void", description: "Download PDF on the receipt." },
        { name: "receiptAction", type: "ReactNode", description: "The next step under the receipt, e.g. Open workspace." },
        { name: "defaultPlanId / defaultResult", type: "string / PaymentResult", description: "Open on a plan's checkout, or on a receipt after a redirect back from the provider." },
        { name: "stage / defaultStage / onStageChange", type: "\"plans\" | \"pay\" | \"receipt\"", default: "\"plans\"", description: "Controlled or uncontrolled stage. Leave `stage` out and the flow keeps its own." },
        { name: "className", type: "string", description: "Classes on the flow's column." },
      ],
    },
  ],
  handles: [],
  states: [
    { state: "Plans", moves: "The current plan is marked and cannot be chosen; the cycle switch reprices the cards; choosing a plan opens its checkout.", timing: "until a plan is chosen" },
    { state: "Pay", moves: "The order summary (lines, promo code, tax, total and renewal) beside the card form; on a phone the summary folds behind a bar with the total.", timing: "until Pay" },
    { state: "Paying", moves: "The button spins and the form holds; a decline comes back on the form with its reason and the fields kept.", timing: "while onPay runs" },
    { state: "Receipt", moves: "The receipt forms from the payment: amount, number, date and card, the same lines and tax, Download PDF and Email receipt.", timing: "after onPay resolves" },
  ],
  worksWith: [
    { slug: "pricing-plans", title: "Pricing Plans", note: "The plans to compare, priced for the cycle on show." },
    { slug: "order-summary", title: "Order Summary", note: "The lines, promo code, tax and total beside the card form." },
    { slug: "payment-form", title: "Payment Form", note: "The checked card form with declines in words." },
    { slug: "receipt-card", title: "Receipt Card", note: "The receipt that forms out of the payment." },
  ],
  notes: [
    {
      title: "Wiring",
      paragraphs: [
        "Install it with its blocks: `npx shadcn@latest add https://someuiux.ventrarocket.vn/r/flow-buy-a-plan.json`. The flow file is yours to edit; it only moves between the blocks, keeps the order's promo and the form, and runs the checkout steps.",
        "Price a plan in `orderFor` (the same numbers your server charges). Send the card to your payment provider's tokeniser from `onPay`, never to your own server, and resolve with the receipt; throw `{ code: \"card_declined\" }` or a message to keep the form. Connect `onApplyPromo`, `onEmailReceipt` and `onDownloadReceipt` to the same provider.",
      ],
    },
  ],
  whenToUse: ["Someone on a free plan buys a paid one inside the product, by card, in one sitting."],
  whenNotToUse: ["The account already pays and moves up a plan: use the Upgrade a plan flow.", "A hosted checkout page from your provider: link to it instead."],
};

export default meta;

export const flow: FlowSpec = {
  order: 15,
  domain: "account",
  blocks: ["pricing-plans", "order-summary", "payment-form", "receipt-card"],
  states: ["ready", "loading", "done"],
  phone: true,
  steps: [
    { id: "plans", label: "Plans", hint: "Pick one", caption: "The current plan is marked and cannot be chosen; choosing another opens the checkout for it, priced for the cycle on show.", state: "ready", data: ["plans", "currentPlanId?", "billingOptions?"], callbacks: ["orderFor(planId, cycle)"] },
    { id: "pay", label: "Pay", hint: "Card and total", caption: "The order with its promo code, tax and renewal beside the card form; Pay spins while the payment runs and a decline comes back on the form.", state: "ready", data: ["order", "wallets?"], callbacks: ["onApplyPromo(code, signal)", "onPay(draft, totals)"] },
    { id: "receipt", label: "Receipt", hint: "Paid", caption: "The receipt formed out of the payment: amount, number, date and card, the same lines, and Download PDF or Email receipt.", state: "done", data: ["result"], callbacks: ["onEmailReceipt(email)", "onDownloadReceipt()"] },
  ],
};
