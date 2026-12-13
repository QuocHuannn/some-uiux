import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "order-card",
  title: "Order Card",
  description: "An order an agent puts together in its reply, for the person to confirm before anything is bought: each line with its quantity and price, then discount, shipping, tax and the total in the order's currency. Place order and Not now send the decision, a slow or declined payment is shown, and the order stays as the receipt.",
  section: "Blocks",
  category: "Answer cards",
  usedFor: ["A purchase a shopping agent prepared", "A reorder, a booking or a renewal to confirm", "A quote before an agent pays", "The receipt of an order in a past turn"],
  examples: [
    { title: "Order Card", controls: ["Send", "At once, Slow, Fails", "Card", "Open, Disabled"], registry: ["order-card"] },
    { title: "Placed, in euros", controls: [], registry: ["order-card"] },
  ],
  registry: ["order-card"],
  props: [
    {
      rows: [
        { name: "itemsrequired", type: "OrderLine[]", default: "required", description: "{ id, name, description?, quantity?, unitPrice, image?, imageAlt? }. A line without a picture, or whose picture fails to load, shows its initials." },
        { name: "currency / locale", type: "string", default: '"USD" / "en-US"', description: "Every amount goes through Intl.NumberFormat with these. Pass the reader's locale: the card does not guess it, because the server and the browser can disagree and break hydration." },
        { name: "subtotal / total", type: "number", description: "Computed from the lines and adjustments when left out." },
        { name: "discount / shipping / tax", type: "{ label, amount }", description: "Rows under the subtotal. A discount is written as a positive amount and shown with a minus; shipping of 0 reads Free." },
        { name: "title / description / note", type: "ReactNode", default: '"Order summary"', description: "The heading, a line under it, and a line under the total (delivery, payment)." },
        { name: "maxVisibleItems", type: "number", default: "4", description: "Lines shown before Show n more. The receipt shows them all." },
        { name: "submitted / defaultSubmitted", type: "boolean", description: "The order was placed: the lines and totals stay, with the receipt line under them." },
        { name: "onSubmit", type: "() => void | Promise<unknown>", description: "Places the order. A promise keeps the button busy and Not now off; a rejection (a declined card) keeps the card open with the reason." },
        { name: "cancelled / defaultCancelled / onCancel", type: "boolean / boolean / () => void | Promise<unknown>", description: "Not now shows only with onCancel. Turned down, the card says Not ordered." },
        { name: "submitLabel / cancelLabel", type: "string", default: '"Place order" / "Not now"', description: "Button labels." },
        { name: "submittedLabel / cancelledLabel / orderId", type: "string", default: '"Order placed" / "Not ordered"', description: "The receipt line; the order id follows it (\"Order placed, #4821\")." },
        { name: "disabled / disabledNote", type: "boolean / ReactNode", default: 'false / "This order can no longer be placed"', description: "Read only, without buttons." },
        { name: "orderTotals", type: "function", description: "The subtotal and total the card computes, for your own checks." },
      ],
    },
  ],
  handles: [
    "Formats every amount for the given locale and the order's currency, with tabular figures so the columns line up.",
    "Computes the subtotal and total when the agent leaves them out, and writes free shipping and the discount the way people read them.",
    "Shows the first lines and a Show n more button for long orders, and a monogram where a picture is missing or broken.",
    "Shows a slow payment on Place order, turns Not now off meanwhile, and keeps the card open with the reason when it is declined.",
    "Keeps the order as the receipt, with Order placed and its id, or Not ordered, read once by a polite live region.",
  ],
  states: [
    { state: "Show more", moves: "The rest of the lines appear", timing: "Instant" },
    { state: "Placing", moves: "Place order shows a spinner, Not now turns off", timing: "Until the promise settles" },
    { state: "Placed or not ordered", moves: "Buttons give way to the receipt line", timing: "Instant" },
    { state: "Reduced motion", moves: "Nothing moves; the sweep is hidden", timing: "0ms" },
  ],
  worksWith: [
    { slug: "item-carousel", title: "Item Carousel", note: "Where the person picked the products first." },
    { slug: "approval-prompt", title: "Approval Prompt", note: "For actions other than buying that need a yes." },
    { slug: "gen-ui-frame", title: "Gen UI frame", note: "Register it as a type so an agent can stream it in a spec." },
  ],
  notes: [],
  whenToUse: [
    "An agent is about to spend money and the person must see exactly what and how much first.",
    "A past turn should keep the receipt of what was ordered.",
  ],
  whenNotToUse: [
    "A checkout page's summary beside the pay step, with a promo code field: use [Order Summary](/docs/order-summary); this card only confirms in a chat.",
    "Browsing products before choosing: use [Item Carousel](/docs/item-carousel).",
  ],
};

export default meta;
