"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MagazineTemplate } from "@/components/ui/some-uiux/blocks/templates/magazine/magazine";
import type { ArtMap, ArtProps } from "@/components/ui/some-uiux/blocks/templates/magazine/magazine-art";
import type { Magazine } from "@/components/ui/some-uiux/blocks/templates/magazine/magazine-data";
import type { Place } from "@/components/ui/some-uiux/blocks/templates/magazine/magazine-utils";

export const title = "A night workers' zine, half read";
export const flush = true;

const box = (w: number, h: number, { fit = "meet", className }: ArtProps) => ({ viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: `xMidYMax ${fit}`, className, "aria-hidden": true, focusable: false }) as const;

/** A block of flats at ten past three. One kitchen is up. */
function Flats(p: ArtProps) {
  return (
    <svg {...box(1000, 560, p)}>
      <path d="M60 560V190h250V90h360v130h270v340Z" fill="currentColor" />
      <g fill="none" stroke="var(--spot)" strokeWidth="4" opacity="0.55">
        {Array.from({ length: 5 }, (_, r) => Array.from({ length: 6 }, (_, c) => <rect key={`${r}-${c}`} x={336 + c * 54} y={122 + r * 84} width="34" height="50" />))}
        {Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 }, (_, c) => <rect key={`l${r}-${c}`} x={86 + c * 54} y={222 + r * 84} width="34" height="50" />))}
        {Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 }, (_, c) => <rect key={`r${r}-${c}`} x={706 + c * 56} y={250 + r * 80} width="34" height="48" />))}
      </g>
      <rect x="496" y="288" width="38" height="54" fill="var(--plate)" />
      <path d="M506 342v-16h14v16ZM520 330q9 0 9 6" fill="currentColor" stroke="currentColor" strokeWidth="2" />
      <path d="M496 342 380 560h270L534 342Z" fill="var(--plate)" opacity="0.28" />
      <circle cx="838" cy="96" r="44" fill="var(--plate)" />
      <circle cx="858" cy="84" r="42" fill="var(--spot)" />
    </svg>
  );
}

function Kettle(p: ArtProps) {
  return (
    <svg {...box(520, 520, p)}>
      <path d="M130 440q-14-190 130-190t130 190Z" fill="currentColor" />
      <path d="M170 262q90-150 180 0" fill="none" stroke="currentColor" strokeWidth="18" />
      <path d="M380 340q56-8 74-70l-28-10q-14 36-56 40Z" fill="currentColor" />
      <circle cx="260" cy="244" r="15" fill="var(--spot)" stroke="currentColor" strokeWidth="7" />
      <path d="M176 410q4-96 62-124" fill="none" stroke="var(--spot)" strokeWidth="12" strokeLinecap="round" />
      <path d="M462 226q-26-30 0-58t0-60M430 206q-18-22 0-42t0-42" fill="none" stroke="var(--spot)" strokeWidth="11" strokeLinecap="round" />
      <path d="M60 448h400" stroke="currentColor" strokeWidth="14" />
    </svg>
  );
}

function NightBus(p: ArtProps) {
  return (
    <svg {...box(640, 480, p)}>
      <path d="M0 418h640" stroke="currentColor" strokeWidth="9" />
      <path d="M592 214 640 190v190l-48-60Z" fill="var(--spot)" />
      <path d="M56 116q0-26 26-26h476q34 0 38 36l10 246q0 20-20 20H76q-20 0-20-20Z" fill="currentColor" />
      <g fill="var(--spot)">
        <path d="M86 132h92v104H86ZM194 132h92v104h-92ZM302 132h92v104h-92ZM484 132h72l12 128h-84Z" />
      </g>
      <path d="M410 132h58v240h-58Z" fill="none" stroke="var(--spot)" strokeWidth="6" />
      <circle cx="240" cy="188" r="17" fill="currentColor" />
      <path d="M212 236q0-30 28-30t28 30Z" fill="currentColor" />
      {[164, 484].map((x) => (
        <circle key={x} cx={x} cy="392" r="36" fill="var(--plate)" stroke="currentColor" strokeWidth="13" />
      ))}
    </svg>
  );
}

