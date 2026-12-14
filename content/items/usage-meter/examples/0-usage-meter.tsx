"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { createAgentRun } from "@/lib/some-uiux/run";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { UsageMeter, type UsageDay, type UsageGroupBy } from "@/components/ui/some-uiux/usage-meter/usage-meter";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit"

export const title = "Usage Meter";

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ width: 14, height: 14 }}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

const DAY = 86_400_000;

/** The first 22 days of a 30-day cycle (today is day 22), then eight days still to come. */
const CYCLE = [412, 386, 449, 450, 217, 87, 271, 275, 500, 437, 351, 356, 0, 253, 395, 365, 501, 400, 222, 121, 219, 318];
const TOKENS = [820, 640, 1180, 760, 910, 530, 1040, 1500, 1170, 620, 330, 620, 910];

function cycleDays(today: number): UsageDay[] {
  const start = today - (CYCLE.length - 1) * DAY;
  return Array.from({ length: 30 }, (_, i) => (i < CYCLE.length ? { date: start + i * DAY, value: CYCLE[i] } : { date: start + i * DAY, value: 0, future: true }));
}
const recentDays = (today: number): UsageDay[] => TOKENS.map((value, i) => ({ date: today - (TOKENS.length - 1 - i) * DAY, value }));

/** Spend per agent when the page opens, and what each one adds per tick. */
const AGENTS = [
  { id: "lead", label: "Orchestrator", model: "Atlas Max 5", spend: 0.31439, rate: 0.0055, root: true },
  { id: "researcher", label: "Researcher", model: "Lumen 2 Pro", spend: 0.12, rate: 0.0016 },
  { id: "writer", label: "Writer", model: "Atlas 5", spend: 0.04, rate: 0.0006 },
  { id: "coder", label: "Coder", model: "Nova 5", spend: 0.02, rate: 0.0003 },
];
const BUDGET = 1;

export default function UsageMeterExample() {
  const run = useMemo(() => {
    const r = createAgentRun();
    r.emit(AGENTS.map((a) => ({ type: "actor", actor: { id: a.id, type: "agent", label: a.label, model: a.model, spend: a.spend, root: a.root } })));
    return r;
  }, []);
  const [groupBy, setGroupBy] = useState<UsageGroupBy>("agent");
  const [sim, setSim] = useState(true);
  // Today is read after mount, so the server render matches; until then the meters show no dates.
  const [dates, setDates] = useState<{ cycle: UsageDay[]; recent: UsageDay[]; resetsAt: number }>();
  useEffect(() => {
    const today = new Date().setHours(0, 0, 0, 0);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- new Date() is read after mount so the server render matches
    setDates({ cycle: cycleDays(today), recent: recentDays(today), resetsAt: today + 9 * DAY - 12 * 3600_000 });
  }, []);

  useEffect(() => {
    if (!sim) return;
    const spend = new Map(run.getSnapshot().actors.map((a) => [a.id, a.spend ?? 0]));
    const iv = setInterval(() => {
      const total = [...spend.values()].reduce((n, v) => n + v, 0);
      if (total >= BUDGET) {
        // Budget spent: start the run over.
        for (const a of AGENTS) spend.set(a.id, a.spend);
      } else {
        for (const a of AGENTS) spend.set(a.id, (spend.get(a.id) ?? 0) + a.rate * (0.5 + Math.random()));
      }
      run.emit(AGENTS.map((a) => ({ type: "actor", actor: { id: a.id, type: "agent", label: a.label, spend: spend.get(a.id) } })));
    }, 600);
    return () => clearInterval(iv);
  }, [run, sim]);

  const upgrade = () => {};
  return (
    <>
      <div className="grid gap-6 py-2 lg:grid-cols-2">
        <div className="flex flex-col gap-3">
          <UsageMeter
            title="Credits"
            plan="Pro"
            total={10000}
            unit="credits"
            segments={[
              { id: "runs", label: "Agent runs", value: 4210 },
              { id: "chat", label: "Chat", value: 1980 },
              { id: "search", label: "Search", value: 860 },
              { id: "embed", label: "Embeddings", value: 370 },
            ]}
            resetsAt={dates?.resetsAt}
            limits={[
              { id: "seats", label: "Seats", used: 4, total: 5, unit: "seats" },
              { id: "storage", label: "Storage", used: 3.2, total: 10, unit: "GB" },
              { id: "runs-day", label: "Runs per day", used: 312, unit: "runs" },
              { id: "keys", label: "API keys", used: 9, total: 10, unit: "keys" },
            ]}
            daily={dates?.cycle}
            defaultPeriod="cycle"
            onUpgrade={upgrade}
          />
        </div>
        <div className="flex flex-col gap-6">
          <UsageMeter
            title="Tokens"
            plan="Team"
            total={10000}
            unit="tokens"
            segments={[
              { id: "atlas-labs", label: "Atlas Labs", value: 5400, icon: modelIcon("Atlas Max 5") },
              { id: "nova-ai", label: "Nova AI", value: 2600, icon: modelIcon("Nova 5") },
              { id: "lumen", label: "Lumen", value: 1200, icon: modelIcon("Lumen 2 Pro") },
            ]}
            resetsAt={dates?.resetsAt}
            daily={dates?.recent}
            onUpgrade={upgrade}
          />
          <div className="flex flex-col gap-3">
            <UsageMeter title="Run budget" plan="Live" run={run} groupBy={groupBy} total={BUDGET} unit="usd" onUpgrade={upgrade} />
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Live meter">
            <SegmentedControl aria-label="Live meter" size="sm" value={groupBy} onValueChange={(v) => setGroupBy(v as UsageGroupBy)} options={[{ value: "agent", label: "Per agent" }, { value: "model", label: "Per model" }]} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" icon={sim ? <Check /> : undefined} className={sim ? PRESSED : UNPRESSED} aria-pressed={sim} onClick={() => setSim(!sim)}>
              Run the simulation
            </Button>
          </div>
        </div>
      </ExamplePanel>
    </>
  );
}
