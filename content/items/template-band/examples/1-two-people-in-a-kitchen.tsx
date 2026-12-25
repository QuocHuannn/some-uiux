"use client";

import { useEffect, useState } from "react";
import { BandTemplate } from "@/components/ui/some-uiux/blocks/templates/band/band";
import { TOWNS, type Band, type Room, type Show, type Town } from "@/components/ui/some-uiux/blocks/templates/band/band-data";
import { addDays } from "@/components/ui/some-uiux/blocks/templates/band/band-utils";
import type { Song } from "@/components/ui/some-uiux/blocks/templates/band/music";

export const title = "Two people in a kitchen";
export const flush = true;

/** The other end of the trade: a harmonium and a plucked cello, in rooms for thirty. Same page, other songs, other paper. */
const SONGS: Song[] = [
  {
    id: "pilot",
    title: "Pilot Light",
    note: "Written in February, about February.",
    bpm: 66,
    beats: {},
    sections: {
      a: {
        chords: "Am Em F C Am Em F G",
        organ: "================",
        guitar: "a2:4 e3:4 c4:4 b3:4|g2:4 e3:4 b3:8|f2:4 c3:4 a3:4 c4:4|e3:4 g3:4 c4:8|a2:4 e3:4 c4:4 e4:4|g2:4 e3:4 b3:4 g3:4|f2:4 c3:4 a3:4 f3:4|g2:4 d3:4 b3:8",
      },
      b: {
        chords: "F C G Am F C E E",
        organ: "a4:8 c5:8|g4:12 e4:4|d5:8 b4:8|c5:16|a4:8 f5:8|e5:12 c5:4|b4:8 g#4:8|b4:16",
        guitar: "f2:4 a3:4 c4:8|c3:4 e3:4 g3:8|g2:4 d3:4 b3:8|a2:4 e3:4 c4:8|f2:4 a3:4 c4:8|c3:4 g3:4 e4:8|e2:4 b2:4 g#3:8|e2:4 b2:4 e3:4 g#3:4",
      },
      end: { chords: "Am", organ: "================", guitar: "a2:4 e3:4 a3:8" },
    },
    form: "a b a end",
  },
  {
    id: "drawer",
    title: "The Drawer with Everything in It",
    note: "String, a key, two birthday candles, a map of Porto.",
    bpm: 104,
    beats: {},
    sections: {
      a: {
        chords: "C G Am F C G F C",
        organ: "x.....x...x.....",
        guitar: "c3:2 g3:2 e4:2 g3:2 c3:2 g3:2 d4:2 g3:2|g2:2 d3:2 b3:2 d3:2 g2:2 d3:2 g3:2 b3:2|a2:2 e3:2 c4:2 e3:2 a2:2 e3:2 b3:2 c4:2|f2:2 c3:2 a3:2 c3:2 f2:2 c3:2 a3:2 g3:2|c3:2 g3:2 e4:2 g3:2 c3:2 g3:2 d4:2 e4:2|g2:2 d3:2 b3:2 d3:2 g2:2 d3:2 g3:2 b3:2|f2:2 c3:2 a3:2 c4:2 f2:2 c3:2 a3:4|c3:2 g3:2 e4:2 g3:2 c4:8",
      },
      b: {
        chords: "Am Em F G Am Em F G",
        organ: "c5:6 d5:2 e5:8|b4:8 g4:8|a4:6 b4:2 c5:8|d5:12 b4:4|c5:6 d5:2 e5:8|g5:8 e5:8|f5:6 e5:2 c5:8|b4:8 d5:8",
        guitar: "a2:4 e3:4 a3:8|e2:4 b2:4 g3:8|f2:4 c3:4 a3:8|g2:4 d3:4 b3:8",
      },
      end: { chords: "F C", organ: "================", guitar: "f2:4 c3:4 a3:8|c3:4 g3:4 c4:8" },
    },
    form: "a b a end",
  },
];
const KITCHEN: Room = { width: 6.4, depth: 7.4, stage: [3.2, 1.5], bar: [0, 2.2, 0.7, 3.4], door: 0.76, tail: 0.32, note: "A kitchen. The cooker is off." };
const LOFT: Room = { width: 8.6, depth: 10.5, stage: [3.6, 1.6], pillars: [[2.6, 5.2, 0.16], [6, 5.2, 0.16]], door: 0.3, tail: 0.5, note: "A hayloft, swept." };
const CHAPEL: Room = { width: 7.2, depth: 14, stage: [4.4, 2.4], door: 0.5, tail: 1.9, note: "Quakers lent it. Nobody claps between songs." };
const town = (name: string, country: string, lat: number, lon: number): Town => ({ name, country, lat, lon });
const night = (today: string, inDays: number, s: Omit<Show, "id" | "day" | "doors" | "on">): Show => ({ ...s, id: `${s.town.name.toLowerCase()}-${inDays}`, day: addDays(today, inDays), doors: "19:00", on: "19:45" });
const getShows = async (today: string): Promise<Show[]> => {
  await new Promise((done) => setTimeout(done, 400));
  return [
    night(today, 3, { town: town("Cork", "Ireland", 51.9, -8.47), timeZone: "Europe/Dublin", venue: "Aoife’s kitchen", address: "Sent with the ticket", room: KITCHEN, capacity: 28, sold: 28, waiting: 5, price: 1400 }),
    night(today, 9, { town: town("Galway", "Ireland", 53.27, -9.06), timeZone: "Europe/Dublin", venue: "The hayloft at Corrib Farm", address: "Third gate after the bridge", room: LOFT, capacity: 45, sold: 21, price: 1400 }),
    night(today, 10, { town: town("Limerick", "Ireland", 52.66, -8.63), timeZone: "Europe/Dublin", venue: "The meeting house", address: "Lower Quarry Lane", room: CHAPEL, capacity: 60, sold: 57, price: 1600 }),
    night(today, 24, { town: town("Bristol", "United Kingdom", 51.45, -2.59), timeZone: "Europe/London", venue: "Marcus and Bea’s kitchen", address: "Sent with the ticket", room: KITCHEN, capacity: 28, sold: 9, price: 1400 }),
  ];
};
const SLOW_LAMPS: Band = {
  name: "Slow Lamps",
  what: "Harmonium and plucked cello, for rooms with a kettle. Cork.",
  headline: "Mind the kettle.",
  lead: "Two of us, a few of you, and a room that was built for something else, seen from above. The cross is where you’d stand. Move over to the harmonium and it gets louder.",
  locale: "en-IE",
  currency: "EUR",
  home: town("Cork", "Ireland", 51.9, -8.47),
  members: [
    { id: "nuala", name: "Nuala", part: "organ", plays: "Harmonium", at: [0.24, 0.5] },
    { id: "teju", name: "Tejumade", part: "guitar", plays: "Cello", at: [0.78, 0.58] },
  ],
  record: { title: "Kitchens, Vol. 1", year: 2026, text: "Two songs on a tape, both sides the same, so you never have to rewind.", made: "Copied at home in real time, forty-one so far." },
  songs: SONGS,
  shows: [],
  towns: TOWNS.filter((t) => ["Dublin", "London", "Paris", "Amsterdam"].includes(t.name)),
  items: [{ id: "tape", name: "Kitchens, Vol. 1", picture: "cassette", line: "The tape. Comes with a drawing of a kitchen, never the same one twice.", price: 900, variants: [{ id: "one", name: "Tape", stock: 4 }], most: 2 }],
  itemsLead: "We only make the one thing. Buy it with a ticket and we’ll hand it to you.",
  tickets: { perOrder: 2, fee: "Two each at most, because it’s a kitchen." },
  post: [
    { id: "ie", name: "Ireland", price: 250 },
    { id: "eu", name: "Everywhere else", price: 600 },
  ],
  about: {
    text: "We started playing in kitchens because the pubs were too loud for a cello without an amplifier. The host gets a free concert and we get dinner. If yours holds twenty people, write to us.",
    facts: [
      { q: "Shoes?", a: "Off, usually. Wear good socks." },
      { q: "Children?", a: "Yes, and the harmonium may be pumped afterwards." },
      { q: "How loud?", a: "You’ll hear the fridge." },
      { q: "Can’t make it?", a: "Tell us by noon. Somebody on the list lives round the corner." },
    ],
  },
  contact: { booking: "We book ourselves", email: "lamps@slowlamps.example" },
  cardHint: "This is a demo, and no card is charged. 4242 4242 4242 4242 works; 4000 0000 0000 0002 is refused.",
  paper: { light: "#a9d6c8", lightInk: "#0c211c", dark: "#0b1a17", darkInk: "#dff3ec" },
};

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

  if (where === "frame") return <BandTemplate band={SLOW_LAMPS} getShows={getShows} defaultShow="galway-9" />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Slow Lamps preview" src={`/preview/template-band/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
