"use client";

import { useEffect, useState } from "react";
import { ToolLibraryTemplate, type HoldRequest } from "@/components/ui/some-uiux/blocks/templates/tool-library/tool-library";
import { DEMO_START, SECOND_SHED, demoBookings, type Account, type Booking, type Library, type Loan } from "@/components/ui/some-uiux/blocks/templates/tool-library/tool-library-data";
import { openDays } from "@/components/ui/some-uiux/blocks/templates/tool-library/tool-library-utils";

export const title = "Party things in Ghent";
export const flush = true;

const things = (list: Record<string, Partial<Library["things"][number]>>): Library["things"] => Object.entries(list).map(([id, own]) => ({ ...SECOND_SHED.things.find((t) => t.id === id)!, ...own }));

/** Another library: nine things for having people round, open on Tuesday evening and Sunday morning, in euro and in its own paint. The wall can’t be read at first, and the first hold comes a moment too late. */
const RACK: Library = {
  name: "Het Leenrek",
  what: "Things for having people round, behind the community kitchen in Ghent",
  locale: "en-GB",
  currency: "EUR",
  timeZone: "Europe/Brussels",
  headline: "Forty guests, four forks.",
  lead: "Nine things that every street needs twice a year. A pink shape means that somebody’s party has it.",
  tryHint: "Try soup, film or trousers.",
  hours: [
    { day: "tue", start: "17:00", end: "20:00" },
    { day: "sun", start: "10:00", end: "13:00" },
  ],
  holidays: [
    { from: "2026-12-27", to: "2027-01-03", name: "Winter break" },
    { from: "2027-03-28", name: "Easter" },
  ],
  things: things({
    table: { copies: 6, text: "1.8 metres, seats eight, folds flat. There are six, and in June they’re all in the same street.", carry: "11 kg each. We lend you a trolley." },
    projector: { text: "For a bed sheet and a dark courtyard. Has a speaker of its own and one HDMI lead." },
    lights: { copies: 2 },
    pan: { name: "Mussel pot, 9 litres", label: "Mussel pot", copies: 3, text: "Nine litres. Mussels for six, or soup for twenty-five.", words: "cook soup mussels moules pot kitchen" },
    coolbox: { copies: 3 },
    stove: { text: "Two rings, for the courtyard. Never indoors.", words: "cook gas outdoor" },
    sewing: { text: "For bunting, costumes and the trousers that split. Threaded in black.", words: "trousers hem clothes costume mend bunting fabric" },
    ladder: { text: "For the lights. Somebody holds it." },
    drill: { copies: 1 },
  }),
  jobs: [
    {
      id: "cinema",
      name: "show a film outside",
      things: [
        { id: "projector", why: "Bright enough once it’s dark" },
        { id: "table", why: "For the projector, and the popcorn" },
        { id: "lights", why: "So that people find their shoes", optional: true },
      ],
      buy: [{ id: "tape", name: "Tape for the bed sheet", price: 3 }],
      tip: "Look up when the sun sets and start half an hour later.",
    },
    {
      id: "street",
      name: "feed the street",
      things: [
        { id: "table", why: "Seats eight" },
        { id: "pan", why: "Soup for twenty-five" },
        { id: "stove", why: "Keeps it hot in the courtyard" },
        { id: "coolbox", why: "For what mustn’t be hot", optional: true },
      ],
      buy: [{ id: "gas", name: "Gas cartridge", price: 7 }],
      tip: "Ask the city for the street six weeks ahead. Ask the neighbours before that.",
    },
    {
      id: "bunting",
      name: "sew bunting",
      things: [
        { id: "sewing", why: "Forty metres in an evening" },
        { id: "ladder", why: "To hang it" },
      ],
      buy: [],
      tip: "Old shirts are free, and nobody minds the buttons.",
    },
  ],
  tiers: [
    { id: "solo", name: "One person", price: 15, atOnce: 3, note: "Or pay what you can." },
    { id: "street", name: "A whole street", price: 50, atOnce: 12, note: "One name, everybody carries." },
  ],
  late: { perDay: 1, most: 10 },
  renewals: 1,
  ahead: 70,
  paint: { light: "#c2187f", dark: "#a01668" },
  rules: [
    { q: "Picking up", a: "While we’re open, through the kitchen. Say hello to the soup." },
    { q: "Bringing back", a: "Clean and dry, on any Tuesday or Sunday up to the date on the slip." },
    { q: "Late", a: "€1 for every day we’re open without it, €10 at most. It’s nearly always somebody else’s party." },
    { q: "Broken", a: "Bring the pieces and the story. We mend on the first Tuesday of the month." },
  ],
  address: "Behind the community kitchen, Weverskaai, Ghent",
  ways: "Tram to the bridge, then along the water. We have a cargo bike, and it’s on nobody’s list: just ask.",
  contact: { email: "hallo@leenrek.example" },
  signInHint: "This is a demo: card 0388 with noor@mail.example opens one with nothing on it.",
};

let opened: number | null = null;
let quicker: Booking[] = [];
/** What this visitor has on hold, and on which card. */
let card = "";
let onCard: Loan[] = [];
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
async function getBookings(from: string, to: string): Promise<Booking[]> {
  // The first read fails, and so does its twin in a development build. A press on Try again gets through.
  const at = performance.now();
  opened ??= at;
  await pause(600);
  if (at - opened < 300) throw new Error("offline");
  return [...demoBookings(RACK, openDays(RACK, DEMO_START, to), from), ...quicker];
}
async function onSignIn(number: string, email: string): Promise<Account> {
  await pause(500);
  if (number !== "0388" || email.toLowerCase() !== "noor@mail.example") throw new Error("That number and that address don’t belong together. The number is on the front of the card.");
  if (card !== number) onCard = [];
  card = number;
  return { member: { name: "Noor Vermeulen", email, number, tier: "street" }, loans: onCard };
}
async function onHold(request: HoldRequest): Promise<Account> {
  await pause(800);
  if (!quicker.length) {
    const first = request.things[0]!;
    const copies = RACK.things.find((t) => t.id === first)?.copies ?? 1;
    quicker = Array.from({ length: copies }, () => ({ thing: first, from: request.from, to: request.to }));
    throw new Error(`Somebody asked for the ${RACK.things.find((t) => t.id === first)?.name.toLowerCase()} a minute before you. Everything else is still in your bag.`);
  }
  if (!request.member) onCard = [];
  card = request.member?.number ?? "0412";
  const next = 1 + Math.max(117, ...onCard.map((l) => Number(l.id.slice(2))));
  onCard = [...request.things.map((thing, i): Loan => ({ id: `G-${next + i}`, thing, from: request.from, to: request.to, state: "reserved", renewed: 0 })), ...onCard];
  return {
    member: request.member ?? { name: request.joining!.name, email: request.joining!.email, tier: request.joining!.tier, number: card },
    loans: onCard,
  };
}

async function onLoan(loan: Loan) {
  await pause(500);
  onCard = onCard.map((l) => (l.id === loan.id ? loan : l));
}
async function onDrop(loan: Loan) {
  await pause(500);
  onCard = onCard.filter((l) => l.id !== loan.id);
}

export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // Framed by the docs card, or opened on its own: either way the window is the page.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads where it runs on mount
    setWhere(window.self !== window.top || location.pathname.startsWith("/preview/") ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  if (where === "frame") return <ToolLibraryTemplate library={RACK} getBookings={getBookings} onSignIn={onSignIn} onHold={onHold} onLoan={onLoan} onDrop={onDrop} defaultJob="cinema" />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Party things in Ghent preview" src={`/preview/template-tool-library/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
