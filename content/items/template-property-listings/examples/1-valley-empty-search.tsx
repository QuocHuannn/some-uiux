"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PropertyListingsTemplate } from "@/components/ui/some-uiux/blocks/templates/property-listings/property-listings";
import { plan, type Agency } from "@/components/ui/some-uiux/blocks/templates/property-listings/property-listings-data";
import { demoViewings, type ViewingRequest, type Wish } from "@/components/ui/some-uiux/blocks/templates/property-listings/property-listings-utils";

export const title = "A valley agency that only sells, with an empty search";
export const flush = true;

/** Another agency on the same street idea: a mountain valley, homes for sale only, a meadow instead of a lake. */
const VALLEY: Agency = {
  name: "Brugger & Oyelaran",
  headline: "Nine homes for sale along the Tannbach. We have slept in most of them.",
  lead: "One valley, four villages, one road. Say what you can spend and what you cannot do without, and see who opens the shutters.",
  locale: "en-CH",
  currency: "CHF",
  timeZone: "Europe/Zurich",
  phone: "+41 33 555 01 64",
  phoneHref: "tel:+41335550164",
  phoneCountry: "CH",
  office: ["Dorfstrasse 11, Mattwil", "Weekdays, 8:00 to 12:00 and 13:30 to 18:00"],
  agent: { name: "Tunde Oyelaran", says: "Come on a grey day in November. If you still like it, buy it." },
  visit: {
    minutes: 30,
    lead: "Half an hour, just you. Tunde has the keys and the coffee.",
    promise: "We have half an hour, and nobody else is coming then.",
    ask: "Snow tyres, a dog, a question about the stove",
  },
  places: [
    { id: "gruben", name: "Gruben", at: [330, 190], note: "The end of the road" },
    { id: "mattwil", name: "Mattwil", at: [610, 480], note: "Shop, school, train" },
    { id: "oberried", name: "Oberried", at: [210, 560], note: "The sunny slope" },
    { id: "bruck", name: "Bruck", at: [640, 890], note: "Twenty minutes from town" },
  ],
  needs: [
    { id: "outside", label: "Garden or terrace" },
    { id: "parking", label: "Garage" },
    { id: "lift", label: "No steps" },
    { id: "ski", label: "Skis from the door" },
  ],
  region: {
    viewBox: [1000, 1100],
    water: ["M392 -20C420 90 380 170 440 260S548 380 532 500 600 640 566 760 640 900 610 1120H650C672 900 602 780 604 760 640 640 566 500 590 380 600 300 500 290 480 250 450 170 440 90 428 -20Z"],
    hills: [
      "M-20 -20H270C230 100 260 200 220 300S150 460 160 600 260 780 220 900 250 1040 270 1120H-20Z",
      "M-20 -20H130C110 80 140 200 100 320S40 480 50 640 130 800 90 920 110 1060 130 1120H-20Z",
      "M1020 -20H560C600 80 660 160 690 260S760 420 750 540 840 720 800 860 850 1020 840 1120H1020Z",
      "M1020 -20H740C770 80 820 180 850 300S900 460 890 580 960 760 930 880 960 1040 960 1120H1020Z",
    ],
    roads: ["M360 -20C384 90 350 190 404 290S500 420 496 520 552 680 520 790 590 940 556 1120", "M496 520C400 540 330 520 210 590", "M530 480C580 470 630 470 700 440"],
    rail: "M686 1120C700 980 660 860 676 760S650 600 640 500",
    waterLabel: { text: "Tannbach", at: [706, 640] },
    alt: "Map of the Tannbach valley from Gruben at the top in the north, past Mattwil, where the railway ends, and Oberried on the western slope, to Bruck in the south.",
  },
  ground: { day: "#2f5a38", night: "#10231a" },
  loan: { rate: 1.9, years: 25 },
  about: [
    { title: "What it costs to buy from us", text: "2.5% of the price, once, from the seller. You pay the notary and the land register, together about 1.2%." },
    { title: "Who may buy", text: "If you do not live in the country yet, three of these nine can be yours as a second home. Ask first, we know which." },
    { title: "Snow", text: "The road to Gruben is cleared by seven. In a normal winter it closes for one or two days, and everybody bakes." },
  ],
  smallPrint: "Measured with our own tape, good to about ten centimetres.",
  homes: [
    {
      id: "gruben-4", title: "Gruben 4", place: "gruben", deal: "buy", price: 640000, street: "upper", map: [286, 232],
      line: "The last house before the pass, with a stable that has become the kitchen.",
      about: "Two floors of larch, black from two hundred summers. The stove in the middle heats both. When the road closes you have everything you need except the newspaper.",
      notes: ["No mobile signal in the back bedroom. Some buyers have paid extra for that.", "The ski track to the lower lift starts behind the woodshed."],
      plan: plan("narrow", { x: 1.2, y: 1.1 }, { name: "Terrace", kind: "outside", at: [0, -2.7, 6, 2.5] }),
      building: { w: 7.4, storeys: 2, bays: 3, roof: "front", ground: "door", door: 1, wall: "#8a5a3c", shutters: "#b8402f", tiles: "#5b5f63", own: [0, 1] },
      needs: ["outside", "ski", "parking"], free: "Empty from May", outside: "Terrace, 15 m²", energy: "D", built: 1812,
      costs: { charges: 0, heating: 188, water: 24, tax: 72 }, walks: [["Bus", 4], ["Lift", 9]],
    },
    {
      id: "gruben-17", title: "Gruben 17", place: "gruben", deal: "buy", price: 385000, street: "upper", map: [344, 140],
      line: "One bedroom under the roof of the old customs post.",
      about: "Low beams, a deep bath and one very large window that the officers used for watching the pass. It is a good place to finish a book, writing or reading.",
      notes: ["You share the entrance with the mountain rescue. They are quiet until they are not.", "The parking space is for a small car. We have tried."],
      plan: plan("loft"),
      building: { w: 9, storeys: 2, bays: 3, roof: "mansard", ground: "door", door: 0, wall: "#ece7da", shutters: "#2f6a4c", tiles: "#5b5f63", own: [2, 2] },
      needs: ["parking", "ski"], free: "Empty, keys in our office", energy: "C", built: 1898,
      costs: { charges: 118, heating: 74, water: 21, tax: 38 }, walks: [["Bus", 2], ["Lift", 12]], isNew: true,
    },
    {
      id: "sonnenweg-2", title: "Sonnenweg 2", place: "oberried", deal: "buy", price: 920000, street: "upper", map: [168, 508],
      line: "A wide family house on the slope that keeps the sun until five in December.",
      about: "Three bedrooms, a study and a cellar with its own door for boots and skis. The garden falls away in three terraces, and the lowest one grows better beans than any in the valley.",
      notes: ["The slope is steep for a pram. The school bus stops at the gate.", "A neighbour has the right to walk his eleven cows across, twice a year."],
      plan: plan("wide", {}, { name: "Terrace", kind: "outside", at: [0, -2.8, 6, 2.6] }),
      building: { w: 11.5, storeys: 2, bays: 4, roof: "gable", ground: "door", door: 2, wall: "#f0d9a4", shutters: "#2f6a4c", tiles: "#7a4a3a", own: [0, 1] },
      needs: ["outside", "parking"], free: "Empty from July", outside: "Terrace and 700 m² of garden", energy: "C", built: 1964,
      costs: { charges: 0, heating: 206, water: 24, tax: 104 }, walks: [["Bus", 1], ["School", 14]],
    },
    {
      id: "oberried-31", title: "Oberried 31", place: "oberried", deal: "buy", price: 498000, street: "upper", map: [252, 618],
      line: "Two bedrooms and no stairs, built by a carpenter for his mother.",
      about: "Everything is one step lower than you expect and one centimetre better made. The cupboards alone took him a winter. She lived here until she was ninety-six.",
      notes: ["The ceiling is 2.25 m. It was her height he measured.", "The garage has a pit, which you may fill in or be very glad of."],
      plan: plan("two", { x: 0.95, y: 0.95 }, { name: "Garden", kind: "outside", at: [0, -2.8, 6, 2.6] }),
      building: { w: 10.5, storeys: 1, bays: 4, roof: "gable", ground: "door", door: 3, wall: "#b98a5e", shutters: "#ece7da", tiles: "#5b5f63", own: [0, 0] },
      needs: ["outside", "parking", "lift"], free: "Empty, keys in our office", outside: "Garden, 16 m² and a lawn", energy: "B", built: 1987,
      costs: { charges: 0, heating: 82, water: 22, tax: 55 }, walks: [["Bus", 6], ["Bread", 8]],
    },
    {
      id: "bahnhofstrasse-9", title: "Bahnhofstrasse 9", place: "mattwil", deal: "buy", price: 445000, street: "lower", map: [664, 520],
      line: "Two bedrooms over the chemist, one minute from the train.",
      about: "Second floor, front to back, so you have the street on one side and the plum trees on the other. The 7:04 gets you to an office by eight.",
      notes: ["The first train is at 5:32 and you will know about it.", "The house is painting its staircase in 2027. Your share is CHF 1,900."],
      plan: plan("two", { mirror: true }, { name: "Balcony", kind: "outside", at: [5, -1.5, 4.6, 1.3] }),
      building: { w: 11, storeys: 4, bays: 4, roof: "hip", ground: "shop", door: 0, wall: "#d99a86", shutters: "#ece7da", tiles: "#5b5f63", own: [2, 2], balcony: true },
      needs: ["outside", "lift"], free: "Lived in until April", outside: "Balcony, 6 m²", energy: "C", built: 1911,
      costs: { charges: 212, heating: 91, water: 22, tax: 49 }, walks: [["Train", 1], ["School", 7], ["Bread", 2]], isNew: true,
    },
    {
      id: "dorfstrasse-40", title: "Dorfstrasse 40", place: "mattwil", deal: "buy", price: 715000, street: "lower", map: [690, 446],
      line: "Three bedrooms on the first floor of the old post office.",
      about: "High rooms, two baths, and a corridor with the pigeonholes still on the wall. Children label them within a week. The square below has the only traffic light in the valley.",
      notes: ["No garage in the house. There is one to rent across the square for CHF 95 a month.", "Bells every hour, day and night. After ten days you stop hearing them."],
      plan: plan("three"),
      building: { w: 13, storeys: 3, bays: 5, roof: "hip", ground: "arcade", door: 2, wall: "#a9bfcb", shutters: "#7d2f3a", tiles: "#7a4a3a", own: [1, 1] },
      needs: ["lift"], free: "Empty, keys in our office", energy: "D", built: 1889,
      costs: { charges: 238, heating: 154, water: 23, tax: 79 }, walks: [["Train", 5], ["School", 3], ["Bread", 1]],
    },
    {
      id: "saegeweg-6", title: "Sägeweg 6", place: "mattwil", deal: "buy", price: 298000, street: "lower", map: [612, 420],
      line: "A studio by the sawmill, small, sound and warm.",
      about: "A first key of your own, or a room for the nights when the last train up has gone. The kitchen is new and the window faces the stream.",
      notes: ["The mill runs from seven to noon. It smells of spruce and sounds like a very large bee.", "Pets are fine. Three of the neighbours are dogs."],
      plan: plan("studio"),
      building: { w: 9.5, storeys: 3, bays: 4, roof: "flat", ground: "door", door: 1, wall: "#ece7da", shutters: "#4f6b78", own: [1, 1] },
      needs: ["lift", "parking"], free: "Empty, keys in our office", energy: "B", built: 2009,
      costs: { charges: 124, heating: 38, water: 20, tax: 28 }, walks: [["Train", 8], ["Bread", 6]],
    },
    {
      id: "muehlegasse-3", title: "Mühlegasse 3", place: "bruck", deal: "buy", price: 560000, street: "lower", map: [552, 856],
      line: "A narrow miller's house with the wheel stopped and the stream still going.",
      about: "Two bedrooms upstairs, a kitchen that opens to the water downstairs. The mill room is yours too: sixty square metres of possibility, not counted in the size.",
      notes: ["The stream is insured against, and the policy costs CHF 640 a year.", "Bats in the mill room from May to August. They are protected and tidy."],
      plan: plan("narrow", { x: 1.06 }, { name: "Garden", kind: "outside", at: [0, -3.2, 5.3, 3] }),
      building: { w: 6.2, storeys: 3, bays: 2, roof: "front", ground: "door", door: 0, wall: "#c9cf9b", shutters: "#7d2f3a", tiles: "#7a4a3a", own: [0, 2] },
      needs: ["outside", "parking"], free: "Empty from March", outside: "Garden, 16 m²", energy: "E", built: 1768,
      costs: { charges: 0, heating: 176, water: 23, tax: 63 }, walks: [["Train", 6], ["School", 5], ["Bread", 4]],
      reserved: "A family from Bruck signed last week and is waiting for the bank.",
    },
    {
      id: "bruck-52", title: "Bruck 52", place: "bruck", deal: "buy", price: 470000, street: "lower", map: [706, 930],
      line: "One bedroom, a garage and a garden, at the end of a row of four.",
      about: "The smallest house we have with its own front door. The people who sold it to the people who are selling it now still come for the cherries.",
      notes: ["The main road is 80 metres away. You hear it with the windows open.", "The cherry tree is two metres into the neighbour's side, and nobody minds."],
      plan: plan("one", { x: 1.02 }, { name: "Garden", kind: "outside", at: [0, -3, 7, 2.8] }),
      building: { w: 8.6, storeys: 1, bays: 3, roof: "gable", ground: "door", door: 2, wall: "#e6b85c", shutters: "#2f6a4c", tiles: "#7a4a3a", own: [0, 0] },
      needs: ["outside", "parking", "lift"], free: "Empty, keys in our office", outside: "Garden, 20 m²", energy: "C", built: 1952,
      costs: { charges: 0, heating: 88, water: 21, tax: 47 }, walks: [["Train", 9], ["Bread", 8]],
    },
  ],
};

