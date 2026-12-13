"use client";

import { useMemo, useState } from "react";
import { AgentRunPivot, type CellAction } from "@/components/ui/some-uiux/agent-run-pivot/agent-run-pivot";
import { DEMO_FIELDS, DEMO_LAYOUT, makeRuns } from "../demo-data";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Agent Run Pivot";

const HINT = "Drag Model into Columns, or press Enter on a field. Click a cell for Filter to this and Open runs.";

const path = (a: CellAction) => [...a.rowPath, ...a.columnPath].map((p) => `${p.field} ${p.value}`).join(", ");

export default function AgentRunPivotExample() {
  const records = useMemo(() => makeRuns(), []);
  const [line, setLine] = useState(HINT);
  return (
    <>
      <AgentRunPivot
        title="Agent runs"
        description="Fictional runs over four weeks. Group them, total them, find the hot cells."
        records={records}
        fields={DEMO_FIELDS}
        defaultLayout={DEMO_LAYOUT}
        fileName="agent-runs"
        onCellAction={(a) => setLine(`${a.type}: ${a.records.length} runs (${path(a)})`)}
      />
      <ExamplePanel>
        <code className="block min-w-0 truncate text-[13px] text-muted-foreground">{line}</code>
      </ExamplePanel>
    </>
  );
}
