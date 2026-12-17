"use client";

import { useEffect, useRef, useState } from "react";
import { LlmCostCalculator, COST_SAMPLE_MODELS, type CostModel } from "@/components/ui/some-uiux/llm-cost-calculator/llm-cost-calculator";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Prices from your API";

// A smaller list, as a console might fetch for one account: three of the sample models at negotiated prices.
const ACCOUNT_PRICES: CostModel[] = COST_SAMPLE_MODELS.filter((m) => ["orion", "tern-pro", "basalt-72b"].includes(m.id)).map((m) => ({ ...m, input: +(m.input * 0.8).toFixed(3), output: +(m.output * 0.8).toFixed(3) }));

export default function PricesFromYourApiExample() {
  const [outcome, setOutcome] = useState("fail");
  const [state, setState] = useState<{ status: "ready" | "loading" | "error"; models: CostModel[] }>({ status: "loading", models: [] });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Read when a fetch starts: in "fail" mode the first fetch fails and Try again succeeds.
  const failNext = useRef(true);

  // A failure is used up by the fetch that hits it, and the control then shows that the next one succeeds.
  const finish = (fail: boolean) => {
    if (fail) setOutcome("ok");
    setState(fail ? { status: "error", models: [] } : { status: "ready", models: ACCOUNT_PRICES });
  };
  const load = () => {
    if (state.status === "loading") return;
    clearTimeout(timer.current);
    setState((s) => ({ ...s, status: "loading" }));
    const fail = failNext.current;
    failNext.current = false;
    timer.current = setTimeout(() => finish(fail), 1100);
  };
  useEffect(() => {
    timer.current = setTimeout(() => {
      failNext.current = false;
      setOutcome("ok");
      setState({ status: "error", models: [] });
    }, 1100);
    return () => clearTimeout(timer.current);
  }, []);

  return (
    <>
      <LlmCostCalculator
        className="mx-auto"
        title="Your contract prices"
        description="Fetched for this workspace, 20% under list."
        models={state.models}
        status={state.status}
        error="The pricing service answered 503. Your workload settings are kept."
        onRetry={load}
        presets={false}
        defaultWorkload={{ promptTokens: 8_000, replyTokens: 600, callsPerDay: 25_000, cacheHit: 0.5 }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next fetch">
            <SegmentedControl
              aria-label="Next fetch"
              size="sm"
              value={outcome}
              onValueChange={(v) => {
                failNext.current = v === "fail";
                setOutcome(v);
              }}
              options={[
                { value: "ok", label: "Succeeds" },
                { value: "fail", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Prices">
            <Button size="sm" variant="secondary" onClick={load} aria-disabled={state.status === "loading" || undefined}>
              Fetch again
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
