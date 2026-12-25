"use client";

import { useEffect, useState } from "react";
import { CharityTemplate } from "@/components/ui/some-uiux/blocks/templates/charity/charity";
import type { Charity, Monthly } from "@/components/ui/some-uiux/blocks/templates/charity/charity-data";

export const title = "A monthly gift that failed";
export const flush = true;

/** Another charity on the same line: it lends baby clothes by size, and counts in bundles. */
const SMALL_SIZES: Charity = {
  name: "Small Sizes",
  what: "A library of baby clothes. Take a size, bring it back when it’s too small. Ghent.",
  headline: "Seven weeks. Then the vest doesn’t fit.",
  lead: "We lend clothes for babies in bundles of twelve pieces, one size at a time. When they’re too small you swap them for the next size up. A family that uses us for a year buys almost nothing.",
  timeZone: "Europe/Brussels",
  locale: "en-IE",
  currency: "EUR",
  contact: { name: "Griet", phone: "+32 9 555 01 27", phoneHref: "tel:+3295550127", phoneCountry: "BE", email: "griet@smallsizes.example" },
  registered: "Non-profit, enterprise number 0555.000.127",
  unit: {
    one: "bundle",
    many: "bundles",
    costs: [
      { what: "Washing and mending", amount: 210 },
      { what: "New vests, the only thing we buy", amount: 185 },
      { what: "The shop on Dampoortstraat", amount: 165 },
      { what: "Labels, bags and bike couriers", amount: 90 },
    ],
  },
  fabrics: [
    { kind: "babygrow", main: "#fffdf6", trim: "#ff8a3c" },
    { kind: "bib", main: "#ff9ec0", trim: "#fffdf6" },
    { kind: "babygrow", main: "#f6c945", trim: "#e4552f" },
    { kind: "mitts", main: "#e23f5d", trim: "#ffd0d6" },
    { kind: "shorts", main: "#2fa56f", trim: "#d9f5d0" },
    { kind: "babygrow", main: "#8fd3f5", trim: "#2a2f55" },
    { kind: "socks", main: "#fffdf6", trim: "#e23f5d" },
    { kind: "bib", main: "#b9ecd6", trim: "#2fa56f" },
    { kind: "babygrow", main: "#ff6b4a", trim: "#ffe3d4" },
    { kind: "jumper", main: "#7d5bd0", trim: "#f6c945" },
    { kind: "pyjamas", main: "#ffd98a", trim: "#e4552f" },
  ],
  gift: {
    once: [
      { amount: 700, does: "One size, for one baby" },
      { amount: 2100, does: "The first five months" },
      { amount: 4000, does: "A whole first year" },
      { amount: 8000, does: "A first year for twins" },
    ],
    monthly: [
      { amount: 700, does: "One baby stays in clothes that fit" },
      { amount: 1400, does: "Twins, or two neighbours" },
      { amount: 2100, does: "Three babies, always the right size" },
      { amount: 3400, does: "Five babies, always the right size" },
    ],
    min: 300,
    max: 300000,
    fee: { rate: 0.014, fixed: 25 },
    receipt: { from: 4000, label: "Send me a tax certificate", hint: "It has to carry your address." },
    cardHint: "This is a demo, and no card is charged. 4242 4242 4242 4242 works; 4000 0000 0000 0002 is refused.",
  },
  year: {
    title: "Last year in bundles",
    units: 1840,
    served: "263 babies and one very small dog, once, by mistake",
    income: [
      { from: "44 people who give monthly", amount: 624000 },
      { from: "The city of Ghent", amount: 400000 },
      { from: "Gifts given once", amount: 172000 },
    ],
    note: "Four in five bundles come back whole. The fifth one has met carrots.",
  },
  help: {
    title: "Need clothes?",
    text: "Come in with the baby, or without. Tell us the size, take a bundle, leave a first name. That’s the whole procedure.",
    stops: [
      { weekday: 2, from: "10:00", to: "17:00", place: "The shop, Dampoortstraat" },
      { weekday: 4, from: "13:00", to: "19:30", place: "The shop, Dampoortstraat" },
      { weekday: 6, from: "10:00", to: "13:00", place: "Health centre Brugse Poort, ground floor" },
    ],
  },
  shifts: {
    title: "Sort with us",
    lead: "Six people turn a pile of returned bags into about 9 bundles in a shift. There’s a radio, and a rule about whose music it plays.",
    units: 9,
    closes: 60,
    roles: [
      { id: "desk", name: "Desk", line: "Hand out bundles, find the next size.", needs: "I speak Dutch, or Turkish, or both" },
      { id: "sort", name: "Sorting", line: "By size, then by carrot stains." },
      { id: "mend", name: "Mending", line: "Poppers, mostly. We’ll show you the machine." },
    ],
    bring: "Ring the green bell. Children can come along.",
  },
};

/** Started on the 31st, so February’s was due on the 28th. The bank refused it, and the next try is on Friday. */
const GIFT: Monthly = {
  amount: 2100,
  charge: 2100,
  dayOfMonth: 31,
  last4: "8210",
  reference: "SS-20418",
  name: "Wouter De Smedt",
  next: "2027-03-05",
  failed: { on: "2027-02-28", why: "The bank turned down the card ending 8210." },
};
const NOW = new Date("2027-03-03T09:20:00Z");

/** What the link in the "it didn’t go through" email opens: what happened, what was not taken, and four ways on. */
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

  if (where === "frame") return <CharityTemplate charity={SMALL_SIZES} defaultMonthly={GIFT} now={NOW} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Small Sizes preview" src={`/preview/template-charity/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
