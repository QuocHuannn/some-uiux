"use client";

import { useMemo, useState } from "react";
import { EnrichColumn, type EnrichColumnCell } from "@/components/ui/some-uiux/enrich-column/enrich-column";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { MANY, simulateEnrich } from "./demo-data";

export const title = "Saved values, many rows";

// The first rows were enriched in an earlier session and come back through initialCells.
const SAVED: Record<string, EnrichColumnCell> = Object.fromEntries(
  MANY.slice(0, 4).map((r) => [r.id, { status: "done", value: r.fact.value, source: { label: r.fact.source, href: `https://example.com/${r.id}` } } satisfies EnrichColumnCell]),
);

export default function SavedManyRows() {
  const [size, setSize] = useState("many");
  const rows = size === "many" ? MANY : size === "one" ? MANY.slice(0, 1) : [];
  const enrich = useMemo(() => simulateEnrich(MANY), []);
  const [lastRun, setLastRun] = useState("No run yet in this session.");

  return (
    <>
      <div className="mx-auto grid w-full max-w-[760px] gap-2">
        <EnrichColumn
          key={size}
          title="Shortlist"
          note="4 saved"
          rowLabel="Supplier"
          rows={rows}
          initialCells={SAVED}
          defaultColumn={{ name: "Certificates and lead time", prompt: "List the environmental certificates they hold and the lead time they quote" }}
          enrich={enrich}
          concurrency={3}
          simulated
          model={{ name: "Lumen Swift 2" }}
          onRunComplete={(cells) => setLastRun(`Last run saved ${Object.values(cells).filter((c) => c.status === "done").length} values.`)}
        />
        <p className="text-[12.5px] text-muted-foreground">{lastRun}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Rows">
            <SegmentedControl aria-label="Rows" size="sm" value={size} onValueChange={setSize} options={[{ value: "many", label: "Forty" }, { value: "one", label: "One" }, { value: "none", label: "None" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
