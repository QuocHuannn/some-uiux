"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { JobBoardTemplate, JobClosedError } from "@/components/ui/some-uiux/blocks/templates/job-board/job-board";
import type { Board, Job } from "@/components/ui/some-uiux/blocks/templates/job-board/job-board-data";

export const title = "Early work on a coast, with near misses and a job that closes";
export const flush = true;

/** Another board on the same clock idea: a fishing and farming coast where the day starts in the dark and ends after lunch. */
const EARLY: Board = {
  name: "Antemeridian",
  headline: "Done by lunch",
  lead: "Boats, milk, bread and fields between Ría Morna and the cape. All of it starts before most people wake, and all of it gives you the afternoon.",
  locale: "en-IE",
  currency: "EUR",
  phoneCountry: "ES",
  city: "Ría Morna",
  shift: ["morning", "mornings"],
  axis: { from: "02:00", to: "18:00" },
  marks: [
    { at: "05:30", label: "Café opens" },
    { at: "08:55", label: "Sunrise" },
    { at: "14:00", label: "School bus" },
  ],
  ends: { from: "Start from", until: "Finish by" },
  trades: [
    { id: "sea", label: "Boats and shellfish" },
    { id: "farm", label: "Farms" },
    { id: "food", label: "Bread and shops" },
    { id: "road", label: "Vans and post" },
  ],
  areas: [
    { id: "harbour", label: "Harbour" },
    { id: "cape", label: "The cape" },
    { id: "valley", label: "Upper valley" },
  ],
  jobs: [
    {
      id: "mussel-raft", title: "Mussel raft hand", employer: "Bateas Quintela", trade: "sea", area: "harbour", where: "Pier 2, the blue boat",
      start: "06:00", end: "13:00", unpaid: 30, days: { fixed: [0, 1, 2, 3, 4] }, base: 15.4, contract: "Season, until May", taught: true,
      line: "Forty ropes a morning, twelve metres each, heavy with mussels.",
      about: "Three of you go out to the rafts, pull ropes, strip and sort. The boat does the lifting and you do the rest. By one the lorry has left and the café has your table.",
      shift: [["06:00", "Out of the harbour, coffee in the wheelhouse."], ["06:40", "First ropes up. Sort on deck, small ones go back."], ["10:00", "Half an hour, tied to the raft."], ["12:15", "In, unload, hose the deck."]],
      must: ["You can swim", "Boots and oilskins: we have your size"], learn: ["Knots, winch, and which mussels to leave"],
      travel: "The pier is five minutes from the square. We collect people from the valley at 5:20.",
      reader: { name: "Uxía Quintela", says: "Tell me if you get seasick. It is not a no, I just want to know." }, places: 1, posted: 2, isNew: true,
    },
    {
      id: "dairy-milker", title: "Milker", employer: "Granxa do Outeiro", trade: "farm", area: "valley", where: "Four kilometres above the church",
      start: "05:00", end: "09:30", unpaid: 0, days: { rota: "Six on, two off", perWeek: 5.2 }, base: 14.8, extra: { from: "05:00", to: "07:00", share: 0.2 }, contract: "Permanent", taught: true,
      line: "Ninety cows who know the way in better than you will.",
      about: "You bring them in, milk, clean and turn them out. It is warm in the parlour and quiet on the hill. There is a flat over the barn if you want it.",
      shift: [["05:00", "Cows in. They queue by themselves."], ["05:20", "Milking, sixteen at a time."], ["08:00", "Calves, then breakfast in the kitchen."], ["09:00", "Wash down, gates, home."]],
      must: ["Calm with large animals"], learn: ["Milking, and all ninety names"], travel: "You need a car, or the flat: €220 a month.",
      reader: { name: "Brais Oduya", says: "Come and do one morning with us, paid. Then we both know." }, places: 1, posted: 1, isNew: true,
    },
    {
      id: "auction-clerk", title: "Fish auction clerk", employer: "Lonxa de Morna", trade: "sea", area: "harbour", where: "Auction hall, upstairs desk",
      start: "05:30", end: "12:30", unpaid: 20, days: { fixed: [0, 1, 2, 3, 4] }, base: 16.2, extra: { from: "05:30", to: "07:00", share: 0.15 }, contract: "Permanent", taught: false,
      line: "Weights, names and prices, faster than forty buyers can shout them.",
      about: "The clock runs down, someone presses, you write it down. Six hundred lots on a good Thursday. After ten it is invoices and phone calls, with the smell mostly gone.",
      shift: [["05:30", "Boats report by radio."], ["07:00", "Auction. Do not look up."], ["10:00", "Invoices, buyers, one or two arguments."], ["12:15", "Balance the day to the cent."]],
      must: ["Fast and exact with numbers", "Galician or Spanish, spoken"], learn: ["The auction clock"], travel: "On the harbour. Parking behind the ice house.",
      reader: { name: "Ramona Asante", says: "I test everyone with last Thursday's list. It is fun, I promise." }, places: 1, posted: 5,
    },
    {
      id: "village-baker", title: "Village baker", employer: "Forno da Cuca", trade: "food", area: "cape", where: "Opposite the lighthouse road",
      start: "03:30", end: "10:00", unpaid: 30, days: { fixed: [1, 2, 3, 4, 5, 6] }, base: 14.4, extra: { from: "03:30", to: "06:00", share: 0.25 }, contract: "Permanent", taught: false,
      line: "One wood oven, corn bread, and a queue of eleven people at eight.",
      about: "You and Cuca, who is 71 and wants to sleep until six. She has written everything down. In August it is twice the bread and there is help.",
      shift: [["03:30", "Light the oven, feed the starter."], ["05:00", "Corn bread in, it needs two hours."], ["07:30", "Shop open. Cuca arrives, tastes, nods."], ["09:30", "Dough for tomorrow."]],
      must: ["You have baked for a living"], learn: ["Corn bread in a wood oven"], travel: "A room above the bakery is free until you find your own.",
      reader: { name: "Cuca Lindholm", says: "Write to me by hand if you like. I read these with my niece on Sundays." }, places: 1, posted: 7,
    },
    {
      id: "post-van", title: "Post round, by van", employer: "Correo da Costa", trade: "road", area: "cape", where: "Sorting room behind the town hall",
      start: "06:30", end: "14:00", unpaid: 30, days: { fixed: [0, 1, 2, 3, 4] }, base: 15.1, contract: "One year, then permanent", taught: true,
      line: "Eighty-four kilometres, 310 letterboxes and most of the dogs are friendly.",
      about: "Sort for an hour, then drive the cape. In winter you are the only person some people see that day, and the round has time in it for that.",
      shift: [["06:30", "Sort by road, then by door."], ["07:45", "Out along the cape."], ["11:00", "Half an hour wherever the view is."], ["13:30", "Back, parcels nobody was in for."]],
      must: ["A driving licence"], learn: ["The round, two weeks beside Anxo"], travel: "The van stays at the sorting room. Bus 3 stops there from 6:10.",
      reader: { name: "Anxo Petrov", says: "I retire in March and I would like to hand over properly." }, places: 1, posted: 3,
    },
    {
      id: "seaweed-cutter", title: "Seaweed cutter", employer: "Algas do Cabo", trade: "sea", area: "cape", where: "Whichever cove the tide opens",
      start: "07:00", end: "12:00", unpaid: 0, days: { rota: "With the spring tides, ten days a month", perWeek: 2.5 }, base: 19.5, contract: "Season, February to July", taught: true,
      line: "Knee deep in the best tide of the month with a sickle and a net.",
      about: "The tide sets the days and pays for them. You cut, never pull, so it grows again. The drying shed takes over at noon. Many of our cutters fish the other twenty days.",
      shift: [["07:00", "Walk down with the falling tide."], ["09:10", "Low water. The far rocks, one hour."], ["11:00", "Nets up to the trailer."]],
      must: ["Sure on wet rock", "You can swim"], learn: ["Five seaweeds and how to cut each"], travel: "The trailer picks up along the cape road from 6:30.",
      reader: { name: "Noa Vandermeer", says: "Tell me about your balance and your back." }, places: 6, posted: 0, isNew: true,
    },
    {
      id: "greenhouse-hand", title: "Greenhouse hand", employer: "Pementos Irmáns Sato", trade: "farm", area: "valley", where: "Glasshouses by the river",
      start: "06:00", end: "14:00", unpaid: 30, days: { fixed: [0, 1, 2, 3, 4] }, base: 13.9, contract: "Season, until October", taught: true,
      line: "Small green peppers, one in ten of them hot, and nobody can tell which.",
      about: "Pick before the glass warms up, pack in the shade after. In July you start at five and finish at one. The brothers cook on Fridays.",
      shift: [["06:00", "Pick while it is cool."], ["10:00", "Half an hour, under the vine."], ["10:30", "Sort, weigh, pack."], ["13:30", "Water and close the vents."]],
      must: ["Fine with heat in summer"], learn: ["Picking without breaking the plant"], travel: "Bus 5 to Ponte Vella, then six minutes along the river.",
      reader: { name: "Kenji Sato", says: "Four people came back this year. We have room for five." }, places: 5, posted: 4,
    },
    {
      id: "market-stall", title: "Market stall seller", employer: "Queixos Marabilla", trade: "food", area: "harbour", where: "A different square every day",
      start: "07:00", end: "15:00", unpaid: 45, days: { fixed: [1, 3, 5, 6] }, base: 14.1, contract: "Permanent", taught: true,
      line: "Eleven cheeses, five towns, one very old scale.",
      about: "Set up, talk, cut, wrap, pack down. You will be asked which is the best one forty times a morning and you need a new answer each time.",
      shift: [["07:00", "Van to the square, stall up in twenty minutes."], ["09:00", "People. Cut thin, let them taste."], ["13:30", "Pack, count, sweep your patch."]],
      must: ["You like talking to strangers"], learn: ["The cheeses, by eating them"], travel: "The van leaves from the harbour at seven.",
      reader: { name: "Sabela Okonkwo", says: "Ring me on a Monday, it is the day without a market." }, places: 2, posted: 1,
    },
    {
      id: "school-kitchen", title: "School kitchen cook", employer: "Escola Os Muíños", trade: "food", area: "valley", where: "The kitchen door is at the back",
      start: "08:00", end: "14:30", unpaid: 20, days: { fixed: [0, 1, 2, 3, 4] }, base: 15.8, contract: "Permanent, school terms", taught: false,
      line: "Lunch for 120 children who say exactly what they think.",
      about: "Real food from the valley, cooked the same morning. You plan the month with the head teacher and a committee of seven-year-olds. Every school holiday is yours.",
      shift: [["08:00", "Deliveries, soup on."], ["10:30", "Bread, fruit, forty special plates."], ["12:30", "Lunch, two sittings."], ["13:45", "Clean down, list for tomorrow."]],
      must: ["You have cooked for a hundred", "Food safety certificate"], learn: ["What seven-year-olds eat"], travel: "The school bus takes staff too.",
      reader: { name: "Iria Bergström", says: "Send me a week of lunches you would be proud of." }, places: 1, posted: 7,
    },
  ],
  // The blue of the rope on every boat here.
  tape: { day: ["#5aaeff", "#07131f"], night: ["#6db8ff", "#07131f"] },
  phoneHint: "They ring after two, when everybody is home.",
  closedNote: "The advert stays here until Friday, so you can see what it was.",
  notes: [
    { title: "How we count pay", text: "One number an hour: the base, plus early hours where they pay more, without the unpaid breaks. Rooms and meals are not in it, so ask about those." },
    { title: "Trying it out", text: "Most people here offer a paid morning before you sign anything. If they do not, ask for one." },
    { title: "What it costs", text: "Nothing for you. Employers give €20 a month to keep the board up, and we are in the harbour café on Tuesdays." },
  ],
  contact: { label: "Put up a job", href: "mailto:hola@antemeridian.example" },
};

const STARTING = { until: 11 * 60 + 30, pay: 17 } as const;

/** The states a quiet demo would hide: a search that only has near misses, a sending that fails once, and a job that closes while you apply. */
export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const failed = useRef(false);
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

  const onSend = useCallback(async (job: Job) => {
    await new Promise((done) => setTimeout(done, 900));
    if (job.id === "mussel-raft") throw new JobClosedError("Closed a minute ago", "Uxía found her third hand while you were writing.");
    if (!failed.current) {
      failed.current = true;
      throw new Error("The connection dropped before it arrived. Your draft is kept here: press Try again.");
    }
    return `AM-${String(job.id.length * 211).padStart(4, "0")}`;
  }, []);

  if (where === "frame") return <JobBoardTemplate board={EARLY} defaultSearch={STARTING} onSend={onSend} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="Early work board preview" src={`/preview/template-job-board/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
