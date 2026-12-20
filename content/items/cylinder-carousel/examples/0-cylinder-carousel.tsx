"use client";

import { useState } from "react";
import { CylinderCarousel } from "@/components/ui/some-uiux/cylinder-carousel/cylinder-carousel";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Cylinder carousel";
export const flush = true;

/** Eight palettes, each a two-stop gradient. */
const BOARDS = [
  { name: "Tidepool", from: "oklch(0.72 0.11 200)", to: "oklch(0.45 0.09 240)" },
  { name: "Ember", from: "oklch(0.78 0.15 60)", to: "oklch(0.55 0.2 30)" },
  { name: "Moss", from: "oklch(0.78 0.12 135)", to: "oklch(0.48 0.09 155)" },
  { name: "Dusk", from: "oklch(0.7 0.13 320)", to: "oklch(0.42 0.12 285)" },
  { name: "Citrus", from: "oklch(0.9 0.15 100)", to: "oklch(0.72 0.17 70)" },
  { name: "Glacier", from: "oklch(0.92 0.04 220)", to: "oklch(0.66 0.08 235)" },
  { name: "Plum", from: "oklch(0.62 0.14 350)", to: "oklch(0.38 0.1 320)" },
  { name: "Sandstone", from: "oklch(0.84 0.07 70)", to: "oklch(0.6 0.09 45)" },
];

export default function CylinderCarouselExample() {
  const [variant, setVariant] = useState<"concave" | "convex">("concave");
  const [auto, setAuto] = useState(false);
  const [front, setFront] = useState(0);
  return (
    <>
      <div className="mx-auto grid w-full max-w-4xl gap-3 px-4 py-10 sm:py-12">
        <CylinderCarousel label="Palettes" itemLabel={(i, n) => `${BOARDS[i].name}, ${i + 1} of ${n}`} variant={variant} autoRotate={auto} onIndexChange={setFront} itemSize={180}>
          {BOARDS.map((b) => (
            <div key={b.name} className="relative size-full overflow-hidden rounded-[22%] shadow-[0_10px_30px_-12px_rgb(0_0_0/0.45)]" style={{ background: `linear-gradient(145deg, ${b.from}, ${b.to})` }}>
              <span className="absolute inset-x-0 bottom-[9%] mx-auto w-fit rounded-full bg-background/90 px-2.5 py-0.5 text-[12px] font-medium text-foreground">{b.name}</span>
            </div>
          ))}
        </CylinderCarousel>
        <p className="text-center text-[12.5px] text-muted-foreground">
          In front: <span className="font-medium text-foreground">{BOARDS[front].name}</span>
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shape">
            <SegmentedControl
              aria-label="Shape"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as "concave" | "convex")}
              options={[
                { value: "concave", label: "Concave" },
                { value: "convex", label: "Convex" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Motion">
            <Switch checked={auto} onCheckedChange={setAuto} label="Auto-roll" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
