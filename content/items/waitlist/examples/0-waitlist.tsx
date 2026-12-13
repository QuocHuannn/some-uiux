"use client";

import { useState } from "react";
import { Waitlist, type WaitlistSpot } from "@/components/ui/some-uiux/waitlist/waitlist";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Waitlist";

const SPOT: WaitlistSpot = { position: 1284, total: 4812, referralUrl: "https://example.com/w/ana-7Q2K", referrals: 0 };

export default function WaitlistExample() {
  const [state, setState] = useState<"new" | "joined" | "taken">("new");
  return (
    <>
      <Waitlist
        key={state}
        title="Get early access to Corvalyn Voice"
        lead="Agents that answer your phone line, book the appointment and write the notes. We're letting teams in each week."
        launchDate="2027-02-16"
        count={4811}
        faces={["AT", "JF", "IB", "MO"]}
        defaultSpot={state === "joined" ? SPOT : undefined}
        onJoin={(email) =>
          new Promise<WaitlistSpot>((resolve, reject) =>
            setTimeout(() => (state === "taken" ? reject(new Error(`${email} is already on the list. Check your inbox for your link.`)) : resolve({ ...SPOT, position: 4812, total: 4812 })), 900),
          )
        }
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={state}
              onValueChange={(v) => setState(v as "new" | "joined" | "taken")}
              options={[
                { value: "new", label: "New" },
                { value: "joined", label: "Joined" },
                { value: "taken", label: "Already on list" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
