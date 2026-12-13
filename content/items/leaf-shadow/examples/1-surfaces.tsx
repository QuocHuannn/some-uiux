"use client";

import { LeafShadow, type LeafShadowVariant } from "@/components/ui/some-uiux/blocks/backgrounds/leaf-shadow";

export const title = "Surfaces";

const PLATES: { variant: LeafShadowVariant; name: string; note: string }[] = [
  { variant: "grass", name: "Grass", note: "Dappled light over fine grass blades" },
  { variant: "crayon", name: "Crayon", note: "Waxy strokes with a hand-drawn grain" },
  { variant: "pastel", name: "Pastel", note: "Soft chalk tones, low contrast" },
  { variant: "meadow", name: "Meadow", note: "Wild green with warm flecks of sun" },
  { variant: "paper", name: "Paper", note: "Grey shade on plain cotton paper" },
];

/** Every surface side by side, each on a feathered print edge, as swatches for picking a mood. */
export default function LeafShadowStudyExample() {
  return (
    <div className="w-full px-4 py-6 sm:px-8">
      <ul className="grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
        {PLATES.map((p, i) => (
          <li key={p.variant} className="flex flex-col gap-3">
            <LeafShadow variant={p.variant} edge="organic" seed={13 + i * 7} className="aspect-[16/10] w-full" />
            <div>
              <p className="text-[14px] font-semibold">{p.name}</p>
              <p className="text-[13px] leading-snug text-muted-foreground">{p.note}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center text-[13px] text-muted-foreground">Move across a plate to part the leaves; click for a gust.</p>
    </div>
  );
}
