"use client";

import { useRef, useState } from "react";
import { OrbitLogos, type OrbitApp } from "@/components/ui/some-uiux/orbit-logos/orbit-logos";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { MARKS } from "./marks";

export const title = "Settings screen";

const APPS: OrbitApp[] = [
  { id: "daybook", name: "Daybook", mark: MARKS.grid, tint: "var(--chart-1)", summary: "Keeps appointments in step with the clinic's shared calendar.", connected: true },
  { id: "pingly", name: "Pingly", mark: MARKS.bell, tint: "var(--chart-4)", summary: "Texts patients a reminder the evening before a visit." },
  { id: "counter", name: "Counter", mark: MARKS.ring, tint: "var(--chart-3)", summary: "Takes deposits when a booking is made and refunds no-shows on request." },
  { id: "roomful", name: "Roomful", mark: MARKS.drop, tint: "var(--chart-5)", summary: "Turns any appointment into a video visit with one link." },
  { id: "intake", name: "Intake", mark: MARKS.lines, summary: "Sends the new-patient form with the confirmation email." },
];

export default function SettingsScreenExample() {
  const [open, setOpen] = useState<string | null>(null);
  // The card payment app fails its first attempt, to show Try again.
  const tries = useRef(0);
  return (
    <>
      <div className="mx-auto w-full max-w-[400px] rounded-xl border border-border bg-background p-5">
        <OrbitLogos
          title="Clinic apps"
          apps={APPS}
          value={open}
          onValueChange={setOpen}
          period={60}
          labels={{ count: (total, on) => `${on} of ${total} switched on` }}
          onConnect={(app) =>
            new Promise((resolve, reject) =>
              setTimeout(() => {
                if (app.id === "counter" && tries.current++ === 0) reject(new Error("card network timed out"));
                else resolve(undefined);
              }, 800),
            )
          }
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Open">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => setOpen("counter")}>
                Payments app
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setOpen(null)}>
                Close
              </Button>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