/** Someone who wants a lot for their money: nothing fits, and the page says which single change would help. */
const HOPEFUL: Wish = { deal: "buy", range: [290000, 500000], beds: 2, places: ["mattwil"], needs: ["parking"] };

/** The states a quiet demo would hide: an empty search to start from, a diary that fails once, and a time that was just taken. */
export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const failedAt = useRef<number | null>(null);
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

  const getViewings = useCallback(async (id: string) => {
    const asked = performance.now();
    failedAt.current ??= asked;
    const days = await demoViewings(id, new Date(), VALLEY.timeZone);
    // Everything asked in the first moment fails: in development React asks twice.
    if (asked - failedAt.current < 400) throw new Error("offline");
    return days;
  }, []);
  const onRequest = useCallback(async (r: ViewingRequest) => {
    await new Promise((done) => setTimeout(done, 900));
    if (!lostOnce.current) {
      lostOnce.current = true;
      throw new Error("Someone asked for that time while you were typing. Your details are still here: ask again, or choose another time.");
    }
    return `BO-${String(r.start.getTime()).slice(4, 8)}`;
  }, []);

  if (where === "frame") return <PropertyListingsTemplate agency={VALLEY} defaultWish={HOPEFUL} getViewings={getViewings} onRequest={onRequest} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Valley agency preview" src={`/preview/template-property-listings/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
