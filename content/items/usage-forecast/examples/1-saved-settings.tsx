"use client";

import { useState } from "react";
import { UsageForecast } from "@/components/ui/some-uiux/usage-forecast/usage-forecast";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { METRICS, PERIOD } from "./demo-data";

export const title = "Budgets kept by the page";

export default function UsageForecastSavedSettings() {
  const [budgets, setBudgets] = useState<Record<string, number>>({ requests: 36_000_000 });
  const [log, setLog] = useState<string[]>([]);
  const note = (line: string) => setLog((l) => [line, ...l].slice(0, 3));
  return (
    <>
      <div className="mx-auto w-full max-w-[760px] p-4 sm:p-6">
        <UsageForecast
          metrics={METRICS}
          period={PERIOD}
          budgets={budgets}
          onBudgetChange={(id, value) => {
            setBudgets((b) => ({ ...b, [id]: value }));
            note(`Saved ${id} budget: ${value.toLocaleString("en-US")}`);
          }}
          onAlertChange={(id, at, on) => note(`${id}: alert at ${Math.round(at * 100)}% ${on ? "on" : "off"}`)}
          title="Spend guardrails"
          description="Changes are saved to billing settings"
        />
        <ul aria-label="Saved changes" className="mt-3 min-h-15 space-y-0.5 text-[13px] text-muted-foreground">
          {log.length === 0 ? <li>Drag a budget or switch an alert to save a change.</li> : log.map((l, i) => <li key={`${l}-${i}`}>{l}</li>)}
        </ul>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Budgets">
            <Button size="sm" variant="secondary" onClick={() => setBudgets({})}>
              Reset to plan
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
