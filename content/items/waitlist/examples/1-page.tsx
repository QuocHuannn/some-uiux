"use client";

import { Waitlist, type WaitlistSpot } from "@/components/ui/some-uiux/waitlist/waitlist";

export const title = "Pre-launch page";
export const flush = true;

export default function WaitlistPageExample() {
  return (
    <Waitlist
      variant="page"
      title="The research agent that reads the whole internet for you"
      lead="Ask one question, get a cited report in ten minutes. Join the waitlist and invite friends to get in sooner."
      launchDate="2027-02-16"
      count={12408}
      faces={["AT", "JF", "IB", "AC"]}
      submitLabel="Request access"
      onJoin={() => new Promise<WaitlistSpot>((resolve) => setTimeout(() => resolve({ position: 12409, total: 12409, referralUrl: "https://example.com/r/k9X2mP" }), 900))}
    />
  );
}
