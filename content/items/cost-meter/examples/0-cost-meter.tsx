"use client";

import { useEffect, useRef, useState } from "react";
import { CostMeter, type TokenCounts } from "@/components/ui/some-uiux/cost-meter/cost-meter";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Cost Meter";

const PRICES = {
  large: { input: 3, cached: 0.3, output: 15 },
  small: { input: 0.25, cached: 0.03, output: 1.25 },
};
type Model = keyof typeof PRICES;
const FINAL: Required<TokenCounts> = { input: 6400, cached: 48200, output: 3850 };
const RUN_MS = 3600;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const BTN = "inline-flex h-8 items-center justify-center self-start rounded-[8px] px-3 text-[13px] font-medium shadow-[0_0_0_1px_var(--border)] transition-[background-color,transform] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted active:scale-[.97] disabled:opacity-60";

export default function CostMeterExample() {
  const [model, setModel] = useState<Model>("large");
  const [budget, setBudget] = useState(true);
  const [usage, setUsage] = useState<TokenCounts>({ input: 0, cached: 0, output: 0 });
  const [state, setState] = useState<"idle" | "running" | "done">("idle");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const run = () => {
    stop();
    setUsage({ input: 0, cached: 0, output: 0 });
    setState("running");
    const t0 = performance.now();
    timer.current = setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / RUN_MS);
      const quick = Math.min(1, p / 0.12);
      setUsage({
        cached: Math.round(FINAL.cached * quick),
        input: Math.round(FINAL.input * (1 - (1 - p) ** 2)),
        output: Math.round(FINAL.output * p),
      });
      if (p >= 1) {
        stop();
        setState("done");
      }
    }, 120);
  };

  const pick = (m: Model) => {
    stop();
    setModel(m);
    setUsage({ input: 0, cached: 0, output: 0 });
    setState("idle");
  };

  return (
    <>
      <div className="w-full py-2">
        <div className="mx-auto flex w-full max-w-[420px] flex-col gap-3">
          <CostMeter usage={usage} price={PRICES[model]} streaming={state === "running"} budget={budget ? 0.12 : undefined} label={`${model === "large" ? "Large" : "Small"} model · research run`} />
          <button type="button" className={`${BTN} ${state === "running" ? "bg-muted text-muted-foreground" : ""}`} disabled={state === "running"} onClick={run}>
            {state === "idle" ? "Run it" : state === "running" ? "Running" : "Run again"}
          </button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Model">
            <SegmentedControl
              aria-label="Model"
              size="sm"
              value={model}
              onValueChange={(v) => pick(v as Model)}
              options={[
                { value: "large", label: "Large" },
                { value: "small", label: "Small" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={budget} icon={budget ? <Check /> : undefined} className={budget ? PRESSED : UNPRESSED} onClick={() => setBudget((b) => !b)}>
            Budget $0.12
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
