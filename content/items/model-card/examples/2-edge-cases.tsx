"use client";

import { useState } from "react";
import { ModelCard } from "@/components/ui/some-uiux/model-card/model-card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { BENCHMARKS, MODELS, SPARSE } from "./demo-data";

export const title = "Edge cases";

export default function ModelCardEdgeCases() {
  const [kind, setKind] = useState("sparse");

  return (
    <>
      {kind === "sparse" && <ModelCard className="mx-auto" model={SPARSE} rivals={MODELS} benchmarks={BENCHMARKS} />}
      {kind === "alone" && <ModelCard className="mx-auto" model={MODELS[2]} rivals={[]} benchmarks={[]} sample={false} />}
      {kind === "loading" && <ModelCard className="mx-auto" model={MODELS[0]} rivals={MODELS} benchmarks={BENCHMARKS} loading />}
      {kind === "error" && <ModelCard className="mx-auto" model={MODELS[0]} rivals={MODELS} benchmarks={BENCHMARKS} error="This model was retired from the catalog." />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "sparse", label: "Gaps, long names" },
                { value: "alone", label: "No rivals" },
                { value: "loading", label: "Loading" },
                { value: "error", label: "Error" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
