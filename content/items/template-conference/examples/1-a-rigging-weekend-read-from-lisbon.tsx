"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ConferenceTemplate } from "@/components/ui/some-uiux/blocks/templates/conference/conference";
import type { Conference } from "@/components/ui/some-uiux/blocks/templates/conference/conference-data";
import type { Order } from "@/components/ui/some-uiux/blocks/templates/conference/tickets";

export const title = "A rigging weekend, read from Lisbon";
export const flush = true;

const SAT = "2027-11-06";
const SUN = "2027-11-07";

const SLACK_TIDE: Conference = {
  name: "Slack Tide",
  woven: ["SLACK", "TIDE"],
  year: 2027,
  headline: "A weekend on rope, canvas and the boats that still need them.",
  lead: "Two sheds, a slipway and one tide table. The loft and the walk run at the same time, so choose. The webbing round your neck is woven from what you chose, by the people who make our sail straps.",
  city: "Lyttelton",
  country: "New Zealand",
  timeZone: "Pacific/Auckland",
  locale: "en-NZ",
  currency: "NZD",
  days: [SAT, SUN],
  rooms: [
    { id: "loft", name: "Sail Loft", note: "Talks and canvas, 60 seats", day: ["#006b5e", "#ffffff"], night: ["#3fc6b0", "#120f2e"] },
    { id: "walk", name: "Rope Walk", note: "Hands on, 25 places", day: ["#b8460b", "#ffffff"], night: ["#ff9a5c", "#120f2e"] },
  ],
  sessions: [
    { id: "tea", day: SAT, start: "09:00", end: "09:30", room: "loft", kind: "break", title: "Tea on the slipway" },
    { id: "why", day: SAT, start: "09:30", end: "10:15", room: "loft", kind: "together", title: "Why we still climb the mast", by: ["mere"], streamed: true, about: "Mere Tautari has rigged the same schooner for nineteen seasons. She opens with the three times she wished she had not." },
    { id: "lay", day: SAT, start: "10:30", end: "12:00", room: "walk", kind: "workshop", title: "Lay twelve metres of rope", by: ["owen"], left: 4, again: "lay2", about: "The whole group walks backwards down the shed while three strands become one rope. You leave with your arm’s length of it.", bring: "Bring closed shoes and gloves you like." },
    { id: "canvas", day: SAT, start: "10:45", end: "11:30", room: "loft", kind: "talk", title: "Canvas, polyester, or something that rots", by: ["sana"], streamed: true, about: "A sailmaker’s honest account of what each cloth does after ten years of sun." },
    { id: "lunch", day: SAT, start: "12:00", end: "13:15", room: "loft", kind: "break", title: "Fish, bread, and a look at the tide" },
    { id: "splice", day: SAT, start: "13:15", end: "14:45", room: "walk", kind: "workshop", title: "An eye splice that holds", by: ["owen"], left: 11, about: "Three-strand, five tucks, then we hang an anchor on it and see." },
    { id: "insure", day: SAT, start: "13:30", end: "14:15", room: "loft", kind: "talk", title: "What the insurer asks about old rigging", by: ["tama"], streamed: true, about: "The eleven questions, and the photographs that answer nine of them before anyone visits." },
    { id: "sail", day: SAT, start: "15:15", end: "17:00", room: "loft", kind: "together", title: "Out on the late tide", by: ["mere"], about: "Four boats, everyone aboard, back before the light goes. Life jackets are on the quay." },
    { id: "lay2", day: SUN, start: "09:30", end: "11:00", room: "walk", kind: "workshop", title: "Lay twelve metres of rope", by: ["owen"], left: 9, again: "lay", about: "The whole group walks backwards down the shed while three strands become one rope. You leave with your arm’s length of it.", bring: "Bring closed shoes and gloves you like." },
    { id: "patch", day: SUN, start: "11:15", end: "12:15", room: "loft", kind: "demo", title: "Patch a sail in the wind", by: ["sana"], left: 20, streamed: true, about: "Sana mends a real tear with palm and needle on the slipway, in whatever weather there is." },
    { id: "chain", day: SUN, start: "11:15", end: "12:00", room: "walk", kind: "demo", title: "When to throw a shackle away", by: ["tama"], left: 0, about: "Forty shackles on a table. Tama says which six he would trust with your mast." },
    { id: "end", day: SUN, start: "12:30", end: "13:15", room: "loft", kind: "together", title: "The rope goes up", by: ["mere", "owen"], streamed: true, about: "The rope laid this weekend is rove through the schooner’s main halyard, and somebody who has never done it hoists the sail." },
  ],
  speakersTitle: "Everyone brings something that has held a load",
  speakers: [
    { id: "mere", name: "Mere Tautari", from: "Whakatāne", does: "Rigger on a schooner older than her grandfather", cloth: { name: "Harness webbing", draft: ["1100", "0110", "0011", "1001"], warp: "kkmmmmkk", weft: "k" } },
    { id: "owen", name: "Owen Achterberg", from: "Lyttelton", does: "Lays rope in a shed 60 metres long and 4 wide", cloth: { name: "Hemp sacking", draft: ["10", "01"], warp: "ppppi", weft: "p" } },
    { id: "sana", name: "Sana Whitcombe", from: "Nelson", does: "Cuts and mends sails", cloth: { name: "Number 4 canvas, green line", draft: ["10", "01"], warp: "pppppppppm", weft: "p" } },
    { id: "tama", name: "Tama Reweti", from: "Bluff", does: "Surveys boats that would rather not be surveyed", cloth: { name: "Deckchair check", draft: ["1100", "1100", "0011", "0011"], warp: "pppiiiii", weft: "iiiippp" } },
  ],
  routes: [
    { name: "I like getting my hands dirty", sessions: ["why", "lay", "splice", "sail", "patch", "end"] },
    { name: "I own a boat, sadly", sessions: ["why", "canvas", "insure", "patch", "end"] },
  ],
  tickets: [
    { id: "weekend", name: "Weekend", includes: "Both days, the late tide, the webbing", price: 180, days: [SAT, SUN], left: 0, soldOut: "The last one went on Tuesday" },
    { id: "sat", name: "Saturday", includes: "Both sheds on 6 November and a place on a boat", price: 120, days: [SAT], left: 2 },
    { id: "sun", name: "Sunday", includes: "Both sheds on 7 November, home by two", price: 75, days: [SUN] },
    { id: "stream", name: "Stream", includes: "The Sail Loft live, with recordings until Easter", price: 25, days: [], stream: true },
  ],
  lunch: { name: "Lunch on the slipway", note: "Whatever came in, bread, and a bean pot, per person and day", price: 18 },
  group: { from: 4, percent: 15 },
  hold: "48 hours",
  payment: "You pay from the email, by card.",
  tax: { name: "GST", percent: 15 },
  weaveBy: "8 October",
  refunds: "Full refund until 1 October. If the harbourmaster closes the port, you get the boat part back.",
  email: "shed@slacktide.example",
  venue: {
    name: "The Long Shed",
    address: "9 Gladstone Quay, Lyttelton",
    stop: "Bus stop",
    about: "Two timber sheds with a yard and a slipway between them. Neither is heated and both smell of tar.",
    access: "The yard is gravel with a boarded path 120 cm wide between the sheds. Two of the four boats take a wheelchair by hoist: tell us which day.",
  },
  travel: [
    { by: "Bus", how: "Line 8 from Christchurch through the tunnel, every half hour, stops at the quay." },
    { by: "Car", how: "Park at the top of Oxford Street. The quay is closed to cars all weekend." },
    { by: "Ferry", how: "From Diamond Harbour in ten minutes. The last one back leaves at 22:50 on Saturday." },
  ],
  stay: [
    { name: "The Bosun’s Rooms", note: "Five rooms over the chandlery", walk: "2 min on foot", price: "from $130" },
    { name: "Bunks aboard the Kererū", note: "Eight bunks, one head, no snoring policy", walk: "On the quay", price: "$45" },
  ],
};

const PICKS = ["why", "lay", "canvas", "insure", "patch"];

export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const taken = useRef(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads where it runs on mount
    setWhere(window.self !== window.top || location.pathname.startsWith("/preview/") ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  // Two Saturday tickets are left: ask for both and one has just gone. The second try goes through.
  const onOrder = useCallback(async (order: Order) => {
    await new Promise((done) => setTimeout(done, 1100));
    if (!taken.current && (order.sum.lines.find((l) => l.id === "sat")?.count ?? 0) > 1) {
      taken.current = true;
      throw new Error("Someone took one of the last two Saturday tickets while you were typing. Nothing was reserved. Hold one, or send this again: they sometimes let go of it.");
    }
    return "ST-0731";
  }, []);

  if (where === "frame") return <ConferenceTemplate conference={SLACK_TIDE} defaultPicks={PICKS} visitorZone="Europe/Lisbon" onOrder={onOrder} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Rigging weekend preview" src={`/preview/template-conference/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
