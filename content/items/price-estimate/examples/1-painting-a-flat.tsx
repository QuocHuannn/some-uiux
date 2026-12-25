"use client";

import { PriceEstimate, type PriceQuestion } from "@/components/ui/some-uiux/price-estimate/price-estimate";

export const title = "Painting a flat";
export const flush = true;

const QUESTIONS: readonly PriceQuestion[] = [
  { id: "size", ask: "How big is the flat?", options: [{ id: "one", label: "One bedroom", add: 0 }, { id: "two", label: "Two bedrooms", add: [38000, 46000] }, { id: "three", label: "Three bedrooms", add: [71000, 88000] }] },
  { id: "walls", ask: "What are the walls like now?", options: [{ id: "good", label: "Painted, and sound", add: 0 }, { id: "paper", label: "Papered", add: [22000, 60000] }, { id: "cracks", label: "Cracked or patched", add: [9000, 31000], note: "Hairline cracks are quick. Loose plaster is not, so we tap the walls first." }] },
  { id: "under", ask: "How many layers of paper?", hint: "Lift a corner behind a radiator.", when: { question: "walls", is: ["paper"] }, options: [{ id: "single", label: "One", line: "One layer of paper", add: [-6000, 0] }, { id: "more", label: "Two or more", line: "More than one layer", add: [14000, 20000] }] },
  { id: "empty", ask: "Will it be empty when we come?", options: [{ id: "yes", label: "Yes", line: "Rooms empty", add: -8000, note: "No furniture to move or cover." }, { id: "no", label: "No, we live there", add: 0 }] },
];

export default function PaintingAFlatExample() {
  return (
    <div className="mx-auto w-full max-w-4xl px-3 py-6 sm:py-10">
      <PriceEstimate
        title="What will it cost to paint?"
        description="Two coats on walls and ceilings, paint included."
        base={{ label: "Two painters, four days", price: [98000, 112000] }}
        questions={QUESTIONS}
        currency="GBP"
        locale="en-GB"
      />
    </div>
  );
}
