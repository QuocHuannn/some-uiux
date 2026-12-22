"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RestaurantTemplate } from "@/components/ui/some-uiux/blocks/templates/restaurant/restaurant";
import { demoSeatings, type Reservation, type Restaurant } from "@/components/ui/some-uiux/blocks/templates/restaurant/restaurant-data";

export const title = "A bakery, fully booked today";
export const flush = true;

/** Another business on the same idea: a wood oven that is hottest before dawn and cools all day, so breakfast and lunch are different kitchens. */
const LO_SOM: Restaurant = {
  name: "Lò Sớm",
  headline: "The oven is lit at three. By lunch it is only warm.",
  lead: "Bread goes in first, while the bricks are white. Then pastry, then a tray of chicken, and by one o’clock there is just enough heat left to set a custard. We bake down the temperature, and we close when it runs out.",
  timeZone: "Asia/Ho_Chi_Minh",
  locale: "en-GB",
  currency: "VND",
  phone: "+84 236 555 0173",
  phoneHref: "tel:+842365550173",
  phoneCountry: "VN",
  email: "chao@losom.example",
  today: "Today",
  heat: "The oven",
  fire: {
    readings: [
      ["03:00", 40],
      ["04:00", 330],
      ["05:00", 390],
      ["06:30", 345],
      ["08:00", 280],
      ["10:00", 215],
      ["12:00", 165],
      ["14:00", 125],
      ["15:00", 105],
    ],
    stages: [
      { name: "White bricks", says: "still white", from: "04:20", until: "07:30" },
      { name: "Falling oven", says: "and falling", from: "07:30", until: "11:30" },
      { name: "Last warmth", says: "down to its last warmth", from: "11:30", until: "15:00" },
    ],
  },
  hours: (["tue", "wed", "thu", "fri", "sat", "sun"] as const).map((day) => ({ day, start: "06:30", end: "15:00" })),
  seatings: ["06:30", "07:30", "08:30", "09:30", "10:30", "11:30", "12:30", "13:30"],
  orderWindow: 45,
  maxParty: 6,
  daysAhead: 30,
  menu: [
    {
      id: "bricks",
      title: "Off the white bricks",
      note: "Ten minutes at full heat. Gone by mid-morning.",
      dishes: [
        { id: "banh-mi", name: "Bánh mì, one hour old", line: "Pork floss, pickled carrot, a fried egg if you want it", price: 45000, contains: ["gluten", "egg", "soy"], until: "10:00" },
        { id: "flatbread", name: "Turmeric flatbread", line: "Spring onion oil, crushed peanuts", price: 38000, diet: "vegan", contains: ["gluten", "nuts"], until: "10:30" },
        { id: "rye", name: "Black rice rye", line: "A thick slice with cultured butter", price: 35000, diet: "vegetarian", contains: ["gluten", "dairy"], until: "11:30", soldOut: true },
      ],
    },
    {
      id: "falling",
      title: "In the falling oven",
      note: "Butter and slow roasting like it here.",
      dishes: [
        { id: "coconut", name: "Coconut croissant", line: "Laminated with coconut cream, no butter at all", price: 52000, diet: "vegan", contains: ["gluten"], from: "07:45", until: "12:30" },
        { id: "chicken", name: "Lemongrass chicken tray", line: "Rice cooked in what runs off it", price: 125000, contains: ["fish", "soy"], from: "10:30" },
        { id: "aubergine", name: "Aubergine, spring onion", line: "Collapsed whole, soy and lime", price: 78000, diet: "vegan", contains: ["soy"], from: "10:00" },
        { id: "clams", name: "Clams on hot salt", line: "Bún, dill, tomato", price: 118000, contains: ["shellfish", "fish"], from: "11:00" },
      ],
    },
    {
      id: "warmth",
      title: "On the last warmth",
      note: "Two hours at the temperature of a hot bath.",
      dishes: [
        { id: "flan", name: "Coffee flan", line: "Set so slowly it does not wobble, it leans", price: 42000, diet: "vegetarian", contains: ["dairy", "egg"], from: "12:30" },
        { id: "banana", name: "Banana dried in the oven", line: "Sesame, a little salt", price: 30000, diet: "vegan", contains: ["sesame"], from: "12:00" },
      ],
    },
  ],
  menuNote: "Coffee, tea and sugar cane juice are on the wall. Our flour, nuts and sesame share one table, so please tell us about an allergy.",
  address: ["Kiệt 27 Hải Yến", "Sơn Trà, Đà Nẵng"],
  directions: [
    { by: "On foot", how: "Three minutes from the beach road. Follow the smell, then the green gate." },
    { by: "Motorbike", how: "Park along the wall on the left. The neighbours on the right need their door." },
    { by: "Bus", how: "Line R16 to the fish market, then walk back past the ice house." },
  ],
  map: {
    viewBox: "0 0 640 420",
    water: ["M500 0 C470 90 520 180 488 270 S510 380 480 420 H640 V0Z"],
    streets: [
      { d: "M452 -10 C424 90 470 180 440 270 S460 380 432 430", width: 14 },
      { d: "M-10 120 C140 134 300 96 446 112", width: 11 },
      { d: "M-10 300 C120 286 290 320 444 292", width: 11 },
      { d: "M120 -10 C132 120 104 260 126 430", width: 9 },
      { d: "M290 106 C300 170 280 240 296 310", width: 6 },
      { d: "M294 206 C340 200 380 214 448 204", width: 5 },
    ],
    labels: [
      { x: 540, y: 220, text: "East Sea", water: true },
      { x: 24, y: 104, text: "Hải Yến" },
      { x: 150, y: 330, text: "Fish market" },
      { x: 308, y: 192, text: "Kiệt 27" },
    ],
    pin: { x: 372, y: 208 },
    alt: "Map: Kiệt 27 is a lane between Hải Yến street and the beach road, three minutes from the sea.",
  },
  longTable: {
    title: "The baker’s table",
    text: "The table we shape the loaves on. After ten it is scrubbed and yours: you bake your own bread with Thảo, and it comes out of the oven while you eat lunch.",
    facts: [
      ["When", "Any open day, 10:00 to 13:00"],
      ["What", "One loaf each, then the chicken tray and the flan"],
      ["Notice", "Two days, so the starter is ready"],
    ],
    min: 7,
    max: 12,
    pricePerHead: 320000,
  },
  smallPrint: "Lò Sớm means the early oven.",
};

