"use client";

import { useState } from "react";
import { ReasoningTree } from "@/components/ui/some-uiux/reasoning-tree/reasoning-tree";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function ReasoningTreeEdgeCases() {
  const [kind, setKind] = useState("shallow");
  return (
    <>
      {kind === "shallow" && (
        <ReasoningTree
          key="shallow"
          className="mx-auto"
          model={{ name: "Lumen 4 Pro" }}
          question="Which name should the new CLI ship with?"
          thoughts={[
            { label: "dock", score: 0.62 },
            { label: "harbor", score: 0.71 },
            { label: "pier", score: 0.55 },
          ]}
        />
      )}
      {kind === "long" && (
        <ReasoningTree
          key="long"
          className="mx-auto"
          model={{ name: "Lumen 4 Pro" }}
          question="A question long enough to wrap onto three lines in the root node, to check that it clamps without pushing the first column around"
          thoughts={[
            { label: "A thought label far longer than four words that must truncate", score: 0.8, children: [{ label: "Another very long label that keeps going and going", score: 0.9 }] },
            { label: "Short one", score: 0.4 },
          ]}
        />
      )}
      {kind === "manual" && <ReasoningTree key="manual" className="mx-auto" autoPlay={false} defaultBeamWidth={3} />}
      {kind === "bare" && <ReasoningTree key="bare" className="mx-auto" controls={false} loop />}
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "shallow", label: "One level" },
                { value: "long", label: "Long text" },
                { value: "manual", label: "Waits, beam 3" },
                { value: "bare", label: "No controls, repeats" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
