"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Countdown } from "@/components/ui/some-uiux/countdown/countdown";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Countdown";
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

const LEFT = ((11 * 24 + 4) * 60 + 12) * 60_000 + 28_000;

export default function CountdownExample() {
  const [to, setTo] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setTo(Date.now() + LEFT), []);
  const [variant, setVariant] = useState<"roll" | "flip">("roll");
  const [separators, setSeparators] = useState(false);
  const [labels, setLabels] = useState(true);
  return (
    <>
      <div className="flex justify-center px-4 py-12">
        {/* Until the browser's clock is read, a fixed clock shows the whole span. */}
        <Countdown to={to ?? LEFT} now={to === null ? 0 : undefined} variant={variant} size="lg" separators={separators} labels={labels} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl
              aria-label="Variant"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as "roll" | "flip")}
              options={[
                { value: "roll", label: "Roll" },
                { value: "flip", label: "Flip" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="mt-3 flex flex-wrap gap-2">
          <Toggle on={separators} onClick={() => setSeparators((v) => !v)}>
            Separators
          </Toggle>
          <Toggle on={labels} onClick={() => setLabels((v) => !v)}>
            Captions
          </Toggle>
        </div>
      </ExamplePanel>
    </>
  );
}
