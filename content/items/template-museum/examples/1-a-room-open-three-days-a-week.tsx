"use client";

import { useEffect, useState } from "react";
import { MuseumTemplate, type MuseumTemplateProps } from "@/components/ui/some-uiux/blocks/templates/museum/museum";
import { demoDays, type Museum } from "@/components/ui/some-uiux/blocks/templates/museum/museum-data";

export const title = "A room open three days a week";
export const flush = true;

/** A private collection in one room: eight people an hour, three days a week, so most hooks are bare. */
const SLOTENKAMER: Museum = {
  name: "Slotenkamer",
  what: "One collector, one room, four hundred locks. Above the bicycle shop. Maastricht.",
  headline: "Three keys a week.",
  lead: "Mr Haenen opens his front room on Friday, Saturday and Sunday. Eight people an hour, because there are eight chairs, and he likes to finish a story.",
  timeZone: "Europe/Amsterdam",
  locale: "en-NL",
  currency: "EUR",
  hours: [
    { day: "fri", start: "13:00", end: "18:00" },
    { day: "sat", start: "11:00", end: "18:00" },
    { day: "sun", start: "11:00", end: "16:00" },
  ],
  holidays: [{ from: "2027-02-05", to: "2027-02-07", name: "Carnival" }],
  entry: { every: 60, last: 60, ahead: 28, party: 6, stay: 60 },
  tickets: [
    { id: "adult", name: "Adult", note: "Coffee included", price: 900 },
    { id: "young", name: "Under 16", note: "Lemonade included", price: 350, child: true },
    { id: "friend", name: "Friend", note: "You paid for the year", price: 0, member: true, bring: "your friend’s card" },
  ],
  events: [
    { id: "sunday", title: "The repair hour", line: "Bring a lock that sticks. Two out of three go home working.", room: "Kitchen table", time: "14:00", minutes: 60, weekdays: [0] },
    { id: "late", title: "Last hour in Limburgish", line: "The same stories, but better.", room: "Front room", time: "17:00", minutes: 60, weekdays: [6] },
  ],
  exhibitions: [],
  objectsLead: "These two go round the room by hand. Here they can’t be dropped.",
  objects: [
    { kind: "wards", title: "Lock from the mill at Lixhe", made: "Forged on the spot, about 1720", text: "The miller had three keys made and gave two of them to people he did not trust. Try them all, and guess which one he kept.", label: "Iron. 240 mm. Number 88", room: "Under the window" },
    { kind: "letters", title: "Bicycle lock with letters", made: "Heerlen, 1958", text: "Four rings and no key. The boy who owned it chose the first thing he saw from the saddle: it was yellow, and it was on every bend.", label: "Chromed steel. 90 mm. Number 301", room: "On the radiator", word: "SIGN" },
  ],
  visit: {
    address: "Wycker Pastoorstraat 212, Maastricht",
    ways: [
      { how: "Train", text: "Five minutes from the station, straight on until the bicycles." },
      { how: "Stairs", text: "Nineteen, steep, with a rope. There is no lift, and we are sorry." },
    ],
    good: [
      { q: "If you’re late", a: "Ring the lower bell twice. He won’t start again, but he will let you in." },
      { q: "The cat", a: "Is called Latch by the visitors and Minoes by everybody else." },
    ],
  },
  contact: { phone: "+31 43 555 01 88", phoneHref: "tel:+31435550188", email: "bel@slotenkamer.example" },
  cardHint: "This is a demo, and no card is charged. 4242 4242 4242 4242 works; 4000 0000 0000 0002 is refused.",
};
const NOW = new Date("2027-01-28T09:10:00Z");

/** The desk of this example: it does not answer the first time, and somebody is quicker than the first booking. */
function slowDesk(): Pick<Required<MuseumTemplateProps>, "getDays" | "onBook"> {
  let asked = 0;
  let raced: string | null = null;
  return {
    getDays: async (from, to) => {
      // Offline for the first answer, however often a first render asks for it.
      const at = performance.now();
      asked ||= at;
      await new Promise((done) => setTimeout(done, 700));
      if (at - asked < 300) throw new Error("offline");
      // Eight chairs: seven for anybody, and one kept for a friend.
      return demoDays(SLOTENKAMER, from, to, 7, 1).map((d) => ({ ...d, slots: d.slots.map((s) => (`${d.day} ${s.time}` === raced ? { ...s, left: 0, held: 0 } : s)) }));
    },
    onBook: async (visit) => {
      await new Promise((done) => setTimeout(done, 900));
      if (!raced) {
        raced = `${visit.day} ${visit.time}`;
        throw new Error("Four people from Tongeren were a second faster, and that hour is full now. Nothing was paid.");
      }
      return "SK-0214";
    },
  };
}

export default function Example() {
  const [desk] = useState(slowDesk);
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

  if (where === "frame") return <MuseumTemplate museum={SLOTENKAMER} now={NOW} {...desk} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Slotenkamer preview" src={`/preview/template-museum/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
