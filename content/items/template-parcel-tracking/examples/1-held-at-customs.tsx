"use client";

import { useEffect, useState } from "react";
import { COURIER, ParcelTrackingTemplate, demoNumbers, demoParcels } from "@/components/ui/some-uiux/blocks/templates/parcel-tracking/parcel-tracking";
import { createDemoCourier, clockFrom, type Courier, type Parcel } from "@/components/ui/some-uiux/blocks/templates/parcel-tracking/parcel-tracking-data";

export const title = "Held at customs";
export const flush = true;

/** Another courier in the same drawing: a green van in the north of Norway, other rates, other rules. */
const YTRE: Courier = {
  ...COURIER,
  name: "Ytre Frakt",
  what: "Parcels for Ytterøya and the eleven villages the main road forgot. Ferry permitting.",
  headline: "Is it on the ferry yet?",
  lead: "Put in the number from your text. We’ll show you where the box is, what it’s waiting for, and what you can still change.",
  timeZone: "Europe/Oslo",
  locale: "en-NO",
  currency: "NOK",
  prefix: "YF",
  phone: { label: "755 50 142", href: "tel:+4775550142", hours: "Monday to Friday, 7:00 to 16:00", note: "Synnøve answers. If it rings for long, the ferry is in." },
  door: { label: "Last three digits of your postcode", length: 3, hint: "It’s on the label, before the name of the village." },
  van: { perStop: 11, lock: 2 },
  delivery: { weekdays: [1, 2, 3, 4, 5], hours: ["08:30", "16:00"], closed: [{ day: "2027-03-25", why: "Maundy Thursday" }] },
  keeps: 14,
  points: [
    { id: "handel", name: "Sandvik Landhandel", line: "Kaiveien 3, Sandvika", away: "4 km from you", hours: { 1: ["09:00", "19:00"], 2: ["09:00", "19:00"], 3: ["09:00", "19:00"], 4: ["09:00", "19:00"], 5: ["09:00", "20:00"], 6: ["10:00", "16:00"] }, max: "large" },
    { id: "kai", name: "The ferry kiosk", line: "Ytterøya quay", away: "9 km from you", hours: { 1: ["06:30", "21:00"], 2: ["06:30", "21:00"], 3: ["06:30", "21:00"], 4: ["06:30", "21:00"], 5: ["06:30", "22:00"], 6: ["08:00", "18:00"], 0: ["10:00", "21:00"] }, max: "medium" },
  ],
  customs: { taxName: "Norwegian VAT", taxRate: 2500, dutyRate: 1070, dutyFrom: 300000, fee: 14900 },
  search: { days: 4, name: "Synnøve" },
  answers: [
    { q: "Why is there tax when I’ve already paid the shop?", a: "The shop was paid for the coat. Norway wants its quarter of it when it crosses the border. Some shops take care of that at the till; this one didn’t, so it comes to you." },
    { q: "Can I send it back instead?", a: "Yes. Do nothing for two weeks and it goes home by itself, at the shop’s cost. Whether you get your money back is between you and them." },
    { q: "What happens in a storm?", a: "The ferry stays in, and so does your parcel. We move every date by a day and send one text, not nine." },
  ],
  demo: { card: COURIER.demo?.card },
  livery: {
    light: { "--van": "#12705a", "--van-line": "#0c5846", "--box-tape": "#12705a", "--awning": "#12705a", "--primary": "#0f6550", "--ring": "#0f6550", "--sky": "#e2e0ec", "--sky-muted": "#4a4660", "--hill-far": "#b3b6cf", "--hill": "#eef0f6", "--rock": "#9a9fbd", "--scree": "#ffffff", "--shop": "#a5402c", "--wall": "#b23a2b", "--wall-shade": "#8a2a1e", "--wall-ink": "#ffffff", "--door-2": "#f4efe6", "--fleece": "#c9b8a2", "--hold": "#0f2a23", "--hold-shelf": "#3b6a5c" },
    dark: { "--van": "#15785f", "--van-line": "#6fe0bf", "--box-tape": "#12705a", "--awning": "#0e5644", "--primary": "#79dfc0", "--primary-foreground": "#04231a", "--ring": "#79dfc0", "--sky": "#0d0f24", "--sky-muted": "#b2b4d2", "--hill-far": "#1c2040", "--hill": "#2a3052", "--rock": "#262b50", "--scree": "#59629a", "--shop": "#592418", "--wall": "#5e221a", "--wall-shade": "#451811", "--door-2": "#b9b2a6" },
  },
};
const START = "2027-03-09T09:15:00Z";
const known = demoParcels(YTRE, Date.parse(START));
const base = known[demoNumbers(YTRE).customs] as Parcel;
const PARCEL: Parcel = {
  ...base,
  from: "Pallas & Moor, Aberdeen",
  to: { name: "Eirik Solbakken", house: "14 Naustveien", line: "14 Naustveien", town: "Sandvika", code: "769" },
  customs: { since: base.customs?.since ?? START, from: "Scotland", what: "A waxed coat", goods: 214000, postage: 18900 },
  events: [
    { ...base.events[0]!, text: "Held: tax to pay" },
    { ...base.events[1]!, text: "Off the boat from Aberdeen" },
  ],
};

/** The link in "there’s something to pay": the demo depot starts with this parcel instead of the usual one. */
const depot = () => createDemoCourier(YTRE, clockFrom(Date.parse(START)), { ...known, [PARCEL.number]: PARCEL });

export default function Example() {
  const [api] = useState(depot);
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

  if (where === "frame") return <ParcelTrackingTemplate courier={YTRE} api={api} defaultParcel={PARCEL} defaultTrusted now={new Date(START)} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Ytre Frakt preview" src={`/preview/template-parcel-tracking/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
