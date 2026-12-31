"use client";

import { DraftingRuler } from "@/components/ui/some-uiux/drafting-ruler/drafting-ruler";

export const title = "Drafting Ruler";
export const flush = true;

export default function DraftingRulerExample() {
  return (
    <div className="mx-auto w-full max-w-[520px] px-5 py-8 sm:py-10">
      <DraftingRuler
        label="Fountain pen, measured for the shop"
        span={13.5}
        unit="cm"
        second={{ unit: "in", per: 2.54, divisions: 8 }}
        length={14}
        lineColor="oklch(0.55 0.17 30)"
        engraving="20 °C"
        defaultPose={{ x: 3.86, y: 12.72, angle: -49 }}
        defaultValue={[{ id: "pen", from: { x: 2.12, y: 11.18 }, to: { x: 11.13, y: 0.81 } }]}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demo/stationery/fountain-pen.webp" alt="A cedar brown fountain pen lying at an angle" className="aspect-square w-full object-cover" />
      </DraftingRuler>
    </div>
  );
}
