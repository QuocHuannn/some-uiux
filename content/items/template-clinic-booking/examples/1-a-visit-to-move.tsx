"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ClinicBookingTemplate } from "@/components/ui/some-uiux/blocks/templates/clinic-booking/clinic-booking";
import { demoBook, type Appointment, type Practice } from "@/components/ui/some-uiux/blocks/templates/clinic-booking/clinic-booking-data";
import { addDaysIso, benchesOn, clock, clockIn, minutes } from "@/components/ui/some-uiux/blocks/templates/clinic-booking/clinic-booking-utils";

export const title = "A visit to move";
export const flush = true;

/** Another practice on the same bench: no cats, no dogs, one vet, half-hour cushions, and a book that is full for a week. */
const KLEIN_VOLK: Practice = {
  name: "Klein Volk",
  what: "Vet for rabbits, birds and everything else under four kilos, Utrecht",
  headline: "No dogs. No cats. Nobody bigger than you.",
  lead: "One vet who sees only small animals. Prey animals wait better without a predator in the room, so there isn’t one.",
  timeZone: "Europe/Amsterdam",
  locale: "en-GB",
  currency: "EUR",
  phone: "030 555 0168",
  phoneHref: "tel:+31305550168",
  phoneCountry: "NL",
  email: "balie@kleinvolk.example",
  address: ["Appelstraat 88", "Utrecht"],
  finding: [
    { title: "By bike", text: "There is a rack inside the gate, wide enough for a cargo bike. The hall is step-free." },
    { title: "By train", text: "Eleven minutes on foot from Centraal. Keep the box under your coat if it is windy." },
    { title: "The waiting room", text: "It is kept at 21 degrees and the radio is off. Birds sit by the window, rabbits by the wall." },
  ],
  hours: (["mon", "tue", "wed", "thu", "fri", "sat"] as const).map((day) => ({ day, start: "08:30", end: day === "sat" ? "12:30" : "17:30" })),
  closures: [
    { from: "2026-12-25", to: "2026-12-26", label: "Christmas" },
    { from: "2027-01-01", to: "2027-01-01", label: "New Year’s Day" },
    { from: "2027-03-28", to: "2027-03-29", label: "Easter" },
    { from: "2027-04-27", to: "2027-04-27", label: "King’s Day" },
  ],
  daysAhead: 27,
  unit: 30,
  kinds: [
    { id: "rabbit", label: "Rabbit", a: "a rabbit", sitters: ["lop", "rabbit"], bring: ["Their best friend. Rabbits wait better in twos and we don’t charge for company.", "A handful of the hay they know."] },
    { id: "guinea-pig", label: "Guinea pig", a: "a guinea pig", sitters: ["guinea-pig"], bring: ["A box with a lid, a towel and something to hide under."] },
    { id: "bird", label: "Bird", a: "a bird", sitters: ["parrot", "canary"], bring: ["The cage as it is, not cleaned, with a cloth to put over it."] },
    { id: "tortoise", label: "Tortoise", a: "a tortoise", sitters: ["tortoise"], bring: ["A tray they cannot climb out of, and what their lamp is set to."] },
  ],
  services: [
    { id: "look", name: "Consultation", line: "Something is off: eating less, sitting still, feathers out.", minutes: 30, price: 68, who: ["maartje"] },
    { id: "new", name: "First visit, with housing", line: "We also go through cage, food and light. Bring photos of where they live.", minutes: 60, price: 96, who: ["maartje"] },
    { id: "teeth", name: "Teeth and beak check", line: "A look with the small scope, awake, on your lap if they let us.", minutes: 30, price: 54, who: ["maartje"] },
    { id: "nails", name: "Nails and weight", line: "With the nurse. You get the weight on a card to keep.", minutes: 30, price: 19, who: ["yusuf"] },
  ],
  people: [
    { id: "maartje", name: "Maartje Holtkamp", short: "Maartje", role: "Vet", line: "Twelve years of nothing but small animals. Will ask what they ate this morning, exactly.", hours: (["mon", "tue", "thu", "fri"] as const).flatMap((day) => [{ day, start: "09:00", end: "13:00" }, { day, start: "14:00", end: "17:00" }]) },
    { id: "yusuf", name: "Yusuf Aydın", short: "Yusuf", role: "Nurse", line: "Can hold a cockatiel without it noticing. Does the nails, the weighing and the phone.", hours: [...(["mon", "wed", "fri"] as const).map((day) => ({ day, start: "10:00", end: "14:00" })), { day: "sat", start: "09:00", end: "12:00" }] },
  ],
  help: [
    { id: "off", says: "They are not themselves.", ask: "Can it wait for a booked visit?", answers: [
      { id: "wait", says: "Yes, it can wait", service: "look", because: "Then book a consultation, and write down what they ate and when." },
      { id: "unsure", says: "I don’t know", ring: true, because: "Then ring. Yusuf picks up, asks you four questions and finds you a place if you need one today." },
    ] },
    { id: "just", says: "We only just got them.", service: "new", because: "Come for the long first visit. Half of it is about where they live." },
    { id: "nails", says: "The nails are getting long.", service: "nails", because: "Yusuf does those, on his own days." },
    { id: "beak", says: "They drop their food.", service: "teeth", because: "We look at teeth or beak first. If it turns out to be something else, you pay for one visit, not two." },
  ],
  quiet: [
    { id: "any", label: "Anyone", avoid: [] },
    { id: "no-birds", label: "No birds", avoid: ["bird"] },
    { id: "nobody", label: "Nobody", avoid: "anyone" },
  ],
  bring: ["A photo of the cage or hutch.", "The packet of what they eat."],
  urgent: {
    title: "If it cannot wait, ring us first.",
    open: "We are open. Say it is urgent when we pick up and we make room between two visits.",
    closed: "We are shut. The university animal hospital has a night team that sees small animals too.",
    note: "Not sure whether it can wait? Ring the same number and ask. We would rather hear from you twice.",
  },
  night: { name: "University Animal Hospital, night desk", phone: "030 555 0111", phoneHref: "tel:+31305550111", address: "Yalelaan 108, open day and night" },
  payment: "You pay at the desk by card. We send the bill to your insurer if you bring the policy number.",
  words: { peopleTitle: "Two doors, two sets of hours", refused: (phone) => `That did not go through and your old seat still stands. Try again, or ring ${phone}.` },
};

