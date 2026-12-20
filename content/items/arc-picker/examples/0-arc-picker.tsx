"use client";

import { useState } from "react";
import { ArcPicker, type ArcPickerSide } from "@/components/ui/some-uiux/arc-picker/arc-picker";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Arc picker";
export const flush = true;

const DRINKS = ["Ristretto", "Espresso", "Lungo", "Cortado", "Macchiato", "Flat white", "Cappuccino", "Oat latte", "Mocha", "Cold brew", "Affogato"].map((label) => ({ value: label.toLowerCase().replace(/ /g, "-"), label }));

export default function ArcPickerExample() {
  const [side, setSide] = useState<ArcPickerSide>("right");
  const [drink, setDrink] = useState("cortado");
  const label = DRINKS.find((d) => d.value === drink)?.label;
  return (
    <>
      <div className="grid place-items-center px-4 py-8 sm:py-10">
        <div className="grid w-full max-w-md gap-3">
          <p id="ap-drink" className="text-center text-[13px] text-muted-foreground">
            Your order: <span className="font-medium text-foreground">{label}</span>
          </p>
          <div className="rounded-2xl border border-border bg-card shadow-xs">
            <ArcPicker aria-labelledby="ap-drink" options={DRINKS} value={drink} onValueChange={setDrink} side={side} name="drink" />
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Side">
            <SegmentedControl
              aria-label="Side"
              size="sm"
              value={side}
              onValueChange={(v) => setSide(v as ArcPickerSide)}
              options={[
                { value: "right", label: "Right" },
                { value: "left", label: "Left" },
                { value: "top", label: "Top" },
                { value: "bottom", label: "Bottom" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
