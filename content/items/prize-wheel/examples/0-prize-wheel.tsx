"use client";

import { useState } from "react";
import { PrizeWheel } from "@/components/ui/some-uiux/prize-wheel/prize-wheel";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { CAFE_PERKS } from "./demo-data";

export const title = "Prize Wheel";

export default function PrizeWheelExample() {
  const [spins, setSpins] = useState("many");
  const [chances, setChances] = useState(true);
  const [last, setLast] = useState<string>();

  return (
    <>
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-2">
        <PrizeWheel
          key={spins}
          segments={CAFE_PERKS}
          title="Your tenth stamp earned a spin"
          description="Eight treats on the wheel, from a pastry to the house mug. Read your code out to the barista."
          singleSpin={spins === "once"}
          hideChances={!chances}
          seed={42}
          onLand={(_, segment) => setLast(segment.name)}
        />
        <p className="text-center text-xs text-muted-foreground">{last ? `Last result: ${last}` : "No spins yet"}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Spins">
            <SegmentedControl
              aria-label="Spins allowed"
              size="sm"
              value={spins}
              onValueChange={setSpins}
              options={[
                { value: "many", label: "As many as you like" },
                { value: "once", label: "One spin" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Chances">
            <Switch checked={chances} onCheckedChange={setChances} label="List the chances" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
