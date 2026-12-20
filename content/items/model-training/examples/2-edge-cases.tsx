"use client";

import { useState } from "react";
import { ModelTraining } from "@/components/ui/some-uiux/model-training/model-training";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function EdgeCasesExample() {
  const [kind, setKind] = useState("held");
  return (
    <>
      {kind === "held" && <ModelTraining className="mx-auto" paused />}
      {kind === "long" && (
        <ModelTraining
          className="mx-auto"
          title="A long heading for a training run that has to wrap onto two lines"
          classes={["Refund request", "Shipping delay", "Account and security", "Everything else"]}
          sample={{ text: "My parcel has been sitting at the depot for nine days and nobody answers", label: "Shipping delay" }}
          unit="support conversations"
          samples={1284000}
          heldOut={160500}
          inputs={6}
          hidden={7}
        />
      )}
      {kind === "bare" && <ModelTraining className="mx-auto" controls={false} speed={2} />}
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
                { value: "long", label: "Long labels" },
                { value: "bare", label: "No controls, 2×" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
