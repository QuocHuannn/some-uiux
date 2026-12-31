"use client";

import { useEffect, useState } from "react";
import { SeaBathTemplate, type Bath, type Taken } from "@/components/ui/some-uiux/blocks/templates/sea-bath/sea-bath";
import { demoTaken } from "@/components/ui/some-uiux/blocks/templates/sea-bath/sea-bath-data";

export const title = "A stair with half a sea";
export const flush = true;

/** Another coast: a stair in Brittany where the tide is twelve metres and the sea is gone for half the day. The book fails to open once, and the first card is refused. */
const CALE: Bath = {
  name: "Bains de la Cale",
  what: "A wooden sauna above the old slipway at Port-Mélen",
  headline: ["Twenty steps,", "some of", "the day."],
  lead: "The sea leaves Port-Mélen twice a day and comes back twelve metres higher. When it’s in, there’s no better stair in Brittany. When it’s out, we’re shut and the crabs have it.",
  address: "9 quai de la Cale, Port-Mélen",
  at: { lat: 48.7, lon: -2 },
  timeZone: "Europe/Paris",
  locale: "en-GB",
  currency: "EUR",
  contact: { email: "cale@bainsdelacale.example" },
  steps: { count: 20, rise: 0.32, foot: 6.35 },
  tide: {
    mean: 6.8,
    parts: [
      { hours: 12.4206, lift: 3.75, at: "2027-01-09T06:20:00Z" },
      { hours: 12, lift: 1.4, at: "2027-01-09T06:20:00Z" },
      { hours: 12.6583, lift: 0.7, at: "2027-01-09T06:20:00Z" },
    ],
  },
  sea: [
    { upTo: 0, name: "No sea", text: "The slipway ends in seaweed.", shut: "The sea has gone out past the rocks." },
    { upTo: 5, name: "Paddling", text: "The last steps are wet and the sea runs past them quickly. Hold the chain and sit down.", first: true },
    { upTo: 13, name: "Good water", text: "Deep enough to float off the stair, with a good part of it still dry behind you.", first: true },
    { upTo: 20, name: "Full stair", text: "Four metres or more over the last step. You go in from the top, and only if you swim every week.", first: false },
  ],
  session: { minutes: 90, inSea: [30, 70], places: 8 },
  times: [["09:30", "11:00", "12:30", "14:00", "15:30", "17:00"], [], ["12:30", "14:00", "15:30", "17:00", "18:30", "20:00"], ["12:30", "14:00", "15:30", "17:00", "18:30", "20:00"], ["12:30", "14:00", "15:30", "17:00", "18:30", "20:00"], ["12:30", "14:00", "15:30", "17:00", "18:30", "20:00"], ["09:30", "11:00", "12:30", "14:00", "15:30", "17:00", "18:30", "20:00"]],
  closed: [],
  ahead: 14,
  price: 1800,
  extras: [{ id: "robe", name: "Hooded towel", detail: "Long enough for tall people", price: 350 }],
  terms: { free: 24, move: 3 },
  cardHint: "This is a demo: no card is charged. 4242 4242 4242 4242 is a number that works. The first try is refused.",
  rounds: [
    { kind: "rest", minutes: 10, name: "Change", text: "Slippers are in the basket." },
    { kind: "heat", minutes: 20, name: "Heat", text: "Eighty degrees, larch and salt." },
    { kind: "sea", minutes: 10, name: "Sea", text: "As far down as the tide lets you." },
    { kind: "heat", minutes: 20, name: "Heat", text: "Thyme on the stones." },
    { kind: "sea", minutes: 10, name: "Sea", text: "Notice how the step has moved." },
    { kind: "rest", minutes: 20, name: "Soup", text: "Onion in winter, tomato in August." },
  ],
  sauna: {
    title: "Eight people and one stove.",
    text: "It was a boat shed until the last boat was sold. The benches are larch, the door looks down the slipway, and you can hear from inside when the sea reaches the stair.",
    facts: [
      { label: "Bench", value: "80°C" },
      { label: "Tide, at its largest", value: "11.7 m" },
      { label: "Places", value: "8" },
    ],
  },
  year: {
    points: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    water: [9.4, 8.9, 9.3, 10.4, 12.3, 14.6, 16.6, 17.5, 17.1, 15.6, 13.1, 10.9],
    air: [6.4, 6.6, 8.6, 10.6, 13.6, 16.4, 18.4, 18.5, 16.5, 13.4, 9.5, 7],
    swimmers: [22, 24, 26, 31, 34, 37, 41, 40, 38, 33, 27, 25],
    text: "The thermometer hangs on the chain. When the sea is out it measures the crabs.",
  },
  moods: ["Never again", "Bracing", "Good", "Very good", "One more round"],
  log: [],
  bring: ["Swimming things", "A towel to sit on"],
  rules: [
    { title: "The sea turns quickly", text: "It climbs a step every six or seven minutes in the middle of a big tide. The bell rings when it’s time to come up." },
    { title: "Mondays", text: "Shut. The stove rests, and so does Maëlle." },
  ],
  ways: [
    { how: "Bus", text: "Line 8 to the church, then down towards the smell." },
    { how: "Car", text: "Not on the slipway. It looks dry; it isn’t for long." },
  ],
};

let opened: number | null = null;
let tries = 0;
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
async function getTaken(days: string[]): Promise<Taken[]> {
  // The first read fails, and so does its twin in a development build. A press on the button gets through.
  const at = performance.now();
  opened ??= at;
  await pause(700);
  if (at - opened < 300) throw new Error("offline");
  return demoTaken(CALE, days);
}
async function onBook(): Promise<string> {
  await pause(900);
  if (tries++ === 0) throw new Error("The bank said no this time. Nothing was taken, and what you typed is still here.");
  return "BC-118";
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

  if (where === "frame") return <SeaBathTemplate bath={CALE} getTaken={getTaken} onBook={onBook} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="A stair with half a sea preview" src={`/preview/template-sea-bath/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
