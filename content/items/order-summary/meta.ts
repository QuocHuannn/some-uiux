import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "order-summary",
  title: "Order Summary",
  description: "What the person is about to pay for, beside the pay step: each line with its quantity and a second line, a promo code your server checks, the discount, the tax and the total due, with a note on what renews. Amounts are cents, so the total never drifts.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["The summary column of a checkout", "Reviewing a plan change before it is charged", "A cart before the person commits", "An invoice preview"],
  examples: [
    { title: "Order Summary", controls: ["Tax", "Added, Included, At payment", "Code"], registry: ["order-summary"] },
    { title: "Cart with photos, in euros", controls: [], registry: ["order-summary"] },
  ],
  registry: ["order-summary"],
  props: [
    {
      rows: [
        { name: "linesrequired", type: "{ id, name, detail?, amount, quantity?, image?, sku?, href? }[]", default: "required", description: "What is bought. amount is the price of one, in cents. image draws a 40px photo before the name (the other lines keep its column so names line up), sku follows the detail, href turns the name into a link." },
        { name: "currency / locale", type: "string", default: '"usd" / "en-US"', description: "How every amount is written (Intl.NumberFormat). Pass them from the server so the first render matches the browser." },
        { name: "promo / onPromoChange", type: "Promo | null / (promo) => void", description: "The applied code, controlled. Leave promo out and the summary keeps the code it applied itself." },
        { name: "onApplyPromo", type: "(code, signal) => Promise<Promo>", description: "Checks a code. Resolve with { code, label?, percentOff? | amountOff? }; throw an Error whose message says why to refuse it. The signal aborts when the field closes. Without it there is no code field." },
        { name: "tax", type: "{ label, rate?, amount?, inclusive? } | null", description: "A rate on the discounted subtotal, or a fixed amount your tax provider worked out. inclusive shows the tax inside the total instead of adding it." },
        { name: "taxNote", type: "ReactNode", default: '"Calculated at payment"', description: "Shown in the tax row when there is no tax line." },
        { name: "totalLabel / note", type: "string / ReactNode", default: '"Due today" / -', description: "The label of the total, and a line under it on what renews and when." },
        { name: "title / surface", type: "ReactNode | null / boolean", default: '"Order summary" / true', description: "The heading (null hides it) and whether it draws its own card; false when it sits inside another surface." },
        { name: "orderTotals / promoText / formatMoney", type: "function", description: "The pure helpers from checkout-utils: the subtotal, discount, tax and total in cents, a promo as \"30% off\", and an amount in cents as money." },
      ],
    },
  ],
  handles: [
    "Lists each line with its quantity, a second line and an optional photo, link and SKU, and adds them up in whole cents.",
    "Opens a promo code field from a quiet link, checks the code through your callback with an AbortSignal, and says why a code was refused.",
    "Shows an applied code as a chip with a remove button and its discount row, and never takes off more than the subtotal.",
    "Adds tax from a rate or a fixed amount, shows tax that is already included, or says it is worked out at payment.",
    "Ends on the total due with a line about what renews and when.",
  ],
  states: [
    { state: "First render", moves: "Nothing moves", timing: "none" },
    { state: "Add promo code", moves: "The code field folds open and takes focus", timing: "180ms, ease-out" },
    { state: "Checking a code", moves: "Apply shows a spinner", timing: "Until the promise settles" },
    { state: "Code refused", moves: "The reason appears under the field", timing: "none" },
    { state: "Reduced motion", moves: "The field opens at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "payment-form", title: "Payment Form", note: "The pay step beside it." },
    { slug: "receipt-card", title: "Receipt Card", note: "What the person sees once it is paid." },
    { slug: "input", title: "Input", note: "Installed with it. The code field." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The totals are a description list, so each amount is read with its label. Enter in the code field applies it; Escape closes the field and puts focus back on Add promo code. A refused code is announced (role alert) and focus stays in the field so it can be fixed. The remove button on the chip is named after the code: \"Remove SPRING30\".",
      ],
    },
  ],
  whenToUse: [
    "The lines, a promo code, the tax and the total beside a pay step or a plan change.",
    "A cart or an invoice preview before the person commits.",
  ],
  whenNotToUse: [
    "An agent asking a person to confirm a purchase in a chat: use [Order Card](/docs/order-card).",
    "Comparing plans: use [Pricing Plans](/docs/pricing-plans).",
  ],
};

export default meta;
