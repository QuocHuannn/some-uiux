import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "payment-flow",
  title: "Payment Flow",
  description:
    "A worked example of what happens between a shopper pressing Pay and the money landing with the seller. Four cards sit in a row (customer, gateway, card network, issuer) above a rail. The amount rides that rail one stop at a time while each card's status line says what it is doing, the answer runs back to checkout in another colour, and the header counts the authorisation time. A second, dashed rail then carries the money the other way at settlement: it passes the network, stops at the gateway where the fee comes off and the figure changes, and drops into the merchant account, whose balance counts up. A declined outcome turns the answer red and leaves the second rail empty. Six steps can be played, paused or jumped to.",
  section: "Blocks",
  category: "Illustrations",
  usedFor: ["Payments landing pages", "Docs on authorisation and settlement", "Explaining where fees come from", "Why payouts arrive later than approvals"],
  examples: [
    { title: "Payment Flow", controls: ["Outcome", "Authorised Declined", "Repeat", "Start over after the last step"], registry: ["payment-flow", "segmented-control", "switch"] },
    { title: "Yearly renewal", controls: [], registry: ["payment-flow"] },
    { title: "Edge cases", controls: ["Case", "Held, no autoplay Long labels No controls, 2×"], registry: ["payment-flow", "segmented-control"] },
  ],
  registry: ["payment-flow"],
  props: [
    {
      rows: [
        { name: "amount / fee / balance", type: "number", default: "18.40 / 0.53 / 2316.75", description: "The charge, what the gateway keeps, and the merchant balance before this payout. The payout is amount minus fee." },
        { name: "currency / locale", type: "string", default: '"EUR" / "en-IE"', description: "Every figure is formatted with Intl.NumberFormat. Keep the locale fixed so server and browser print the same text." },
        { name: "outcome", type: '"approved" | "declined"', default: '"approved"', description: "A declined payment stops at the issuer, the answer returns in the destructive colour and nothing settles." },
        { name: "declineReason", type: "string", default: '"insufficient funds"', description: "Completes the issuer caption and the description when declined." },
        { name: "authorizationMs", type: "number", default: "740", description: "The time the header counts up to while the request travels and the answer comes back." },
        { name: "nodes", type: "Partial<Record<\"customer\" | \"gateway\" | \"network\" | \"issuer\" | \"merchant\", { label?, meta?, icon? }>>", default: "Customer, Gateway, Card network, Issuer, Merchant account", description: "Rename a stop, change its second line (hidden on narrow cards) or its icon. Names feed the captions and the description too." },
        { name: "title", type: "string", default: '"Card payment"', description: "Heading; also names the group." },
        { name: "speed", type: "number", default: "1", description: "Pace multiplier. One approved run takes about 14 seconds at 1; 0 holds the frame." },
        { name: "paused", type: "boolean", default: "false", description: "Holds the story, easing to a stop rather than freezing mid-frame; setting it back to false plays again. The reader can still press Play while it is on. On from the start, the card opens on the settled payout." },
        { name: "autoPlay / loop", type: "boolean", default: "true / true", description: "Starts once half the card is on screen, unless the reader already used a control, and starts over after the payout. Without autoplay the card opens on the settled payout." },
        { name: "controls", type: "boolean", default: "true", description: "Shows the step scrubber and the caption under it." },
        { name: "label", type: "string", description: "Your own text alternative for the drawing. Left out, it is written from the amounts and stop names." },
        { name: "className / style", type: "string / CSSProperties", description: "On the outer card. --su-payment-accent changes the moving amount, the lit rails and the busy dots (default --chart-1)." },
      ],
    },
  ],
  handles: [
    "Computes every frame from one position in time, so a pause, a jump to a step or a new loop always shows the same picture, and React re-renders only when the step changes",
    "Writes the chip position, rail fills, status lines, the timer and the balance straight to the DOM from one requestAnimationFrame loop, touching only values that changed; the loop sleeps offscreen and in a hidden tab",
    "Lays the rails out in pixels from the measured cards, so they stay attached when cards wrap their text or the container resizes",
    "Keeps every card a fixed number of lines high, with two lines reserved for status, so nothing jumps while the story plays",
    "Eases to a stop on pause instead of halting mid-frame, and under reduced motion shows settled frames only, one step at a time when played",
  ],
  states: [
    { state: "Request", moves: "The amount glides to the next card, which lights its outline and changes its status", timing: "700ms, ease in-out" },
    { state: "Answer", moves: "A tick or a cross rides back to checkout while the rail behind it turns green or red", timing: "1.8s" },
    { state: "Fee", moves: "The money waits under the gateway and its figure changes to the net amount", timing: "700ms stop" },
    { state: "Payout", moves: "The chip drops into the account and fades while the balance counts up", timing: "700ms count" },
    { state: "Pause", moves: "The pace eases to zero", timing: "about 350ms" },
    { state: "Reduced motion", moves: "Opens on the settled payout; Play and the steps swap settled frames without travel", timing: "2.4s per step when playing" },
  ],
  worksWith: [
    { slug: "checkout", title: "Checkout", note: "The form a shopper fills in before any of this starts." },
    { slug: "webhook-tester", title: "Webhook Tester", note: "Shows the events a payment sends to your server afterwards." },
    { slug: "billing-toggle", title: "Billing Toggle", note: "Lets a pricing page switch between monthly and yearly amounts." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The drawing is one image with a written description of the whole payment: every stop, the outcome, the time, the fee and the payout. The changing labels inside it are part of that image, so a screen reader hears one stable sentence instead of a running commentary.",
        "Under the drawing the steps are buttons sharing one tab stop (the arrow keys, Home and End jump along them), each named \"Step 3 of 6\" with its title and marked aria-current while it plays. Jumping to a step reads out its caption; automatic playback says nothing. Every status pairs its dot with words, and the answer chip carries a tick or a cross, so colour is never the only signal.",
      ],
    },
    {
      title: "Telling the truth",
      paragraphs: [
        "The figures are a simulation. Use your real pricing for the fee so the net amount matches what sellers actually receive, and say near the card that timings vary.",
      ],
    },
  ],
  whenToUse: [
    "Payments or checkout pages explaining why approval is instant but the money arrives later.",
    "Docs that introduce gateways, card networks, issuers and fees in one picture.",
  ],
  whenNotToUse: [
    "Taking a real payment: use [Checkout](/docs/checkout).",
    "Showing the events your server receives after a charge: use [Webhook Tester](/docs/webhook-tester).",
    "Routing between many services in general: use [Tool Beam](/docs/tool-beam).",
  ],
};

export default meta;
