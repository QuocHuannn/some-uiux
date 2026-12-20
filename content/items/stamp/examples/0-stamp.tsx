"use client";

import { useState } from "react";
import { Stamp, type StampFace } from "@/components/ui/some-uiux/stamp/stamp";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Stamp";
export const flush = true;

const FACES: StampFace[] = [
  { value: "approved", label: "Approved", tone: "success" },
  { value: "returned", label: "Returned", tone: "warning" },
  { value: "refused", label: "Refused", tone: "danger" },
];

const LINES = [
  { what: "Train, Porto to Lisbon (return)", amount: "€ 64.30" },
  { what: "Two nights, Rua das Flores guesthouse", amount: "€ 188.00" },
  { what: "Workshop dinner for six", amount: "€ 157.40" },
];

export default function StampExample() {
  const [decision, setDecision] = useState<string | null>(null);
  const [undo, setUndo] = useState<"5000" | "0">("5000");
  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <div className="w-full max-w-md">
          <Stamp label="Decision on expense claim 2291" faces={FACES} value={decision} onValueChange={setDecision} detail="20 DEC 2026 · M. ADEYEMI" undoMs={Number(undo)} tiltKey="claim-2291">
            <article aria-labelledby="claim-title" className="rounded-lg border border-border bg-card p-4 shadow-xs sm:p-5">
              <header className="flex items-baseline justify-between gap-3 border-b border-dashed border-border pb-3">
                <h3 id="claim-title" className="text-[14px] font-medium">
                  Expense claim 2291
                </h3>
                <span className="text-[12px] text-muted-foreground">Inês Carvalho · Research</span>
              </header>
              <ul className="divide-y divide-border/70 py-1 text-[13px]">
                {LINES.map((l) => (
                  <li key={l.what} className="flex items-baseline justify-between gap-3 py-2">
                    <span className="min-w-0">{l.what}</span>
                    <span className="shrink-0 font-mono tabular-nums">{l.amount}</span>
                  </li>
                ))}
              </ul>
              <footer className="flex items-baseline justify-between border-t border-border pt-3 text-[13px] font-medium">
                <span>Total</span>
                <span className="font-mono tabular-nums">€ 409.70</span>
              </footer>
            </article>
          </Stamp>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Undo window">
            <SegmentedControl
              aria-label="Undo window"
              size="sm"
              value={undo}
              onValueChange={(v) => setUndo(v as typeof undo)}
              options={[
                { value: "5000", label: "5 s" },
                { value: "0", label: "None" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Claim">
            <Button size="sm" variant="secondary" onClick={() => setDecision(null)}>
              Clear the decision
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
