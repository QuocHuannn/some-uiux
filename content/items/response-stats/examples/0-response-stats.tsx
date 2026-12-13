"use client";

import { useEffect, useRef, useState } from "react";
import { ResponseStats, RESPONSE_SAMPLE, sampleAt, type ResponseSample } from "@/components/ui/some-uiux/response-stats/response-stats";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Response Stats";

type Outcome = ResponseSample["outcome"];
const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

function sampleFor(outcome: Outcome, reasoning: boolean): ResponseSample {
  const base: ResponseSample = reasoning ? RESPONSE_SAMPLE : { ...RESPONSE_SAMPLE, usage: { ...RESPONSE_SAMPLE.usage, reasoning: undefined }, timings: { ...RESPONSE_SAMPLE.timings, reasoning: 0, total: 2500 } };
  if (outcome === "stopped") return { ...base, outcome, cutAt: reasoning ? 3000 : 2000 };
  if (outcome === "failed") return { ...base, outcome, cutAt: 1600, error: "Connection reset by the provider" };
  return base;
}

export default function ResponseStatsExample() {
  const [outcome, setOutcome] = useState<Outcome>("done");
  const [reasoning, setReasoning] = useState(true);
  const [t, setT] = useState(1e9);
  const timer = useRef(0);
  const sample = sampleFor(outcome, reasoning);
  const frame = sampleAt(sample, t);

  const send = (o = outcome, r = reasoning) => {
    window.clearInterval(timer.current);
    const s = sampleFor(o, r);
    const end = s.outcome === "done" ? s.timings.total : (s.cutAt ?? s.timings.total);
    const t0 = performance.now();
    setT(0);
    timer.current = window.setInterval(() => {
      const now = performance.now() - t0;
      setT(now);
      if (now >= end) window.clearInterval(timer.current);
    }, 100);
  };
  useEffect(() => () => window.clearInterval(timer.current), []);

  return (
    <div className="mx-auto flex w-full max-w-[528px] flex-col gap-4 py-6">
      <p className="ml-auto max-w-[85%] rounded-[18px] bg-[color-mix(in_srgb,var(--foreground)_6%,var(--card))] px-3.5 py-2 text-[14px]">Why are the Lisbon invoices failing the VAT check?</p>
      <p className="text-[14px] leading-6">Invoices from the Lisbon office fail because their tax id has a space after the country code. Strip whitespace before the check in validateVatId, then re-run the 37 held invoices from Tuesday.</p>
      <div className="flex flex-col items-start gap-2.5">
        <ResponseStats model={sample.model} status={frame.status} usage={frame.usage} pricing={sample.pricing} timings={frame.timings} error={frame.error} onRetry={() => send()} />
        <Button variant="secondary" size="sm" onClick={() => send()}>
          Send again
        </Button>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Outcome">
            <SegmentedControl aria-label="Outcome" size="sm" value={outcome} onValueChange={(v) => { setOutcome(v as Outcome); send(v as Outcome); }} options={[{ value: "done", label: "Done" }, { value: "stopped", label: "Stopped" }, { value: "failed", label: "Failed" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={reasoning} icon={reasoning ? <Check /> : undefined} className={reasoning ? PRESSED : UNPRESSED} onClick={() => { setReasoning(!reasoning); send(outcome, !reasoning); }}>
            Reasoning
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
