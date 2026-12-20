"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { SocialProofToast, type SocialProofEvent } from "@/components/ui/some-uiux/social-proof-toast/social-proof-toast";

export const title = "Social Proof Toast";
export const flush = true;

const glyph = (d: ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);
const PERSON = glyph(
  <>
    <circle cx="8" cy="5.75" r="2.5" />
    <path d="M3.25 13.25c.5-2.4 2.4-3.75 4.75-3.75s4.25 1.35 4.75 3.75" />
  </>,
);
const GROUP = glyph(
  <>
    <path d="M2.75 13.25V5.5L8 2.75l5.25 2.75v7.75" />
    <path d="M6.25 13.25v-3h3.5v3M5.5 7h.01M10.5 7h.01" />
  </>,
);

/** Made-up, anonymous events: a real page feeds this from its own billing or sign-up records. */
const EVENTS: SocialProofEvent[] = [
  { id: "e1", name: "A Porto dentist", action: "turned on bookings", time: "just now", icon: GROUP },
  { id: "e2", name: "A 9-person agency", action: "moved to Team", detail: "Rotterdam", time: "2 min ago", icon: GROUP, confirmed: "Paid" },
  { id: "e3", name: "Someone in Lima", action: "booked a demo", time: "5 min ago", icon: PERSON },
  { id: "e4", name: "Someone in Accra", action: "joined the waitlist", time: "9 min ago", icon: PERSON },
  { id: "e5", name: "A school district", action: "added 40 seats", detail: "Ontario", time: "14 min ago", icon: GROUP, confirmed: "Paid" },
];

export default function SocialProofToastExample() {
  const [hold, setHold] = useState(false);
  const [run, setRun] = useState(0);
  return (
    <div className="flex min-h-[380px] flex-col items-center justify-end px-4 pt-36 pb-10">
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Page">
            <Switch checked={hold} onCheckedChange={setHold} label="A dialog is open" />
          </PanelRow>
          <PanelRow label="Feed">
            <Button size="sm" variant="secondary" onClick={() => setRun((r) => r + 1)}>
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
      <SocialProofToast key={run} events={EVENTS} prefill={2} interval={4500} paused={hold} tag="Demo feed" />
    </div>
  );
}
