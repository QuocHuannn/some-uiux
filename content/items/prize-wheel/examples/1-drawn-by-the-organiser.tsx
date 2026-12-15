"use client";

import { useState } from "react";
import { PrizeWheel } from "@/components/ui/some-uiux/prize-wheel/prize-wheel";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { RAFFLE } from "./demo-data";

export const title = "Drawn by the organiser";

export default function DrawnByTheOrganiserExample() {
  // Stands in for a draw made on the server before the page lets anyone spin.
  const [drawn, setDrawn] = useState("lamp");
  const index = Math.max(0, RAFFLE.findIndex((s) => s.id === drawn));

  return (
    <>
      <div className="mx-auto w-full max-w-[720px]">
        <PrizeWheel key={drawn} segments={RAFFLE} singleSpin drawIndex={() => index} title="End-of-term raffle" description="One spin per member. The prize was set aside when you signed in." label="Raffle wheel" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Drawn prize">
            <SegmentedControl
              aria-label="Prize the organiser drew"
              size="sm"
              value={drawn}
              onValueChange={setDrawn}
              options={[
                { value: "lamp", label: "Desk lamp" },
                { value: "plant", label: "Desk plant" },
                { value: "pens", label: "Pen set" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
