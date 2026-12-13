"use client";

import { useEffect, useRef, useState } from "react";
import { LeadScore, type ExplainContext } from "@/components/ui/some-uiux/blocks/crm/lead-score/lead-score";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { LEADS, SUBJECT, demoAnswer, sleep, type LeadKey } from "./demo-data";

export const title = "Lead Score";
export const flush = true;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 11, height: 11 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function LeadScoreExample() {
  const [key, setKey] = useState<LeadKey>("rising");
  const [explain, setExplain] = useState(true);
  const [failNext, setFailNext] = useState(false);
  // The handler reads the ref when it runs, so a click flips the very next answer.
  const fail = useRef(false);
  useEffect(() => {
    fail.current = failNext;
  }, [failNext]);
  const lead = LEADS[key];

  const onExplain = async (ctx: ExplainContext, signal: AbortSignal) => {
    await sleep(1800, signal);
    if (fail.current) {
      setFailNext(false);
      throw new Error("The model did not answer in time.");
    }
    return demoAnswer(lead, ctx);
  };

  const toggle = (label: string, on: boolean, set: (v: boolean) => void) => (
    <Button variant="secondary" size="sm" aria-pressed={on} icon={on ? <Check /> : undefined} className={on ? PRESSED : UNPRESSED} onClick={() => set(!on)}>
      {label}
    </Button>
  );

  return (
    <>
      <div className="flex justify-center px-4 pt-[41px] pb-10">
        <LeadScore
          key={explain ? "explain" : "plain"}
          className="max-w-[520px]"
          subject={SUBJECT}
          score={lead.score}
          signals={lead.signals}
          history={"history" in lead ? lead.history : undefined}
          onExplain={explain ? onExplain : undefined}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Lead">
            <SegmentedControl
              aria-label="Lead"
              size="sm"
              value={key}
              onValueChange={(v) => setKey(v as LeadKey)}
              options={[
                { value: "rising", label: "Rising" },
                { value: "cooling", label: "Cooling" },
                { value: "new", label: "New" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          {toggle("Why did it change?", explain, setExplain)}
          {toggle("Fail the next answer", failNext, setFailNext)}
        </div>
      </ExamplePanel>
    </>
  );
}
