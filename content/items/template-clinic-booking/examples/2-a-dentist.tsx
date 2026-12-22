"use client";

import { useEffect, useState } from "react";
import { ClinicBookingTemplate } from "@/components/ui/some-uiux/blocks/templates/clinic-booking/clinic-booking";
import type { Practice } from "@/components/ui/some-uiux/blocks/templates/clinic-booking/clinic-booking-data";

export const title = "A dentist";
export const flush = true;

const weekdays = (days: readonly ("mon" | "tue" | "wed" | "thu" | "fri")[], ...ranges: [string, string][]) => days.flatMap((day) => ranges.map(([start, end]) => ({ day, start, end })));

/**
 * The same bench for people. With one kind of patient the "I am bringing" switch goes away, and what stands on a taken
 * cushion is what somebody put down: a coat, a backpack, an umbrella. Everything else is data and words.
 */
const HARBOUR_STREET: Practice = {
  name: "Harbour Street Dental",
  what: "Two chairs above the bakery, Leith",
  headline: "Pick a quiet half hour.",
  lead: "One dentist, one hygienist, and a waiting room with a single bench. Each cushion is half an hour. If you would rather sit alone, choose a time with nobody on either side.",
  timeZone: "Europe/London",
  locale: "en-GB",
  currency: "GBP",
  phone: "0131 496 0117",
  phoneHref: "tel:+441314960117",
  phoneCountry: "GB",
  email: "desk@harbourstreet.example",
  address: ["31 Harbour Street, first floor", "Edinburgh EH6"],
  finding: [
    { title: "The door", text: "It is between the bakery and the bicycle shop. Ring the top bell and push when it buzzes." },
    { title: "Stairs", text: "Nineteen of them, with a rail on both sides. There is no lift. Tell us when you book and we will see you at our ground-floor room on a Thursday." },
    { title: "By tram", text: "Get off at The Shore. It is three minutes along the water." },
  ],
  hours: [...weekdays(["mon", "tue", "wed", "thu"], ["08:00", "18:00"]), ...weekdays(["fri"], ["08:00", "13:00"])],
  closures: [
    { from: "2026-12-25", to: "2026-12-28", label: "Christmas" },
    { from: "2026-12-31", to: "2027-01-04", label: "Hogmanay and New Year" },
    { from: "2027-04-02", to: "2027-04-05", label: "Spring break" },
  ],
  daysAhead: 27,
  unit: 30,
  kinds: [{ id: "person", label: "Patient", a: "somebody", sitters: ["backpack", "coat", "umbrella"], bring: [] }],
  services: [
    { id: "check", name: "Check-up", line: "A look round, and time to ask what you wanted to ask.", minutes: 30, price: 48, who: ["ines"] },
    { id: "first", name: "First visit", line: "Longer, because we have not met. We go through your history together.", minutes: 60, price: 72, who: ["ines"] },
    { id: "clean", name: "Clean with the hygienist", line: "Scale and polish, with music of your choice.", minutes: 30, price: 56, who: ["callum"] },
    { id: "filling", name: "Filling", line: "For one that was found at a check-up here.", minutes: 60, price: 110, who: ["ines"] },
    { id: "nervous", name: "Just to see the room", line: "Sit in the chair, meet Ines, go home. Nothing is done.", minutes: 30, price: 0, who: ["ines", "callum"] },
  ],
  people: [
    { id: "ines", name: "Ines Tavares", short: "Ines", role: "Dentist", line: "Says what she is about to do before she does it. Raise a hand and she stops.", hours: [...weekdays(["mon", "tue", "thu"], ["08:30", "12:30"], ["13:30", "17:30"]), ...weekdays(["fri"], ["08:30", "12:30"])] },
    { id: "callum", name: "Callum Reid", short: "Callum", role: "Hygienist", line: "Puts on the record you ask for. In on Wednesdays, when Ines is not.", hours: weekdays(["mon", "wed", "thu"], ["09:00", "13:00"], ["14:00", "17:00"]) },
  ],
  help: [
    { id: "hurts", says: "Something hurts.", ask: "Can it wait for a booked visit?", answers: [
      { id: "wait", says: "Yes, it can wait", service: "check", because: "Then book a check-up and write in the note where it is and since when." },
      { id: "unsure", says: "I don’t know", ring: true, because: "Then ring instead of booking. We ask a few questions and tell you when to come." },
    ] },
    { id: "while", says: "It has been a few years.", service: "check", because: "We hear that every day. It is a normal check-up, and nobody will tell you off." },
    { id: "new", says: "I have not been here before.", service: "first", because: "A first visit takes an hour, so it has two cushions." },
    { id: "afraid", says: "I am scared of all of it.", service: "nervous", because: "Come and sit in the room first. It is free and nothing is done to you." },
  ],
  quiet: [
    { id: "any", label: "I don’t mind", avoid: [] },
    { id: "nobody", label: "Nobody", avoid: "anyone" },
  ],
  bring: ["A list of what you take, or a photo of the packets.", "Your glasses, if there is a form to read.", "Headphones, if you would rather not hear the room."],
  urgent: {
    title: "In pain now? Ring, don’t book.",
    open: "We are open. Say it cannot wait and we look for a gap today.",
    closed: "We are shut. The out-of-hours line answers now and can tell you where to go.",
    note: "Not sure whether it can wait? Ring and describe it. The notes on a booking are read in the morning, not at night.",
  },
  night: { name: "Lothian Dental Line", phone: "0131 496 0190", phoneHref: "tel:+441314960190", address: "By phone, whenever we are shut" },
  payment: "You pay at the desk afterwards, by card. A plan with prices comes before any treatment, on paper.",
  words: {
    beside: "Beside me",
    visitTitle: "What do you need?",
    animalName: "Patient’s name",
    ownerName: "Who is booking",
    needAnimal: "Who is the visit for?",
    needOwner: "Your name, so we know who to call.",
    notePlaceholder: "Cannot lie flat for long. Would like to be told each step.",
    movingTitle: (name) => `When should ${name} come instead?`,
    peopleTitle: "Two chairs, two sets of hours",
    noNeighbour: "Free, but with somebody beside it",
    privacy: "The bench shows that a seat is taken, never by whom.",
  },
};

/** A second trade on the same template, with two people and no animals. */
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

  if (where === "frame") return <ClinicBookingTemplate practice={HARBOUR_STREET} />;
  return (
    <div className="h-[var(--su-full-h,var(--su-showcase-h,720px))]">
      {where === "page" && <iframe title="A dentist preview" src={`/preview/template-clinic-booking/2?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
