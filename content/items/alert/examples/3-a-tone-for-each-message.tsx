"use client";

import { Alert } from "@/components/ui/some-uiux/alert";

export const title = "A tone for each message";
export const flush = true;

const Tide = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1.75 6.25c1.6 0 1.6-1.5 3.1-1.5s1.6 1.5 3.15 1.5 1.6-1.5 3.15-1.5 1.5 1.5 3.1 1.5M1.75 11.25c1.6 0 1.6-1.5 3.1-1.5s1.6 1.5 3.15 1.5 1.6-1.5 3.15-1.5 1.5 1.5 3.1 1.5" />
  </svg>
);

export default function AToneForEachMessageExample() {
  return (
    <div className="mx-auto grid w-full max-w-xl gap-3 p-3 sm:py-8">
      <Alert tone="neutral" title="The ticket office shuts at 5 pm in winter">
        Tickets are still sold on board, with cash or card.
      </Alert>
      <Alert tone="accent" title="The night crossing is back" icon={<Tide />}>
        Fridays and Saturdays at 22:30, from 2 April.
      </Alert>
      <Alert tone="info" title="Bring your booking code">
        Foot passengers show it at the gate. Cars are read by number plate.
      </Alert>
      <Alert tone="success" title="Your bicycle is booked on">
        Two bicycles, on the 09:15 to Skerry.
      </Alert>
      <Alert tone="warning" title="The 14:40 may leave late">
        Strong wind in the channel. We decide by 13:30 and text you either way.
      </Alert>
      <Alert tone="danger" title="The 18:20 is cancelled">
        Your ticket is good for any crossing tomorrow, or we refund it in full.
      </Alert>
    </div>
  );
}
