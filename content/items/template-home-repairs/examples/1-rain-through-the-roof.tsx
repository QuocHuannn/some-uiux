"use client";

import { useEffect, useState } from "react";
import { HomeRepairsTemplate } from "@/components/ui/some-uiux/blocks/templates/home-repairs/home-repairs";
import { demoDiary, type Crew, type DiarySlot, type VisitRequest } from "@/components/ui/some-uiux/blocks/templates/home-repairs/home-repairs-data";

export const title = "Rain through the roof";
export const flush = true;

/** Another trade: roofers in Cork, half-day windows, euro. The rain comes through a ceiling instead of a joint. */
const WEEK = ["mon", "tue", "wed", "thu", "fri"] as const;
const ROOFERS: Crew = {
  name: "Crowley Slate",
  what: "Roofers in Cork. A father, a daughter and a very long ladder.",
  headline: "Count the rain in your bedroom.",
  lead: "Put something under it and tap along. We’ll tell you how long you can sleep before it needs emptying, and when we can be on the roof.",
  timeZone: "Europe/Dublin",
  locale: "en-IE",
  currency: "EUR",
  // 020 91 is the range Ireland keeps free for made-up numbers.
  contact: { phone: "020 910 0163", href: "tel:+353209100163", email: "office@crowleyslate.example", country: "IE" },
  scene: "ceiling",
  drip: { ask: "Press the button every time a drop falls.", button: "Drip", note: "Counted as if the rain never stops. Even here, it does.", running: "It’s pouring in", guess: 12 },
  problems: [
    {
      id: "rain",
      label: "Rain is coming in",
      line: "A stain, a drip, or a wet wall upstairs.",
      drips: true,
      minutes: [60, 120],
      parts: [1500, 6000],
      does: "Go up, find where it gets in, and close it. The hole is usually higher up than the stain.",
      shots: ["The stain, with something beside it for size", "The roof above it, from the street or the garden", "The attic, if there’s a hatch and a light"],
      questions: [
        {
          id: "roof",
          ask: "What is on your roof?",
          options: [
            { id: "slate", label: "Slate", minutes: [0, 60], parts: [0, 5000] },
            { id: "tile", label: "Concrete or clay tiles", minutes: [0, 45], parts: [0, 3000] },
            { id: "flat", label: "It’s flat", minutes: [30, 120], parts: [3000, 14000], note: "A patch holds a few years. We’ll say so if the whole sheet is done for." },
          ],
        },
        {
          id: "near",
          ask: "Is it near a chimney or a skylight?",
          hint: "Look at the outside wall: is the chimney on this side?",
          options: [
            { id: "no", label: "No" },
            { id: "yes", label: "Yes", minutes: [30, 120], parts: [4000, 12000], note: "Then it’s most likely the lead around it, not the roof." },
          ],
        },
        {
          id: "storeys",
          ask: "How high is the house?",
          options: [
            { id: "one", label: "One storey" },
            { id: "two", label: "Two", minutes: [0, 30] },
            { id: "three", label: "Three or more", refuse: { title: "Too high for our ladder.", text: "Three storeys need scaffolding, and that’s a bigger firm than us. Ask for the scaffold as its own line on the quote, and get two quotes." } },
          ],
        },
      ],
    },
    {
      id: "slipped",
      label: "Slates have come down",
      line: "On the path, or hanging in the gutter.",
      minutes: [60, 120],
      parts: [1000, 4000],
      does: "Put back what’s whole, replace what isn’t, and check the ones around it.",
      shots: ["What fell, next to a shoe", "The gap, from the ground"],
      questions: [
        {
          id: "many",
          ask: "How many?",
          options: [
            { id: "few", label: "Up to five" },
            { id: "more", label: "More than five", minutes: [60, 150], parts: [4000, 16000] },
          ],
        },
      ],
    },
    {
      id: "gutter",
      label: "The gutter overflows",
      line: "Water down the wall, or a small garden growing up there.",
      minutes: [45, 90],
      parts: [0, 1500],
      does: "Clean it by hand, bag what comes out, and run a hose through to see it work.",
      shots: ["The whole gutter from the ground", "Where the water comes over"],
      questions: [
        {
          id: "length",
          ask: "Front, back or both?",
          options: [
            { id: "one", label: "One side" },
            { id: "both", label: "Both", minutes: [30, 60] },
          ],
        },
      ],
    },
  ],
  rates: { first: 9500, quarter: 1900, text: "The first hour with the drive and the ladder, then by the quarter of an hour. Slates and lead at what we pay plus 10%. VAT is in every number here.", promise: "If it’s worse than it looked from the ground, we take photos up there, come down and show you before we go on." },
  office: WEEK.map((day) => ({ day, start: "08:00", end: "17:30" })),
  late: { hours: [...WEEK.map((day) => ({ day, start: "17:30", end: "20:00" })), { day: "sat", start: "09:00", end: "18:00" }, { day: "sun", start: "09:00", end: "18:00" }], onHolidays: [{ start: "10:00", end: "16:00" }], first: 16000, quarter: 2600 },
  holidays: [
    { from: "2026-12-25", to: "2026-12-26", name: "Christmas" },
    { from: "2027-01-01", name: "New Year’s Day" },
    { from: "2027-02-01", name: "St Brigid’s Day" },
    { from: "2027-03-17", name: "St Patrick’s Day" },
    { from: "2027-03-29", name: "Easter Monday" },
  ],
  windows: [
    { days: [...WEEK], from: "08:30", to: "10:30" },
    { days: [...WEEK], from: "12:30", to: "14:30" },
  ],
  crews: 1,
  closes: 120,
  longJob: 210,
  cancel: { until: "17:00", fee: 4000, why: "by then the ladder is on the van and the day is planned around you" },
  area: { text: "We work inside the city and out as far as Ballincollig, Blarney and Carrigaline: Eircodes that start with T12, T23, P31 or P43.", codes: ["T12", "T23", "P31", "P43"], label: "Eircode", example: "T12 AB34", problem: "That’s outside our round. We work in T12, T23, P31 and P43." },
  photos: { by: "14:00", ready: "17:30", late: "12:00" },
  urgentTitle: "If it’s coming down",
  asleep: "Follow the steps here, and stay off the roof.",
  urgent: [
    { id: "inside", title: "Rain is pouring in", steps: ["Move what matters, and put down everything that holds water.", "Don’t go up. Not on the roof, not on a ladder, not in wind or rain or in the dark.", "Ring us. When it’s too wild to climb, we come with sheeting as soon as it eases."] },
    { id: "ceiling", title: "The ceiling is bulging", steps: ["Get everybody out from under it, and shut the door.", "Turn the electricity off at the fuse board, if you can reach it safely.", "Don’t poke it. Wet plaster is heavy and comes down all at once. Ring us."] },
    { id: "electric", title: "Water is near lights or sockets", steps: ["Don’t touch anything electric that is wet, and don’t use the switches.", "Is the fuse board dry, and can you get to it without stepping in water? Turn the main switch off.", "If not, stay out of that room and ring the network."], call: { label: "ESB Networks", phone: "1800 372 999", href: "tel:1800372999", why: "Free, day and night. Ring them for fallen wires too, and stay well away." } },
    { id: "street", title: "Something may fall in the street", steps: ["Keep people and cars away from under it.", "Somebody in danger, or the road blocked? Ring 112 or 999.", "Then ring us, and tell us which side of the house."] },
  ],
  about: {
    title: "Who’s on the ladder",
    text: ["The same two people who look at your photos. If it’s blowing over 40 km/h we don’t climb, and we ring you by eight that morning."],
    people: [
      { name: "Tadhg Crowley", line: "Slate since 1989. Can tell you who did your roof last time, and what he thinks of it." },
      { name: "Aoibhe Crowley", line: "Lead, skylights and the diary. She answers the phone." },
    ],
  },
  small: "Crowley Slate is made up, and so is its number. The emergency numbers are real.",
};

/** It shows what a quiet demo would hide: the first photo doesn’t go up, and the first time somebody picks has just gone. */
let lost: DiarySlot | null = null;
let failed = false;
const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const getDiary = async (from: string) => {
  await pause(700);
  return demoDiary(ROOFERS, from).map((s) => (lost && s.day === lost.day && s.from === lost.from ? { ...s, left: 0 } : s));
};
const onBook = async (r: VisitRequest) => {
  await pause(900);
  if (!lost) {
    lost = r.slot;
    throw new Error("Somebody booked that time a moment ago. What you typed is still here: pick another time above.");
  }
  return "CS-0412";
};
const onPhoto = async (_: File, onProgress: (share: number) => void) => {
  for (let i = 1; i <= 5; i++) {
    await pause(160);
    onProgress(i / 5);
    if (!failed && i === 3) {
      failed = true;
      throw new Error("Lost signal");
    }
  }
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

  if (where === "frame") return <HomeRepairsTemplate crew={ROOFERS} getDiary={getDiary} onBook={onBook} onPhoto={onPhoto} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Rain through the roof preview" src={`/preview/template-home-repairs/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
