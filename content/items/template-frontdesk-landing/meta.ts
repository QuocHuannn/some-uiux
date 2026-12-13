import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "template-frontdesk-landing",
  title: "Frontdesk Landing",
  description: "A landing page for a made-up AI receptionist for local service businesses. Pick your trade in the hero and the same call is answered, booked and filed across the page: a live call transcript that becomes a booking, a day that fills itself, a review reply you approve, usage pricing and a night closing. Light and dark.",
  section: "Templates",
  category: "Landing pages",
  usedFor: [
    "An AI receptionist or phone agent product page",
    "A page for local service businesses (trades, salons, clinics, garages)",
    "Usage pricing on a slider",
    "A warm, photographed page in light and dark",
  ],
  examples: [{ title: "Frontdesk Landing", controls: [], registry: ["template-frontdesk-landing"] }],
  registry: ["template-frontdesk-landing"],
  props: [
    {
      rows: [
        { name: "theme", type: "\"auto\" | \"light\" | \"dark\"", default: "\"auto\"", description: "auto follows the host page's theme; light or dark keeps one." },
        { name: "className", type: "string", description: "Classes for the page root." },
        { name: "TRADES / CONFIG", type: "constants in the file", description: "The four trades (caller, job, time, price, staff, review, photo) and every word of copy at the top of the file. Made-up businesses and generated photos only." },
      ],
    },
  ],
  handles: [
    "Builds one chain from the trade picked in the hero: the caller, the job, the day and the price example follow it, so every section is about the same shop.",
    "Turns the hero call transcript into the booking in the next section, then shows that booking in a day that fills itself.",
    "Lists missed calls the receptionist called back, texts it sent and voicemails it flagged, each with what happened next.",
    "Drafts a reply to the review that job leaves behind for you to approve.",
    "Prices usage on a slider and closes on a night scene where the heading inks itself in letter by letter.",
    "Pauses the live voice strip offscreen and honours reduced motion.",
  ],
  states: [
    { state: "First render", moves: "Only the live voice strip in the hero runs", timing: "a running signal, paused offscreen" },
    { state: "Pick a trade", moves: "The call, the booking, the day and the review swap to that shop", timing: "the house swap" },
    { state: "Closing heading enters", moves: "It inks in letter by letter", timing: "one pass" },
    { state: "Reduced motion", moves: "Everything shows at its final state", timing: "0ms" },
  ],
  worksWith: [
    { slug: "segmented-control", title: "Segmented Control", note: "Installed with it. The trade picker." },
    { slug: "slider", title: "Slider", note: "Installed with it. The usage pricing." },
  ],
  notes: [],
  whenToUse: ["Launching an AI receptionist or phone agent for local businesses, where one call should follow the visitor down the page.", "A product page that lets the visitor pick their own trade and see their own day."],
  whenNotToUse: ["An agent that works in a browser: use [Browser Agent Landing](/docs/template-browser-agent-landing)."],
};

export default meta;
