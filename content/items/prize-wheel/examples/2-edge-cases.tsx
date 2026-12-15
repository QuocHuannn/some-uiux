"use client";

import { useState } from "react";
import { PrizeWheel } from "@/components/ui/some-uiux/prize-wheel/prize-wheel";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { COIN, TWELVE } from "./demo-data";

export const title = "Edge cases";

export default function PrizeWheelEdgeCases() {
  const [kind, setKind] = useState("two");

  return (
    <>
      <div className="mx-auto w-full max-w-[720px]">
        {kind === "two" ? (
          <PrizeWheel key="two" segments={COIN} title="Who opens tonight's debate?" description="Both teams have the same chance. Spin once the captains are ready." seed={3} />
        ) : kind === "twelve" ? (
          <PrizeWheel key="twelve" segments={TWELVE} title="Which month do you host?" description="Every team hosts one meetup a year. December is busy, so it comes up half as often." seed={9} />
        ) : (
          <PrizeWheel key="bare" segments={TWELVE.slice(0, 5)} hideChances label="Month picker" />
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Edge case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "two", label: "Two slices" },
                { value: "twelve", label: "Twelve slices" },
                { value: "bare", label: "No heading or chances" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
