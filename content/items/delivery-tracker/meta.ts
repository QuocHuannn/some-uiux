import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "delivery-tracker",
  title: "Delivery Tracker",
  description:
    "One order on its way, in a card for the order status page. A small drawn map follows the courier's marker along the route, the minutes left roll beside the arrival time, and a segmented bar marks the stage. The courier row opens a short message thread with one-press replies or a masked call with a timer, new updates fold in at the top of the history, and the items and address sit behind a disclosure.",
  section: "Blocks",
  category: "Billing",
  usedFor: ["The status page of a food, grocery or parcel order", "Following a courier from pickup to the door", "Messaging or calling the courier without sharing numbers"],
  examples: [
    { title: "Delivery Tracker", controls: ["Webhook", "Next update", "Snapshot"], registry: ["delivery-tracker", "button"] },
    { title: "Your dispatch feed", controls: ["Feed", "Next update", "Courier line", "Answers Unreachable", "Callbacks"], registry: ["delivery-tracker", "segmented-control"] },
  ],
  registry: ["delivery-tracker"],
  props: [
    {
      rows: [
        { name: "status", type: "DeliveryStatus", default: "SAMPLE_TIMELINE[3]", description: "The latest snapshot: { stage, headline, detail?, eta?, minutesAway?, route, updates }. route is how far along the drawn route the courier is, from 0 at the merchant to 1 at the door; updates are newest first. Pass a new object for every webhook and the card animates from the last one." },
        { name: "stages", type: "{ id, label }[]", default: "Accepted, In the kitchen, On the way, Delivered", description: "The stage bar, in order. The last stage counts as delivered: the marker and Live badge go and the arrival time becomes the time of the newest update." },
        { name: "order", type: "{ id, merchant, items, total, address }", description: "Named in the header and listed behind the disclosure. items are { id, name, qty, note? }; total is preformatted text." },
        { name: "courier", type: "{ name, vehicle, avatar? } | null", default: "Idris Mensah on an e-bike", description: "The courier row with Message and Call. null hides it, for orders that have no courier yet." },
        { name: "route", type: "[x, y][]", description: "The path in units of a 320 × 128 map, merchant first. The marker walks it by length, so uneven legs move at an even pace." },
        { name: "startGlyph", type: "ReactNode", default: "a fork and knife", description: "The mark where the route starts, as SVG shapes in a box of 18 around 0 0. Set it when what travels is not food." },
        { name: "quickReplies", type: "string[]", description: "One-press messages under the thread." },
        { name: "onMessage", type: "(text, signal) => Promise<string | void>", description: "Sends a message. Resolve with the courier's reply to show it in the thread, or with nothing. A rejection marks the message Not sent. Without it only the sample order takes messages, with simulated replies." },
        { name: "onCall / onHangUp", type: "(signal) => Promise<void> / (seconds) => void", description: "onCall starts your masked call and resolves once connected; Cancel call aborts the signal and a rejection reads as no answer. onHangUp gets the call length. Without onCall only the sample order can be called, simulated." },
        { name: "SAMPLE_TIMELINE", type: "DeliveryStatus[]", description: "Six snapshots of the sample order from accepted to delivered, exported to step through in a demo." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of status, stages, order, courier, route or quickReplies is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "The marker glides to its new spot on a spring and the walked part of the route fills behind it; a snapshot that arrives mid-glide turns it without a jump",
    "Minutes left roll digit by digit and the headline settles in; the stage bar fills segment by segment",
    "Below 448px of card width only the current stage keeps its label under the bar",
    "Message opens a thread with quick replies; a reply that lands while the thread is closed shows a count on the Message button",
    "Call, Cancel call and End call are one button, with a timer that only runs during the call and a note that the number stays hidden",
    "Long names, notes and addresses wrap instead of pushing the card wider",
  ],
  states: [
    { state: "On the way", moves: "Marker glides, walked route fills, minutes roll", timing: "glide spring, 420ms roll" },
    { state: "New update", moves: "The update folds in at the top of the history; its dot takes the accent", timing: "410ms fold" },
    { state: "Messaging", moves: "Panel folds open, your message appears, a typing indicator, then the reply", timing: "180ms fold" },
    { state: "Calling / On a call", moves: "Button turns red and reads Cancel call, then End call; the line under the name counts the seconds", timing: "1s ticks" },
    { state: "No answer / Not sent", moves: "The line says the courier didn't answer; the message is marked Not sent", timing: "instant" },
    { state: "Delivered", moves: "Marker hides, the home pin fills, Live becomes Delivered and the arrival time shows when it landed", timing: "instant" },
    { state: "Reduced motion", moves: "Marker jumps, digits swap, folds open at once and the live pulse stops; announcements stay", timing: "0ms" },
  ],
  worksWith: [
    { slug: "order-summary", title: "Order Summary", note: "What was paid for, before the order ships." },
    { slug: "receipt-card", title: "Receipt Card", note: "The receipt once it is delivered." },
    { slug: "live-activity", title: "Live Activity", note: "A pill version of the same progress for a corner of the app." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a section named by its headline. The map is one image with a sentence that says how far along the courier is. The stage bar is an ordered list whose current stage has aria-current=\"step\"; hidden labels stay readable to screen readers.",
        "A new snapshot is announced once in a polite region (the headline and the arrival time); the first render says nothing. Call state changes have their own polite region, and the per-second timer is not announced.",
        "Message is a disclosure (aria-expanded) and its count is in its name. The thread is a role=\"log\" with a labelled typing indicator, and the one-press replies sit in a named group. Escape inside the panel closes it and returns focus to Message. Call, Cancel call and End call are the same button, so focus never drops, and a second press within 500ms of a label change is ignored.",
      ],
    },
    {
      title: "Wiring it",
      paragraphs: [
        "Map your carrier's events to snapshots on the server and send the whole snapshot each time, with route as a fraction of your drawn path. Keep eta and the clock times preformatted in the customer's time zone, so the server and the browser print the same text.",
      ],
    },
  ],
  whenToUse: ["A customer follows one order from the kitchen or warehouse to their door.", "The courier can be messaged or called through a masked line."],
  whenNotToUse: [
    "A plain history of past events: use [Changelog Timeline](/docs/changelog-timeline).",
    "Confirming an order before it is placed: use [Order Card](/docs/order-card).",
    "A small status pill for work running elsewhere: use [Live Activity](/docs/live-activity).",
  ],
};

export default meta;
