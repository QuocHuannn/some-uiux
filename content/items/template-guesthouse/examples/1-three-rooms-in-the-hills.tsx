"use client";

import { useEffect, useState } from "react";
import { GuesthouseTemplate, type StayRequest } from "@/components/ui/some-uiux/blocks/templates/guesthouse/guesthouse";
import { demoTaken, type House, type Taken } from "@/components/ui/some-uiux/blocks/templates/guesthouse/guesthouse-data";

export const title = "Three rooms in the hills";
export const flush = true;

/** Another house: three rooms above Đà Lạt, prices in đồng, a week at Tết with rules of its own. The book fails to open once, and the first booking comes a moment too late. */
const PINE: House = {
  name: "Nhà Mền",
  what: "Three rooms and a kitchen garden above Đà Lạt",
  locale: "en-GB",
  currency: "VND",
  timeZone: "Asia/Ho_Chi_Minh",
  headline: "Three blankets, one hill.",
  lead: "It gets down to twelve degrees at night, so the blankets here are not for show. Pick the nights you want to be under one.",
  rooms: [
    {
      id: "cedar",
      name: "The Pine Room",
      short: "Pine Room",
      where: "Upstairs, at the back",
      text: "Pine boards, pine table, and forty pines outside the window. Mornings are fog until nine. There is a heater, and a hot-water bottle in a knitted sleeve.",
      beds: "One double bed",
      bath: "Shower room, hot water from the roof",
      sleeps: 2,
      rate: { week: 620000, weekend: 760000 },
      min: 1,
      quilt: { block: "steps", ground: ["#d9ecd2", "#8cc29a"], pieces: ["#1d5b46", "#e2603b"] },
    },
    {
      id: "garden",
      name: "The Garden Room",
      short: "Garden Room",
      where: "Ground floor, door onto the beds of lettuce",
      text: "The largest, for a family or for four friends who still like each other. Somebody waters the strawberries at six and will try not to look in.",
      beds: "Two double beds",
      bath: "Shower room with a stool, no step",
      sleeps: 4,
      rate: { week: 980000, weekend: 1180000 },
      min: 2,
      noStairs: true,
      quilt: { block: "nine", ground: ["#ffd9e0", "#f59bb0"], pieces: ["#7b2d8e", "#ffc53d"] },
    },
    {
      id: "attic",
      name: "The Radio Room",
      short: "Radio Room",
      where: "Attic, up a ladder",
      text: "My grandfather repaired radios up here and three of them still work. One narrow bed, one lamp, and the best signal in the house.",
      beds: "One single bed",
      bath: "Shared with the Pine Room",
      sleeps: 1,
      rate: { week: 340000, weekend: 400000 },
      min: 1,
      latest: "21:00",
      latestWhy: "The ladder comes down into the family’s kitchen.",
      quilt: { block: "diamond", ground: ["#cfe3ff", "#7fb0f0"], pieces: ["#1f3f8f", "#ff7a3c"] },
    },
  ],
  seasons: [{ name: "Tết", from: "02-04", to: "02-12", times: 1.3, min: 3 }],
  closed: [{ from: "2027-02-05", to: "2027-02-06", why: "We’re with our own family for Tết." }],
  arrive: {
    from: "14:00",
    staffed: "21:30",
    last: "23:00",
    early: "The room is ready at 14:00. Bags go under the stairs, and there’s tea.",
    late: "The gate is on the latch and the hall lamp is on. Your name is on your door.",
  },
  leave: "11:30",
  long: { nights: 5, off: 0.12 },
  taxNote: "Tax and breakfast are in every price.",
  free: { days: 3, time: "20:00" },
  ahead: 84,
  party: 6,
  included: [
    { q: "Breakfast", a: "Noodle soup or eggs and bread, from 6:30 to 9:00, on the terrace unless the fog is indoors." },
    { q: "Motorbikes", a: "There’s a roof and a tap for them. We don’t rent any, but the man at the bottom of the hill does." },
    { q: "Children", a: "Welcome, and so is their noise until nine. The attic ladder is not for anybody under ten." },
  ],
  ways: [
    { how: "From the bus station", text: "Twenty minutes by taxi. Say the pagoda with the blue roof; we’re the second gate after it." },
    { how: "By motorbike", text: "The last two hundred metres are gravel, and steep. First gear." },
  ],
  address: "Second gate above the blue pagoda, Đà Lạt",
  contact: { email: "ngu@nhamen.example", host: "Vy" },
  cardHint: "This is a demo: no card is charged. 4242 4242 4242 4242 is a number that works. The first try finds the nights gone.",
  reviews: [],
};

let opened: number | null = null;
let sold: Taken[] = [];
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
async function getTaken(from: string, to: string): Promise<Taken[]> {
  // The first read fails, and so does its twin in a development build. A press on Try again gets through.
  const at = performance.now();
  opened ??= at;
  await pause(700);
  if (at - opened < 300) throw new Error("offline");
  return [...demoTaken(PINE, from, to), ...sold];
}
async function onBook(stay: StayRequest): Promise<string> {
  await pause(900);
  if (!sold.length) {
    sold = stay.pieces.slice(0, 1);
    throw new Error("Somebody booked these nights a minute before you. Nothing was taken from your card, and what you typed stays.");
  }
  sold = [...sold, ...stay.pieces];
  return "NM-0611";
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

  if (where === "frame") return <GuesthouseTemplate house={PINE} getTaken={getTaken} onBook={onBook} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Three rooms in the hills preview" src={`/preview/template-guesthouse/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
