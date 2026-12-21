"use client";

import { useState } from "react";
import { Egg, Grid3x3, Hexagon, House } from "lucide-react";
import { StepLayers, type StepLayer } from "@/components/ui/some-uiux/step-layers/step-layers";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Step Layers";
export const flush = true;

/** The boxes of a beehive, top to bottom, for a beginners' beekeeping course. Copy is our own. */
const HIVE: StepLayer[] = [
  { id: "roof", label: "Roof", mark: <House aria-hidden="true" />, description: "A metal-clad lid that keeps rain out. Lift it slowly and set it upside down beside the hive." },
  { id: "super", label: "Honey super", mark: <Hexagon aria-hidden="true" />, description: "Shallow frames where the bees store surplus honey. This is the box you harvest in late summer." },
  { id: "excluder", label: "Queen excluder", mark: <Grid3x3 aria-hidden="true" />, description: "A slotted sheet workers can pass through but the larger queen cannot, so no brood is laid in the honey." },
  { id: "brood", label: "Brood box", mark: <Egg aria-hidden="true" />, description: "Deep frames where the queen lays. Check it every week in spring for eggs and space." },
];

export default function StepLayersExample() {
  const [index, setIndex] = useState(0);
  const atEnd = index === HIVE.length - 1;

  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-6 px-4 py-10">
      <div>
        <h3 className="text-[16px] font-semibold tracking-tight">Inside the hive</h3>
        <p className="text-[13px] text-muted-foreground">Week 2 of the beginners&apos; course: the boxes, from the top down.</p>
      </div>
      <StepLayers steps={HIVE} index={index} onIndexChange={setIndex} label="Hive boxes" />
      <div className="flex justify-end">
        <Button variant="secondary" size="sm" onClick={() => setIndex(atEnd ? 0 : index + 1)}>
          {atEnd ? "Back to the roof" : "Next box"}
        </Button>
      </div>
    </div>
  );
}
