"use client";

import { useEffect, useRef, useState } from "react";
import { WeddingTemplate } from "@/components/ui/some-uiux/blocks/templates/wedding/wedding";
import type { Household, Reply, Wedding } from "@/components/ui/some-uiux/blocks/templates/wedding/wedding-data";

export const title = "A day in town, answer to change";
export const flush = true;

/** Another couple and another city: one day, a town hall and a noodle bar, a tram instead of a boat. */
const TOWN: Wedding = {
  names: ["Ikram", "Daan"],
  when: "Friday 8 October 2027, Rotterdam",
  headline: "Twenty minutes at the town hall, then noodles.",
  lead: "The people on the steps have said yes. Find your invitation and stand with them.",
  timeZone: "Europe/Amsterdam",
  clock: "Rotterdam time",
  locale: "en-GB",
  deadline: "2027-09-10",
  contact: { name: "Daan’s brother Joost", phone: "+31 6 5550 1783", phoneHref: "tel:+31655501783", email: "joost@ikramendaan.example" },
  couple: [
    { skin: "#e8b48f", hair: "scarf", hairColor: "#f7efe0", pose: "flowers", height: 0.96, wear: { fine: { cut: "gown", main: "#fffdf8", second: "#e7c98a" }, warm: { cut: "raincoat", main: "#fffdf8", second: "#c4371c" }, swim: { cut: "bathrobe", main: "#fffdf8", second: "#c4371c" } } },
    { skin: "#f3cdb0", hair: "fringe", hairColor: "#c98f3c", glasses: true, pose: "wave", height: 1.08, wear: { fine: { cut: "suit", main: "#1f5f52", second: "#1f5f52" }, warm: { cut: "jumper", main: "#d9512f", second: "#f1e7d2" }, swim: { cut: "trunks", main: "#1f5f52", second: "#f1e7d2" } } },
  ],
  events: [
    { id: "hall", tab: "Town hall", name: "The town hall", day: "2027-10-08", start: "11:30", end: "12:30", place: "Coolsingel, the main steps", walk: 5, about: "The room holds forty, so come early and stand close. Photographs on the steps right after.", wear: "Something you like yourself in. The steps are windy.", dress: "fine", scene: "steps", coming: 38 },
    {
      id: "noodles",
      tab: "Noodles",
      name: "Dinner at Lucky Tiger",
      day: "2027-10-08",
      start: "18:00",
      end: "23:30",
      place: "Lucky Tiger, West-Kruiskade",
      walk: 7,
      about: "Our Tuesday place, closed to everyone but us. Shared starters, one bowl each, karaoke behind the curtain.",
      wear: "The same, or whatever you can spill on.",
      dress: "warm",
      scene: "diner",
      coming: 52,
      dishes: [
        { id: "beef", name: "Beef noodle soup", line: "Shin, star anise, pickled greens", notFor: ["vegetarian", "vegan", "gluten"] },
        { id: "tofu", name: "Mapo tofu", line: "No pork, all of the pepper", notFor: ["gluten"] },
        { id: "rice", name: "Aubergine and rice", line: "Black vinegar, garlic, coriander" },
        { id: "plain", name: "Plain noodles", line: "With butter, no questions", child: true, notFor: ["vegan", "gluten", "milk"] },
      ],
    },
  ],
  needs: [
    { id: "vegetarian", label: "Vegetarian" },
    { id: "vegan", label: "Vegan" },
    { id: "pork", label: "Pork" },
    { id: "gluten", label: "Gluten" },
    { id: "milk", label: "Milk" },
    { id: "peanut", label: "Peanut" },
    { id: "alcohol", label: "Alcohol" },
  ],
  travel: {
    title: "One tram does it",
    lead: "Tram 23 stops at Kruiskade, near both. These are the ones that matter from Centraal; in between there is one every ten minutes.",
    vehicles: "Trams",
    from: "Centraal",
    to: "Kruiskade",
    landing: "the tram stop",
    lands: "Gets in",
    minutes: 6,
    days: [
      { event: "hall", out: ["10:42", "10:52", "11:02", "11:12", "11:22"], back: ["12:44", "12:54"] },
      { event: "noodles", out: ["17:12", "17:22", "17:32", "17:42", "17:52"], back: ["22:39", "23:39", "00:21"] },
    ],
    legs: [
      { title: "On foot", text: "Everything is within twenty minutes of Centraal. Between the two, walk along the Westersingel." },
      { title: "By bike", text: "There are racks behind the town hall. Lucky Tiger has a courtyard; ring the bell." },
      { title: "Steps", text: "The town hall has a lift at the side door. Tell Joost and he’ll meet you there." },
    ],
  },
  stays: {
    title: "If you’re staying over",
    lead: "We have not blocked a whole hotel. These two know about us.",
    say: "Ikram and Daan",
    list: [
      { name: "Hotel Maaszicht", line: "Plain rooms, a good breakfast, ten minutes from the noodles.", price: "€118 a room", far: "Tram 23, four stops", held: { rooms: 6, until: "2027-09-17" }, phone: "+31 10 555 0164", phoneHref: "tel:+31105550164" },
      { name: "Joost’s sofa", line: "It folds out. There is a cat.", price: "Free", far: "Fifteen minutes by bike", phone: "+31 6 5550 1783", phoneHref: "tel:+31655501783" },
    ],
  },
  notes: [
    { title: "Presents", text: "We’re saving for a bathroom without mushrooms in it. There’s a box by the till." },
    { title: "Between two and six", text: "Nothing is planned. We’ll be asleep. The Kunsthal is good." },
    { title: "Children", text: "Welcome all day. The karaoke is theirs until nine." },
    { title: "Drinks", text: "There’s beer and there’s a proper list without alcohol. Nobody will ask." },
  ],
  missed: "Next time, noodles with just the four of us.",
};

