"use client";

import { WaterCaustics, type WaterCausticsVariant } from "@/components/ui/some-uiux/blocks/backgrounds/water-caustics";

export const title = "Surface study";

const PLATES: { variant: WaterCausticsVariant; name: string; note: string }[] = [
  { variant: "shallow", name: "Shallow", note: "Turquoise shallows over warm pale limestone" },
  { variant: "pool", name: "Pool", note: "Clear sky-blue water over a tiled pool floor" },
  { variant: "onsen", name: "Onsen", note: "Mineral green water over dark river stone" },
  { variant: "paper", name: "Paper", note: "Monochrome light on cold-press cotton" },
];

/** Every surface side by side, each on a feathered print edge, as swatches for picking a mood. */
export default function WaterCausticsStudyExample() {
  return (
    <div className="w-full px-4 py-6 sm:px-8">
      <ul className="grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2">
        {PLATES.map((p, i) => (
          <li key={p.variant} className="flex flex-col gap-3">
            <WaterCaustics variant={p.variant} edge="organic" seed={19 + i * 7} className="aspect-[16/10] w-full" />
            <div>
              <p className="text-[14px] font-semibold">{p.name}</p>
              <p className="text-[13px] leading-snug text-muted-foreground">{p.note}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center text-[13px] text-muted-foreground">Click or drag across a plate to ripple the water.</p>
    </div>
  );
}
