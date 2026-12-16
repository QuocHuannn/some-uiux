"use client";

import { useEffect, useState } from "react";
import { SpeculativeDecoding } from "@/components/ui/some-uiux/speculative-decoding/speculative-decoding";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "States";

export default function SpeculativeDecodingStates() {
  const [kind, setKind] = useState("long");
  // The error case retries in place: error, then a short load, then the run.
  const [retry, setRetry] = useState<"error" | "loading" | "ready">("error");
  useEffect(() => {
    if (retry !== "loading") return;
    const id = setTimeout(() => setRetry("ready"), 900);
    return () => clearTimeout(id);
  }, [retry]);
  const pick = (v: string) => {
    setKind(v);
    setRetry("error");
  };
  return (
    <>
      {kind === "long" && <SpeculativeDecoding key="long" className="mx-auto" defaultDraftLength={8} defaultCompare />}
      {kind === "loading" && <SpeculativeDecoding key="loading" className="mx-auto" status="loading" />}
      {kind === "error" && <SpeculativeDecoding key="error" className="mx-auto" status={retry} error="The recorded run could not be fetched." onRetry={() => setRetry("loading")} />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl
              aria-label="State"
              size="sm"
              value={kind}
              onValueChange={pick}
              options={[
                { value: "long", label: "Draft 8, compare on" },
                { value: "loading", label: "Loading" },
                { value: "error", label: "Error, then retry" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
