"use client";

import { useState } from "react";
import { MultiRegionFailover } from "@/components/ui/some-uiux/multi-region-failover/multi-region-failover";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("held");
  return (
    <>
      {kind === "held" && <MultiRegionFailover className="mx-auto" paused />}
      {kind === "long" && (
        <MultiRegionFailover
          className="mx-auto"
          title="Very long heading for a failover drill that wraps on phones"
          hostname="internal-reporting-gateway.long-subdomain.example.org"
          rps={1250000}
          primaryShare={0.95}
          instances={12}
          failing={12}
          nodes={{ manager: { label: "Global anycast traffic manager" }, primary: { label: "São Paulo East", meta: "sa-east-region-01" }, secondary: { label: "Johannesburg North", meta: "af-south-region-02" } }}
        />
      )}
      {kind === "bare" && <MultiRegionFailover className="mx-auto" controls={false} loop={false} />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "held", label: "Held" },
                { value: "long", label: "Long names" },
                { value: "bare", label: "No controls, once" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
