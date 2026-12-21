import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "voucher-drift",
  title: "Voucher Drift",
  description:
    "Coupon chips on a small order summary. Press one and the chip dissolves into a trail of coloured grains that drifts down to the total; as they land the total rolls to the lower price and the chip becomes an applied row with Remove. The grains and the chip tints come from the chart tokens, so the effect follows the theme, and amounts are cents so the total never drifts.",
  section: "Components",
  category: "Engagement",
  usedFor: [
    "A promotional checkout or booking page where applying a code should feel rewarding",
    "Offers on a gift or event page with two to four fixed codes",
    "A pricing moment in a campaign landing page",
  ],
  examples: [{ title: "Voucher Drift", controls: [], registry: ["voucher-drift"] }],
  registry: ["voucher-drift"],
  props: [
    {
      rows: [
        { name: "lines", type: "{ label, amount }[]", description: "Order lines. A number amount is cents and counts towards the subtotal; a string such as \"Free\" is shown as is in a quieter tone." },
        { name: "vouchers", type: "{ code, saving }[]", description: "The codes offered, saving in cents. One can be applied at a time." },
        { name: "applied / defaultApplied", type: "string | null", default: "null", description: "The applied code, controlled or uncontrolled." },
        { name: "onApply", type: "(voucher) => void", description: "Called once the grains have landed (at once under reduced motion). Validate on your server here and clear the code if it is refused." },
        { name: "onRemove", type: "(voucher) => void", description: "Called when Remove is pressed." },
        { name: "currency / locale", type: "string", default: '"USD" / "en-US"', description: "Money formatting through Intl.NumberFormat." },
        { name: "title", type: "string", default: '"Coupons"', description: "Heading above the chips." },
        { name: "announce", type: "boolean", default: "true", description: "Read applied and removed codes out politely. Turn off when many instances share a page." },
        { name: "className", type: "string", description: "Class of the card." },
      ],
    },
  ],
  handles: [
    "560 grains on one canvas over the card, drawn in a single rAF loop that ends after 1.12s; the canvas is resized per press to the card's size and device pixel ratio (capped at 2).",
    "Grain colours are read from --chart-1, -3, -4, -5 and -2 at the moment of the press, so a theme switch changes the next drift.",
    "A second press while grains fly is ignored, and the chips say so with aria-disabled instead of losing focus to disabled.",
    "Focus moves to Remove when the code lands, and back to the same chip when it is removed.",
    "One polite live region reads \"SPOKES12 applied. Total $101.00.\" and the removal, only after a press.",
    "The total rolls digit by digit with the kit Odometer; screen readers get the plain amount.",
  ],
  states: [
    { state: "Ready", moves: "Chips with a soft multi-token tint", timing: "static" },
    { state: "Drifting", moves: "Chip vanishes; grains travel left to right along a curve to the total", timing: "1120ms" },
    { state: "Applied", moves: "Applied row rises in; total rolls down", timing: "--su-dur; odometer 420ms" },
    { state: "Removed", moves: "Chips return; total rolls up", timing: "odometer 420ms" },
    { state: "Reduced motion", moves: "No grains; the code applies and the total changes at once", timing: "0ms" },
  ],
  worksWith: [
    { slug: "order-summary", title: "Order Summary", note: "The full checkout summary with a typed promo code and tax." },
    { slug: "checkout", title: "Checkout", note: "Place a drifting coupon card beside the pay step for a promotion." },
  ],
  notes: [
    {
      title: "Style",
      paragraphs: [
        "A celebratory effect for a promotional moment. In an everyday checkout, a typed promo code with a plain confirmation (Order Summary) is faster and calmer.",
      ],
    },
    {
      title: "Validation",
      paragraphs: [
        "The component only shows the saving you pass. Check the code on your server in onApply, and control applied to take it back if the server refuses it.",
      ],
    },
  ],
  whenToUse: ["Two to four known offers on a promotional order or booking card."],
  whenNotToUse: [
    "Dense data UI and back-office order screens: the effect delays the number people came to read.",
    "Codes the customer types: use Order Summary, which has a promo field and server check.",
    "Stacked discounts or percentage rules: this shows one fixed saving at a time.",
  ],
};

export default meta;
