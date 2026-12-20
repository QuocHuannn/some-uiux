import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "nearby-radar",
  title: "Nearby Radar",
  description:
    "Send something to a person or a device close by. Pulses spread from you in the middle and whoever is found pops in around the rings. Tap someone and a progress ring wraps their picture while the rest dim; it closes into a tick once the transfer is done, or turns red if it drops. Tap the same person again while it is sending to cancel. Plug in your own async send, with an abort signal, or leave it out for a simulated one.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Sharing a file, a link or a contact with someone in the same room",
    "Handing a session off to another screen, speaker or tablet",
    "Pairing flows that list devices as they are discovered",
    "Event and classroom apps where people swap details face to face",
  ],
  examples: [
    { title: "Nearby Radar", controls: ["People", "None yet 1 2 4", "Sending", "3 photos A voice memo The itinerary", "Transfer", "Goes through Drops out"], registry: ["nearby-radar"] },
    { title: "Hand off to a device", controls: [], registry: ["nearby-radar"] },
  ],
  registry: ["nearby-radar"],
  props: [
    {
      title: "NearbyRadar",
      rows: [
        { name: "people", type: "NearbyPerson[]", description: "{ id, name, avatar?, tone?, angle?, distance? }. avatar fills a 52px circle (initials when left out); angle is degrees clockwise from 12 o'clock and distance runs 0 to 1 from you to the edge. Without them people spread evenly on two rings." },
        { name: "send", type: "(person, signal) => Promise<void>", description: "The real transfer. Resolve when it is done, reject when it fails, and stop when the signal aborts (a second tap on the same person, the person leaving the list, or unmount). Without it a timer stands in." },
        { name: "duration", type: "number", default: "1900", description: "Milliseconds the ring takes to go most of the way round: the simulated send's length, or your estimate. It waits just short of closed until send resolves." },
        { name: "what", type: "string", default: '"this"', description: "Goes into the status line: \"Sending 3 photos to Oona…\"." },
        { name: "you", type: "ReactNode", default: '"You"', description: "Your mark in the middle: initials or an icon with its own name." },
        { name: "title", type: "string", default: '"Share nearby"', description: "Heading over the radar; the region is named by it." },
        { name: "hold", type: "number", default: "2000", description: "Milliseconds the tick or the failure stays before everyone can be picked again." },
        { name: "onSent", type: "(person) => void", description: "Runs when a transfer finishes." },
        { name: "idleText", type: "(count, what) => string", default: '"4 people nearby. Choose who gets 3 photos."', description: "The status line while nobody is picked; say devices, rooms or screens here." },
        { name: "announce", type: "boolean", default: "true", description: "Makes the status line a polite live region. Turn off for all but one when several share a page." },
        { name: "className / style", type: "string / CSSProperties", description: "On the card. The stage is square and follows its width up to 420px." },
      ],
    },
  ],
  handles: [
    "Only one transfer at a time: while it runs the others dim and refuse presses but stay focusable, so keyboard focus is never dropped",
    "Cancel, removal from the list and unmount all abort the send through its signal, and a late answer from an aborted send is ignored",
    "Each button's name says what a press will do: \"Send to Oona\", then \"Cancel sending to Oona\", then \"Sent to Oona\", or \"Send to Oona again\" after a failure, which can be retried at once",
    "Pulses stop off screen and in a background tab; with no one around the status line says it is still looking",
  ],
  states: [
    { state: "Pulse", moves: "Three rings grow from you and fade, a third of a cycle apart", timing: "3600ms loop" },
    { state: "Found", moves: "Each person pops in on a bouncy curve, one after another", timing: "670ms, 160ms apart" },
    { state: "Sending", moves: "A ring draws round the picture; the others dim and shrink a little", timing: "duration, ease in-out" },
    { state: "Sent", moves: "The ring closes in green and a tick pops over the picture", timing: "180ms ring, 420ms tick" },
    { state: "Failed", moves: "The ring turns red and the status line says so", timing: "200ms" },
    { state: "Reduced motion", moves: "Rings stand still and people appear without popping; the progress ring still fills because it reports progress", timing: "duration" },
  ],
  worksWith: [
    { slug: "upload-queue", title: "Upload Queue", note: "Several files on their way at once, with a row each." },
    { slug: "share-chat", title: "Share Chat", note: "Sharing by link when the other person is not nearby." },
  ],
  notes: [
    {
      title: "Keyboard",
      paragraphs: [
        "People are ordinary buttons in the order of the list; Enter or Space sends, and the same key on the same person cancels while it sends.",
      ],
    },
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a region named by its title. Rings and pictures are decorative; the status line under the radar is a polite live region that reads each step (\"Sending 3 photos to Oona…\", \"Sent to Oona\"). Success and failure are told in words and a tick as well as colour.",
      ],
    },
  ],
  whenToUse: [
    "Choosing one receiver among a few that are physically close, where the act of sending is the moment worth showing.",
  ],
  whenNotToUse: [
    "Picking from a long list or people far away: a searchable list with avatars reads faster.",
    "Several files to several people at once: show each transfer as a row in an [Upload Queue](/docs/upload-queue).",
  ],
};

export default meta;