/**
 * What the reminder text links to: the visit is already booked, and the owner wants another day. The states a quiet demo
 * would hide are on: the next six open days are full, and the first attempt to move loses the seat to someone faster.
 */
export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [today, setToday] = useState<string | null>(null);
  const lostOnce = useRef<Appointment | null>(null);
  useEffect(() => {
    // Framed by the docs card, or opened on its own: either way the window is the page.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads where it runs on mount
    setWhere(window.self !== window.top || location.pathname.startsWith("/preview/") ? "frame" : "page");
    setToday(clockIn(KLEIN_VOLK.timeZone, new Date()).day);
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  // The second day from now that Maartje works, half past ten.
  const booked = useMemo(() => {
    if (!today) return null;
    const day = Array.from({ length: 10 }, (_, i) => addDaysIso(today, i + 2)).find((d) => benchesOn(KLEIN_VOLK, d).some((b) => b.who === "maartje"));
    const visit: Appointment = { day: day ?? today, time: "10:30", minutes: 30, who: "maartje", service: "teeth", kind: "rabbit", animal: "Professor Radijs", owner: "Noor Lemmens", phone: "+31 6 5550 1427", note: "Leaves the hard bits of the pellets." };
    return { visit, reference: "KV-1030-RAD" };
  }, [today]);

  const getBook = useCallback(
    async (from: string, days: number) => {
      const all = await demoBook(KLEIN_VOLK, from, days, 6);
      const visit = booked?.visit;
      const lost = lostOnce.current;
      const clear = all.filter((b) => !visit || b.day !== visit.day || b.who !== visit.who || minutes(b.time) + b.minutes <= minutes(visit.time) || minutes(b.time) >= minutes(visit.time) + visit.minutes);
      return [...clear, ...(visit ? [visit] : []), ...(lost ? [{ day: lost.day, time: lost.time, minutes: lost.minutes, who: lost.who, kind: "guinea-pig" }] : [])];
    },
    [booked],
  );
  const onBook = useCallback(async (v: Appointment) => {
    await new Promise((done) => setTimeout(done, 800));
    if (!lostOnce.current) {
      lostOnce.current = v;
      throw new Error(`A guinea pig took the ${v.time} seat while you were deciding. Your old seat still stands. Pick another one.`);
    }
    return `KV-${clock(minutes(v.time)).replace(":", "")}-RAD`;
  }, []);

  if (where === "frame") return booked ? <ClinicBookingTemplate practice={KLEIN_VOLK} getBook={getBook} onBook={onBook} defaultVisit={booked} /> : null;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="A visit to move preview" src={`/preview/template-clinic-booking/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
