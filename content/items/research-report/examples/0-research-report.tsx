"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ResearchReport, type ReportSection, type ResearchStatus } from "@/components/ui/some-uiux/research-report/research-report";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Research Report";

const PLAN: Omit<ReportSection, "state">[] = [
  { id: "size", heading: "How big the market is", sources: 6, preview: "Roughly 41,000 independent coffee shops in the region, growing about 3% a year since 2022." },
  { id: "buyers", heading: "Who buys and why", sources: 4, preview: "Owners buy after a slow month; the trigger is almost always a bad stock count." },
  { id: "rivals", heading: "What they use today", sources: 7, preview: "Most use a spreadsheet; two paid tools split the rest, both priced per location." },
  { id: "price", heading: "What they would pay", sources: 3, preview: "Interviews cluster around $30 to $45 a month for one location." },
  { id: "risks", heading: "Risks and open questions", sources: 2, preview: "Churn after the first season is the unknown; nobody has public numbers." },
];

const at = (step: number, failAt: number | null): ReportSection[] =>
  PLAN.map((p, i) => {
    const s = Math.floor(step / 2);
    const state = failAt !== null && i === failAt && step >= failAt * 2 + 1 ? "error" : i < s ? "done" : i === s && step % 2 === 1 ? "writing" : "pending";
    return { ...p, state, sources: state === "pending" ? 0 : p.sources, preview: state === "done" || state === "writing" ? p.preview : undefined };
  });

export default function ResearchReportExample() {
  const [outcome, setOutcome] = useState<"finish" | "fail">("finish");
  const [step, setStep] = useState(1);
  const [stopped, setStopped] = useState(false);
  const [log, setLog] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const failAt = outcome === "fail" ? 3 : null;
  const last = PLAN.length * 2;
  const status: ResearchStatus = stopped ? "stopped" : failAt !== null && step >= failAt * 2 + 1 ? "error" : step >= last ? "done" : "running";

  const clear = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  const tick = useCallback(() => {
    clear();
    timer.current = setInterval(() => setStep((s) => s + 1), 900);
  }, []);

  // The run ends on its own: stop the clock.
  useEffect(() => {
    if (status !== "running") clear();
  }, [status]);
  useEffect(() => {
    tick();
    return clear;
  }, [tick]);

  const restart = () => {
    setStep(1);
    setStopped(false);
    setLog("");
    tick();
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-[600px] flex-col gap-3 py-4">
        <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-[13.5px] text-foreground">Is there room for a stock-count app for coffee shops?</p>
        <ResearchReport
          title="Stock counting for coffee shops"
          description="Market, buyers, rivals, price and risks"
          sections={at(step, failAt)}
          status={status}
          meta={status === "running" ? "About 2 min left" : undefined}
          onStop={async () => {
            await new Promise((r) => setTimeout(r, 600));
            clear();
            setStopped(true);
            setLog("onStop()");
          }}
          onRetry={() => {
            setLog("onRetry()");
            if (status === "error") restart();
            else {
              setStopped(false);
              tick();
            }
          }}
          onOpen={() => setLog("onOpen()")}
        />
        <p className="min-h-5 font-mono text-[12px] text-muted-foreground">{log}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Outcome">
            <SegmentedControl
              aria-label="Outcome"
              size="sm"
              value={outcome}
              onValueChange={(v) => setOutcome(v as "finish" | "fail")}
              options={[
                { value: "finish", label: "Finishes" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={restart}>
            Run again
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
