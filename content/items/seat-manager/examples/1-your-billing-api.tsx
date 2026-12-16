"use client";

import { useRef, useState } from "react";
import { SeatManager, type SeatInvite, type SeatQuote } from "@/components/ui/some-uiux/seat-manager/seat-manager";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your billing API";

const MEMBERS = [
  { id: "u1", name: "Priya Natarajan" },
  { id: "u2", name: "Oskar Holm" },
  { id: "u3", name: "Wen Li" },
  { id: "u4", name: "Bea Carvalho" },
];
const INVITES: SeatInvite[] = [
  { id: "x1", email: "r.adeyemi@northpier.example", invitedBy: "Wen Li", sent: "yesterday" },
  { id: "x2", email: "a.very.long.address.for.the.procurement.team@northpier-holdings.example", sent: "last week" },
];

function later(ms: number, signal: AbortSignal) {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const t = setTimeout(resolve, ms);
  signal.addEventListener("abort", () => {
    clearTimeout(t);
    reject(new DOMException("Aborted", "AbortError"));
  });
  return promise;
}

export default function YourBillingApiExample() {
  const [outcome, setOutcome] = useState("declined");
  const outcomeRef = useRef(outcome);
  const [last, setLast] = useState("No change yet");
  return (
    <>
      <SeatManager
        className="mx-auto"
        workspace="Northpier"
        plan={{ name: "Scale", seatPrice: 18000, interval: "year", currency: "EUR", seatLimit: 60 }}
        purchased={44}
        members={MEMBERS}
        memberCount={41}
        invites={INVITES}
        period={{ start: "2026-03-01", end: "2027-03-01" }}
        today="2026-12-16"
        card={{ label: "Company card", last4: "7781" }}
        receiptEmail="ap@northpier.example"
        onQuoteChange={(q: SeatQuote) => setLast(`${q.from} → ${q.to} seats, ${(q.chargeToday / 100).toFixed(2)} today over ${q.daysLeft} days`)}
        onUpdateSeats={async (_q, signal) => {
          await later(900, signal);
          if (outcomeRef.current === "declined") throw new Error("The card was declined. Nothing was charged.");
        }}
        onResendInvite={(_invite, signal) => later(600, signal)}
        onRevokeInvite={(_invite, signal) => later(300, signal)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next payment">
            <SegmentedControl
              size="sm"
              aria-label="Next payment"
              value={outcome}
              onValueChange={(v) => {
                outcomeRef.current = v;
                setOutcome(v);
              }}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "declined", label: "Declined" },
              ]}
            />
          </PanelRow>
          <PanelRow label="onQuoteChange">
            <span className="truncate font-mono text-xs text-muted-foreground">{last}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
