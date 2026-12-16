"use client";

import { useMemo, useState } from "react";
import { EnrichColumn } from "@/components/ui/some-uiux/enrich-column/enrich-column";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { ACCOUNTS, simulateEnrich } from "./demo-data";

export const title = "Enrich Column";

export default function EnrichColumnExample() {
  const [concurrency, setConcurrency] = useState("2");
  const [failures, setFailures] = useState("one");
  const enrich = useMemo(() => simulateEnrich(ACCOUNTS, failures === "some" ? 0.35 : 0), [failures]);

  return (
    <>
      <EnrichColumn
        key={`${concurrency}-${failures}`}
        className="mx-auto"
        title="Packaging"
        note="demo data"
        rowLabel="Supplier"
        rows={ACCOUNTS}
        defaultColumn={{ name: "Certificates and lead time", prompt: "List the environmental certificates they hold and the lead time they quote" }}
        enrich={enrich}
        concurrency={Number(concurrency)}
        autoRun
        simulated
        model={{ name: "Lumen Swift 2", detail: "with web search" }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="In flight">
            <SegmentedControl aria-label="Requests in flight" size="sm" value={concurrency} onValueChange={setConcurrency} options={[{ value: "1", label: "1" }, { value: "2", label: "2" }, { value: "4", label: "4" }]} />
          </PanelRow>
          <PanelRow label="Failures">
            <SegmentedControl aria-label="Failures" size="sm" value={failures} onValueChange={setFailures} options={[{ value: "one", label: "One row" }, { value: "some", label: "About a third" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