const FAMILY: Household = {
  code: "TIJGER 23",
  events: ["hall", "noodles"],
  guests: [
    { id: "leila", name: "Leila Haddad", short: "Leila", look: { skin: "#c98d63", hair: "curls", hairColor: "#2a1d1a", pose: "hip", wear: { fine: { cut: "dress", main: "#3b63b0", second: "#f0c24a" }, warm: { cut: "jumper", main: "#f0b32e", second: "#8a3440" }, swim: { cut: "bathrobe", main: "#f1ece2", second: "#4f78b8" } } } },
    { id: "bram", name: "Bram Verhoeven", short: "Bram", look: { skin: "#f3cdb0", hair: "crop", hairColor: "#8a5a30", beard: true, pose: "down", height: 1.05, wear: { fine: { cut: "shirt", main: "#f0d9d2", second: "#5a3f57" }, warm: { cut: "dungarees", main: "#3b5a86", second: "#efe6d3" }, swim: { cut: "trunks", main: "#3f7d63", second: "#f3efe6" } } } },
    { id: "noor", name: "Noor Verhoeven", short: "Noor", child: true, look: { skin: "#e8b48f", hair: "braids", hairColor: "#4b2f20", child: true, pose: "wave", wear: { fine: { cut: "dress", main: "#d9512f", second: "#f3cf6b" }, warm: { cut: "raincoat", main: "#c2417a", second: "#f3cf6b" }, swim: { cut: "bathrobe", main: "#f0b32e", second: "#b5402c" } } } },
    { id: "yara", name: "Yara Verhoeven", short: "Yara", child: true, look: { skin: "#e8b48f", hair: "bob", hairColor: "#4b2f20", child: true, height: 0.86, pose: "down", wear: { fine: { cut: "dress", main: "#2f7a72", second: "#f3cf6b" }, warm: { cut: "jumper", main: "#d9512f", second: "#f1e7d2" }, swim: { cut: "bathrobe", main: "#f0b32e", second: "#b5402c" } } } },
  ],
};

const ANSWER: Reply = {
  answers: { leila: { hall: "yes", noodles: "yes" }, bram: { hall: "no", noodles: "yes" }, noor: { hall: "yes", noodles: "yes" }, yara: { hall: "yes", noodles: "no" } },
  dishes: { leila: "tofu", bram: "beef", noor: "plain" },
  needs: { leila: { tags: ["pork", "alcohol"], other: "" }, noor: { tags: ["peanut"], other: "Serious. We carry a pen." } },
  names: {},
  email: "leila@haddad.example",
  note: "Yara sleeps at seven, her grandmother has her that evening.",
};

/** The evening before the last day. */
const NOW = new Date("2027-09-09T18:00:00Z");

/**
 * What the link in the confirmation opens: a family that has answered and wants to change something, one day before
 * answers close. The first attempt to send fails, so the page shows that nothing typed is lost.
 */
export default function Example() {
  const failed = useRef(false);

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

  if (where === "frame") return (
    <WeddingTemplate
      wedding={TOWN}
      now={NOW}
      defaultFound={{ household: FAMILY, reply: ANSWER }}
      onReply={async () => {
        await new Promise((done) => setTimeout(done, 900));
        if (failed.current) return;
        failed.current = true;
        throw new Error("The connection dropped before we had it. Your changes are still here, and your old answer stands until this one arrives.");
      }}
    />
  );
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Wedding preview" src={`/preview/template-wedding/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
