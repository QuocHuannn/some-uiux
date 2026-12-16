"use client";

import { useState } from "react";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { RevenueGlobe } from "@/components/ui/some-uiux/revenue-globe/revenue-globe";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Revenue Globe";

export default function RevenueGlobeExample() {
  const [held, setHeld] = useState(false);
  return (
    <>
      <RevenueGlobe live={!held} />
      <ExamplePanel>
        <div className="flex flex-wrap items-center gap-2">
          <Toggle variant="outline" size="sm" pressed={held} onPressedChange={setHeld}>
            Stop the clock
          </Toggle>
        </div>
      </ExamplePanel>
    </>
  );
}
