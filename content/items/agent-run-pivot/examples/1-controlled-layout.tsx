"use client";

import { useMemo, useState } from "react";
import { AgentRunPivot, type PivotLayout } from "@/components/ui/some-uiux/agent-run-pivot/agent-run-pivot";
import { DEMO_FIELDS, makeRuns } from "../demo-data";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Controlled layout";

const COST: PivotLayout = { filters: [], rows: ["model"], columns: ["week"], values: [{ field: "cost", agg: "sum" }] };
const SLOW: PivotLayout = { filters: [], rows: ["tool"], columns: ["model"], values: [{ field: "latency", agg: "p95" }] };
const FAILURES: PivotLayout = { filters: [], rows: ["agent"], columns: ["week"], values: [{ field: "errorRate", agg: "avg" }] };

const PRESETS: { label: string; layout: PivotLayout }[] = [
  { label: "Cost by model", layout: COST },
  { label: "Slow tools", layout: SLOW },
  { label: "Failures by agent", layout: FAILURES },
];

const sources = new Map(DEMO_FIELDS.map((f) => [f.id, f.kind === "measure" ? (f.source ?? f.id) : f.id]));
const list = (xs: string[]) => (xs.length ? xs.join(", ") : "-");

export default function ControlledLayoutExample() {
  const records = useMemo(() => makeRuns(), []);
  const [layout, setLayout] = useState<PivotLayout>(COST);
  const [changes, setChanges] = useState(0);
  const values = layout.values.map((v) => `${v.agg}(${sources.get(v.field)})`);

  return (
    <>
      <div className="grid gap-3">
        <AgentRunPivot
          title="Spend and speed"
          records={records}
          fields={DEMO_FIELDS}
          layout={layout}
          onLayoutChange={(next) => {
            setLayout(next);
            setChanges((n) => n + 1);
          }}
        />
        <code className="block min-w-0 truncate text-[13px] text-muted-foreground">
          {changes} changes | rows {list(layout.rows)} | columns {list(layout.columns)} | values {list(values)}
        </code>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <Button key={p.label} variant="secondary" size="sm" onClick={() => setLayout(p.layout)}>
              {p.label}
            </Button>
          ))}
        </div>
      </ExamplePanel>
    </>
  );
}
