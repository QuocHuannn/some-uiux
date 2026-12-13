"use client";

import { useState, type ReactNode } from "react";
import { EffortControl } from "@/components/ui/some-uiux/effort-control/effort-control";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Effort Control";
export const flush = true;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Button variant="secondary" size="sm" aria-pressed={on} icon={on ? <Check /> : undefined} className={on ? PRESSED : UNPRESSED} onClick={onClick}>
      {children}
    </Button>
  );
}

export default function EffortControlExample() {
  const [level, setLevel] = useState("balanced");
  const [credits, setCredits] = useState(true);
  const [disabled, setDisabled] = useState(false);
  const [started, setStarted] = useState<string | null>(null);
  return (
    <>
      <div className="flex justify-center px-4 py-12">
        <div className="w-full max-w-[400px] rounded-2xl border border-border bg-card p-5 shadow-xs">
          <EffortControl
            label="Thinking budget"
            value={level}
            onValueChange={(id) => {
              setLevel(id);
              setStarted(null);
            }}
            baseCredits={credits ? 240 : undefined}
            disabled={disabled}
            hint="Used for the next run only."
          />
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
            <p role="status" className="text-[12.5px] text-muted-foreground">
              {started ? `Run started at ${started}.` : "4 runs left this month"}
            </p>
            <Button variant="secondary" size="sm" disabled={disabled} onClick={() => setStarted(level)}>
              Start run
            </Button>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <Toggle on={credits} onClick={() => setCredits((v) => !v)}>
              Credit estimate
            </Toggle>
            <Toggle on={disabled} onClick={() => setDisabled((v) => !v)}>
              Disabled
            </Toggle>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setLevel("balanced");
              setStarted(null);
            }}
          >
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
