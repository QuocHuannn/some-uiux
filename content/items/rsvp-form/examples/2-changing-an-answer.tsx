"use client";

import { RsvpForm, type RsvpEvent, type RsvpGuest, type RsvpReply } from "@/components/ui/some-uiux/rsvp-form/rsvp-form";

export const title = "Changing an answer";
export const flush = true;

const later = (ms: number) => new Promise((r) => setTimeout(r, ms));

const GUESTS: readonly RsvpGuest[] = [
  { id: "omar", name: "Omar" },
  { id: "leila", name: "Leila" },
];
const EVENTS: readonly RsvpEvent[] = [
  { id: "dig", name: "Digging day", when: "Sunday 14 March, 9 am", where: "Plot 12", note: "Spades are there. Boots are not." },
  { id: "plant", name: "Planting day", when: "Sunday 11 April, 9 am", where: "Plot 12" },
];
const SENT: RsvpReply = {
  answers: { omar: { dig: "yes", plant: "yes" }, leila: { dig: "no", plant: "yes" } },
  meals: {},
  names: {},
  needs: { leila: "No nuts" },
  note: "We can bring the big wheelbarrow.",
};

export default function ChangingAnAnswerExample() {
  return (
    <div className="mx-auto flex min-h-[480px] w-full max-w-2xl items-start px-3 py-6 sm:py-10">
      <RsvpForm title="Who can help in the garden?" description="Soup at noon on both days." guests={GUESTS} events={EVENTS} defaultReply={SENT} after="Change it as late as the evening before." onSubmit={() => later(800)} />
    </div>
  );
}
