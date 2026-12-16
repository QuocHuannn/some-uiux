"use client";

import { useState } from "react";
import { SeatManager } from "@/components/ui/some-uiux/seat-manager/seat-manager";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Seat Manager";

export default function SeatManagerExample() {
  const [run, setRun] = useState(0);
  return (
    <>
      <SeatManager key={run} className="mx-auto" />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Demo">
            <Button size="sm" variant="secondary" onClick={() => setRun((n) => n + 1)}>
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
