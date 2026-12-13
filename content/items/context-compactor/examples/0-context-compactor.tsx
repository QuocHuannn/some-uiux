"use client";

import { useEffect, useRef, useState } from "react";
import { applyCompaction, ContextCompactor, DEFAULT_COMPACT_PARTS, type CompactionPlan, type CompactPart } from "@/components/ui/some-uiux/context-compactor/context-compactor";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Context Compactor";

type Scenario = "warn" | "over" | "empty" | "worst";

const SIZES = [2800, 3500, 4300, 3100, 3800, 4600, 3400, 4100, 2900, 3700, 4400, 3200, 3900, 4500, 3300, 4200, 3000, 3600, 4000, 3500, 4300, 3100, 3800, 4400, 3600, 4100, 2900, 3700, 4200, 3400, 3900, 4600, 3300, 3800, 4100, 3500, 3200, 2924, 3900, 3600, 4100, 3700, 3800, 3500, 4000, 3700, 3800, 3700];
const WORST: CompactPart[] = [
  { id: "system", label: "System prompt", tokens: 4200, kind: "system" },
  { id: "ref", label: "https://internal.example.test/runbooks/ledger/reconcile-invoices-v3.md", tokens: 18600, kind: "files", keep: true },
  ...SIZES.map((tokens, i) => ({ id: `w${i + 1}`, label: `Turn ${i + 1}: batch_reconcile_invoice_ledger_chunk_${String(i + 1).padStart(3, "0")}.ts`, tokens, kind: "history" as const })),
];

const SCENARIOS: Record<Scenario, CompactPart[]> = {
  warn: DEFAULT_COMPACT_PARTS,
  over: [...DEFAULT_COMPACT_PARTS, { id: "t6", label: "Verify webhook retries", tokens: 43200, kind: "history" }],
  empty: [],
  worst: WORST,
};

export default function ContextCompactorExample() {
  const [scenario, setScenario] = useState<Scenario>("warn");
  const [parts, setParts] = useState(SCENARIOS.warn);
  const [compacting, setCompacting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fail, setFail] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const compact = (plan: CompactionPlan | null) => {
    if (!plan) return;
    setError(null);
    setCompacting(true);
    timer.current = window.setTimeout(() => {
      setCompacting(false);
      if (fail) setError("Summarizer timed out (504). Context unchanged.");
      else setParts((p) => applyCompaction(p, plan));
    }, 1100);
  };
  const load = (next: Scenario) => {
    clearTimeout(timer.current);
    setScenario(next);
    setCompacting(false);
    setError(null);
    setParts(SCENARIOS[next]);
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[640px] py-2">
        <ContextCompactor parts={parts} limit={200_000} compacting={compacting} error={error} onCompact={compact} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Scenario">
            <SegmentedControl
              aria-label="Scenario"
              size="sm"
              value={scenario}
              onValueChange={(v) => load(v as Scenario)}
              options={[
                { value: "warn", label: "86% warn" },
                { value: "over", label: "Over limit" },
                { value: "empty", label: "Empty" },
                { value: "worst", label: "Worst-Case" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Toggle variant="outline" size="sm" pressed={fail} onPressedChange={setFail}>
            Simulate failure
          </Toggle>
          <Button variant="secondary" size="sm" onClick={() => load(scenario)}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
