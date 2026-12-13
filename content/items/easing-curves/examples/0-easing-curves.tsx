"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { EasingCurves, EASING_PRESETS, type Bezier } from "@/components/ui/some-uiux/easing-curves/easing-curves";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Easing Curves";

const OUT = EASING_PRESETS.find((p) => p.id === "kit-out")!.value;
const COMPARE: Record<string, { label: string; value: Bezier } | null> = {
  linear: { label: "Linear", value: [0, 0, 1, 1] },
  ease: { label: "Ease", value: [0.25, 0.1, 0.25, 1] },
  none: null,
};

export default function EasingCurvesExample() {
  const [curve, setCurve] = useState<Bezier>(OUT);
  const [compare, setCompare] = useState("linear");

  return (
    <>
      <div className="mx-auto w-full max-w-[880px] py-2">
        <EasingCurves title="Drawer open" value={curve} onValueChange={setCurve} compare={COMPARE[compare]} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Compare with">
            <SegmentedControl
              aria-label="Compare with"
              size="sm"
              value={compare}
              onValueChange={setCompare}
              options={[
                { value: "linear", label: "linear" },
                { value: "ease", label: "ease" },
                { value: "none", label: "None" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
