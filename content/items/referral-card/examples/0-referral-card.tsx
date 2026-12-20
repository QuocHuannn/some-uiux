"use client";

import { useEffect, useRef, useState } from "react";
import { ReferralCard, type Referral } from "@/components/ui/some-uiux/referral-card/referral-card";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Referral Card";
export const flush = true;

const START: Referral[] = [
  { id: "r1", email: "tomas.r@fieldmail.example", stage: "invited", invitedAt: "2027-02-11" },
  { id: "r2", name: "Ines Okafor", email: "ines@larkpost.example", stage: "joined", invitedAt: "2027-02-08" },
  { id: "r3", name: "Wen Hollis", email: "wen.h@quietbay.example", stage: "paid", invitedAt: "2027-02-02" },
  { id: "r4", email: "dara@ninefold.example", stage: "invited", invitedAt: "2027-01-29" },
  { id: "r5", name: "Kofi Brandt", email: "kofi@marrow.example", stage: "paid", invitedAt: "2027-01-20" },
];

/** The friend whose next step comes first: anyone who joined pays first, then the oldest invite joins. */
function advance(list: Referral[]): Referral[] {
  const pick = list.find((r) => r.stage === "joined") ?? [...list].reverse().find((r) => r.stage === "invited");
  if (!pick) return list;
  return list.map((r) => (r.id === pick.id ? { ...r, stage: r.stage === "invited" ? "joined" : "paid", name: r.name ?? r.email.split("@")[0]!.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) } : r));
}

export default function ReferralCardExample() {
  const [list, setList] = useState(START);
  const [fails, setFails] = useState(false);
  const [run, setRun] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const startOver = useRef<HTMLButtonElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const allPaid = list.every((r) => r.stage === "paid");

  return (
    <div className="flex justify-center px-4 py-10">
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Friends">
            <Button
              size="sm"
              variant="secondary"
              disabled={allPaid}
              onClick={() => {
                const next = advance(list);
                setList(next);
                // The button turns off once everyone paid: hand focus to Start over instead of dropping it.
                if (next.every((r) => r.stage === "paid")) requestAnimationFrame(() => startOver.current?.focus());
              }}
            >
              Next step for a friend
            </Button>
          </PanelRow>
          <PanelRow label="Sending">
            <Switch checked={fails} onCheckedChange={setFails} label="The mail server is down" />
          </PanelRow>
          <PanelRow label="Card">
            <Button
              ref={startOver}
              size="sm"
              variant="secondary"
              onClick={() => {
                setList(START);
                setRun((r) => r + 1);
              }}
            >
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
      <ReferralCard
        key={run}
        link="https://printloop.example/i/tide-4821"
        reward={15}
        referrals={list}
        goal={{ count: 3, reward: "Free shipping for a year", note: "starts with your next order" }}
        shareText="Prints that arrive in two days. Here's $15 off your first order."
        onInvite={(emails, signal) =>
          new Promise<void>((resolve, reject) => {
            timer.current = setTimeout(() => {
              if (fails) return reject(new Error("Couldn't reach the mail server. Nothing was sent; try again."));
              setList((l) => [...emails.map((email, i) => ({ id: `new-${email}-${i}`, email, stage: "invited" as const, invitedAt: "2027-02-14" })), ...l]);
              resolve();
            }, 700);
            signal.addEventListener("abort", () => clearTimeout(timer.current));
          })
        }
      />
    </div>
  );
}