function Loaves(p: ArtProps) {
  return (
    <svg {...box(520, 520, p)}>
      <path d="M40 60h440v380H40Z" fill="currentColor" />
      <path d="M84 236q0-128 176-128t176 128v64H84Z" fill="var(--spot)" />
      <g fill="currentColor">
        <path d="M112 290q0-52 58-52t58 52ZM204 290q0-52 58-52t58 52ZM296 290q0-52 58-52t58 52Z" stroke="var(--spot)" strokeWidth="6" />
      </g>
      <path d="M84 350h352v52H84Z" fill="none" stroke="var(--spot)" strokeWidth="6" />
      <path d="M0 448h520" stroke="currentColor" strokeWidth="14" />
    </svg>
  );
}

const ART: ArtMap = { flats: Flats, kettle: Kettle, bus: NightBus, loaves: Loaves };

const SECOND_KETTLE: Magazine = {
  name: "2nd Kettle",
  about: "A zine by and for people who work while the rest sleep",
  issue: { number: 3, theme: "Ten past three", date: "October 2026", next: "Issue 4 is about going home. It is out when we have slept.", spot: ["#8ecbff", "#0d1626"] },
  locale: "en-IE",
  currency: "EUR",
  front: { lead: "ten-past-three", second: "last-bus", third: "break-room", shorts: ["four-hundred-loaves"], shortsTitle: "While the kettle boils", older: [] },
  tips: "The break rooms started as a letter.",
  tryThese: ["bus", "bread", "kettle", "sleep"],
  articles: [
    {
      id: "ten-past-three",
      title: "Ten past three",
      standfirst: "Every night shift has a floor. We asked eleven people what they do when they hit it.",
      by: "Siobhán Adeyemi",
      section: "Nights",
      issue: 3,
      art: "flats",
      tags: ["tired", "sleep", "coffee", "hospital"],
      body: [
        { p: "You do not notice it coming. At two you are fine, you are even funny. Then it is ten past three, and somebody has put a wet coat on you from the inside." },
        { p: "Marek, who watches a dam, walks to the end of it and back. It is 640 metres and he counts the lamps. Rosa, on the children’s ward, washes her hands in cold water up to the elbow. Two people told us, separately, that they eat a tomato.[^1]" },
        { h: "What does not work" },
        { p: "A third coffee. Sitting down “for a minute”. The bright white light somebody from the day shift had put in, which makes everyone look like evidence." },
        { quote: "At ten past three I ring my sister in Melbourne. For her it is lunch. She tells me what she is eating, and I get through.", who: "Tadhg, signal box" },
        { h: "What does" },
        { p: "Another person, mostly. Nearly everyone said so, and nearly everyone said it as if it were a secret. The dam has a phone that rings at a quarter past three every night. It is the man from the next dam down the river. They have been doing it for nine years, and they have never met." },
        { p: "At four it lifts. Nobody can tell you why. You look up, the window has gone from black to dark blue, and you are fine, you are even funny." },
      ],
      notes: ["We tried it. It is the cold and the acid. A cherry tomato is not enough."],
    },
    {
      id: "last-bus",
      title: "The last bus is also the first one",
      standfirst: "The N4 leaves the depot at 01:50 and comes back at 05:20. In between, everyone on it knows everyone.",
      by: "Declan Osman",
      section: "Work",
      issue: 3,
      art: "bus",
      tags: ["driver", "road", "cleaner"],
      body: [
        { p: "Seat by the heater: Mr Quigley, printworks. Two behind him: the three cleaners from the insurance building, shoes off. Back row: whoever is in love this month." },
        { p: "Fatima has driven the N4 since it began. She does not call out the stops, she calls out the people. “Quigley,” she says at Mill Street, and Mr Quigley wakes up." },
        { p: "Last winter the company wanted to shorten the route by six stops that almost nobody used. Fatima asked them to come and see. A man in a good coat rode along on a Tuesday and counted. At the fourth of the six stops one person got on, a baker, with a tray under a cloth. It went round the bus, front to back." },
        { p: "The route is the same as it was. The man in the good coat has been back twice, and he does not count any more." },
      ],
    },
    {
      id: "break-room",
      title: "A fair review of six break rooms",
      standfirst: "Marked for kettle, chair, quiet, and whether the biscuits are a trap.",
      by: "Siobhán Adeyemi",
      section: "Work",
      issue: 3,
      art: "kettle",
      tags: ["tea", "biscuits", "chair"],
      body: [
        { p: "*Airport, cargo side.* Kettle: industrial, two minutes. Chairs: four, one good. The good one belongs to Imelda. You will not be told this." },
        { p: "*Hospital, third floor.* There is a sofa that three generations of nurses have slept on. It has a dent the shape of all of them. Ten out of ten, and do not look underneath." },
        { p: "*Data centre.* Beautiful. Silent. An espresso machine that knows your name. We have never been so lonely." },
        { p: "*Fish market.* No chairs. No kettle. A man called Con with a flask, who pours for everyone in order of age. The best tea in the city." },
        { p: "*Hotel, back stairs.* A window that opens, which is worth more than a sofa. The biscuits are left over from conferences and they are a trap." },
        { p: "*The radio station.* You may only talk while the light is off. It turns out that this is how every room should work." },
      ],
    },
    {
      id: "four-hundred-loaves",
      title: "Four hundred loaves before you are up",
      standfirst: "A list, in order, by the woman who makes them.",
      by: "Oksana Byrne",
      section: "Nights",
      issue: 3,
      art: "loaves",
      tags: ["bread", "baker", "oven"],
      body: [
        { p: "23:40. Lights, radio, oven. In that order, or the radio sulks." },
        { p: "00:15. Yesterday’s dough comes out of the cold. You press it with two fingers and it tells you how the day went." },
        { p: "02:30. The first eighty. The street smells of it now. A taxi stops outside, every night, with its window down, and drives on." },
        { p: "03:10. Tomato." },
        { p: "05:00. All four hundred on the racks, crackling. They do that while they cool. If you turn the radio off it sounds like rain." },
      ],
    },
  ],
  plans: [
    { id: "print", name: "On paper", includes: "Three issues, folded by hand, posted at night", price: 21, per: "a year", print: true, terms: "You pay from the email. It stops by itself after a year.", then: "Issue 3 is posted on the next night off." },
    { id: "digital", name: "As a file", includes: "Dark pages, large type, made for a phone at four in the morning", price: 9, per: "a year", print: false, terms: "You pay from the email. It stops by itself after a year.", then: "Once it is paid, issue 3 is on your phone." },
  ],
  postage: [
    { id: "ie", name: "Ireland", price: 0 },
    { id: "else", name: "Anywhere else", price: 9 },
  ],
  why: "It is free to read because half of us do not get a night allowance either. If you do, buy a copy for the break room.",
  email: "awake@secondkettle.example",
  imprint: "Folded on the kitchen table at 14 Mill Street. Black and one blue.",
};

/** A reader who comes back: one piece finished, the lead left in the middle. */
const PLACES: Record<string, Place> = {
  "last-bus": { block: 3, part: 1, share: 1, done: true },
  "ten-past-three": { block: 3, part: 0.6, share: 0.47 },
};

export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const refused = useRef(false);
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

  // The first try fails, so the message and the kept form can be seen. The second goes through.
  const onSubscribe = useCallback(async () => {
    await new Promise((done) => setTimeout(done, 900));
    if (!refused.current) {
      refused.current = true;
      throw new Error("The list is kept on a laptop that has just gone to sleep. We woke it. Press the button once more.");
    }
  }, []);

  if (where === "frame") return <MagazineTemplate magazine={SECOND_KETTLE} art={ART} defaultPlaces={PLACES} onSubscribe={onSubscribe} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Night workers' zine preview" src={`/preview/template-magazine/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
