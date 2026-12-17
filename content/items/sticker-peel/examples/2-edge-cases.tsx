"use client";

import { useState } from "react";
import { StickerPeel, type StickerItem } from "@/components/ui/some-uiux/sticker-peel/sticker-peel";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Edge cases";

const TILE = "grid size-10 place-items-center bg-muted text-sm font-semibold tabular-nums";
const CROWDED: StickerItem[] = Array.from({ length: 12 }, (_, i) => ({
  id: `t${i}`,
  label: `Tile ${i + 1}`,
  cut: (["square", "circle", "capsule"] as const)[i % 3],
  x: 0.12 + (i % 4) * 0.25,
  y: 0.2 + Math.floor(i / 4) * 0.3,
  tilt: ((i * 37) % 21) - 10,
  face: i % 3 === 2 ? <span className="block bg-muted px-3 py-1 text-xs font-semibold tabular-nums">{`#${i + 1}`}</span> : <span className={TILE}>{i + 1}</span>,
}));
const NARROW: StickerItem[] = [
  { id: "a", label: "Pear sticker", cut: "circle", x: 0.3, y: 0.35, tilt: -10, face: <span className="grid size-12 place-items-center bg-chart-3 text-lg text-background">P</span> },
  { id: "b", label: "Long name sticker", cut: "capsule", x: 0.55, y: 0.7, tilt: 6, face: <span className="block bg-foreground px-3 py-1 text-xs font-medium whitespace-nowrap text-background">a rather long sticker name</span> },
];
const STEEP: StickerItem[] = [
  { id: "l", label: "Left edge sticker", cut: "square", x: 0.12, y: 0.5, tilt: -38, face: <span className={TILE}>L</span> },
  { id: "r", label: "Right edge sticker", cut: "capsule", x: 0.84, y: 0.24, tilt: 40, face: <span className="block bg-chart-1 px-4 py-1 text-xs font-medium text-background">tilted</span> },
  { id: "c", label: "Corner sticker", cut: "circle", x: 0.88, y: 0.8, tilt: 25, face: <span className="grid size-11 place-items-center bg-chart-4 text-sm font-semibold">C</span> },
];

export default function StickerPeelEdgeCases() {
  const [kind, setKind] = useState("crowded");
  return (
    <>
      <div className="mx-auto flex w-full max-w-[520px] justify-center py-4">
        {kind === "crowded" ? (
          <StickerPeel key="crowded" label="Crowded board" items={CROWDED} className="aspect-[4/3] border border-border bg-muted/50" />
        ) : kind === "narrow" ? (
          <StickerPeel key="narrow" label="Narrow board" items={NARROW} className="h-56 max-w-[260px] border border-border bg-card" />
        ) : (
          <StickerPeel key="steep" label="Board with tilted stickers at the edges" items={STEEP} className="h-56 border border-border bg-card" />
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Case">
            <SegmentedControl
              aria-label="Edge case"
              size="sm"
              value={kind}
              onValueChange={setKind}
              options={[
                { value: "crowded", label: "Twelve stickers" },
                { value: "narrow", label: "Narrow" },
                { value: "steep", label: "Steep tilt" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
