"use client";

import { WindowBlinds, type WindowBlindsVariant } from "@/components/ui/some-uiux/blocks/backgrounds/window-blinds";

export const title = "Light across the day";

const PLATES: { variant: WindowBlindsVariant; name: string; note: string }[] = [
  { variant: "morning", name: "Morning", note: "Cool cream plaster and soft, pale slat shadows" },
  { variant: "golden", name: "Golden", note: "Late sun in warm amber bands across limewash" },
  { variant: "dusk", name: "Dusk", note: "Low violet light and long, deep shadows" },
  { variant: "paper", name: "Paper", note: "Grey shadows on a sheet of cotton paper" },
];

/** Every surface side by side, each on a feathered print edge, as swatches for picking a mood. */
export default function WindowBlindsStudyExample() {
  return (
    <div className="w-full px-4 py-6 sm:px-8">
      <ul className="grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2">
        {PLATES.map((p, i) => (
          <li key={p.variant} className="flex flex-col gap-3">
            <WindowBlinds variant={p.variant} edge="organic" seed={19 + i * 7} className="aspect-[16/10] w-full" />
            <div>
              <p className="text-[14px] font-semibold">{p.name}</p>
              <p className="text-[13px] leading-snug text-muted-foreground">{p.note}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center text-[13px] text-muted-foreground">Point at a plate to tilt its slats; click for a breeze.</p>
    </div>
  );
}
