"use client";

import { useState } from "react";
import { HeroAurora, SAMPLE_BUDGETS, SAMPLE_INCOMING, SAMPLE_INVOICES } from "@/components/ui/some-uiux/hero-aurora/hero-aurora";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Wired up";
export const flush = true;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function HeroAuroraWiredExample() {
  const [outcome, setOutcome] = useState<"ok" | "fail">("fail");
  const [booked, setBooked] = useState<string[]>([]);
  return (
    <>
      <HeroAurora
        title="Bills in, books done"
        description="A shorter pitch, a different shortcut, and a sign-up that can fail so you can see Try again."
        startLabel="Open an account"
        startDoneLabel="Account open"
        sampleLabel="Drop in a bill"
        shortcut="b"
        footnote="Free for 30 days on your own invoices. Cancel any time."
        product="Ferrule"
        workspace="Harbor & Co"
        menu={[{ label: "Inbox" }, { label: "Approvals", count: 4 }, { label: "Vendors" }, { label: "Budgets", count: SAMPLE_BUDGETS.length }]}
        budgets={SAMPLE_BUDGETS}
        invoices={SAMPLE_INVOICES}
        incoming={SAMPLE_INCOMING}
        bookedToday={140}
        readDelay={1}
        onStart={async () => {
          await wait(1200);
          if (outcome === "fail") throw new Error("The sign-up service did not answer");
        }}
        onBook={(inv) => setBooked((b) => [inv.id, ...b].slice(0, 4))}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onStart">
            <SegmentedControl
              aria-label="onStart"
              size="sm"
              value={outcome}
              onValueChange={(v) => setOutcome(v as "ok" | "fail")}
              options={[
                { value: "fail", label: "Rejects" },
                { value: "ok", label: "Resolves" },
              ]}
            />
          </PanelRow>
          <PanelRow label="onBook">
            <span className="font-mono text-xs text-muted-foreground">{booked.length ? booked.join(", ") : "nothing yet"}</span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