/**
 * The states a quiet demo would hide: the first open day is fully booked, the first look at any Sunday fails so the
 * retry shows, and the first attempt to reserve loses the table to someone faster.
 */
export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const firstDay = useRef<string | null>(null);
  const failedOnce = useRef(false);
  const lostOnce = useRef(false);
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

  const getSeatings = useCallback(async (day: string, party: number) => {
    firstDay.current ??= day;
    const seatings = await demoSeatings(day, party, LO_SOM.seatings);
    if (new Date(`${day}T12:00:00Z`).getUTCDay() === 0 && !failedOnce.current) {
      failedOnce.current = true;
      throw new Error("offline");
    }
    return day === firstDay.current ? seatings.map((s) => ({ ...s, left: 0 })) : seatings;
  }, []);
  const onReserve = useCallback(async (r: Reservation) => {
    await new Promise((done) => setTimeout(done, 800));
    if (!lostOnce.current) {
      lostOnce.current = true;
      throw new Error(`Someone took the ${r.time} table while you were typing. We have looked again: press Reserve to try for the next one at that time.`);
    }
    return `LS ${r.day.slice(5).replace("-", "")}-${r.phone.slice(-3)}`;
  }, []);

  if (where === "frame") return <RestaurantTemplate restaurant={LO_SOM} getSeatings={getSeatings} onReserve={onReserve} defaultTime="08:30" />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Bakery preview" src={`/preview/template-restaurant/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
