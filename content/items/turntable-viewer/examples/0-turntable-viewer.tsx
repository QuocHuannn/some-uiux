"use client";

import { useState } from "react";
import { TurntableViewer, type TurntableFinish } from "@/components/ui/some-uiux/turntable-viewer/turntable-viewer";

export const title = "Turntable Viewer";
export const flush = true;

// 40 renders of one turn per glaze, made for this demo (a ray-marched stoneware teapot, no photos).
const frames = (id: string) => Array.from({ length: 40 }, (_, i) => `/demo/turntable/${id}-${String(i).padStart(2, "0")}.webp`);

export const TEAPOT_FINISHES: TurntableFinish[] = [
  { id: "celadon", name: "Celadon", alt: "A round stoneware teapot in a glossy pale green glaze", frames: frames("celadon"), swatch: "radial-gradient(circle at 35% 30%, #d9ebe2, #8fb3a2 60%, #6f9584)" },
  { id: "chalk", name: "Chalk", alt: "A round stoneware teapot in a speckled matte white glaze", frames: frames("chalk"), swatch: "radial-gradient(circle at 35% 30%, #faf8f4, #dcd7cf 65%, #c3bdb3)" },
  { id: "iron", name: "Iron", alt: "A round stoneware teapot in a glossy black glaze that breaks to rust on the lid", frames: frames("iron"), swatch: "radial-gradient(circle at 35% 30%, #6a4a38, #1d1612 55%, #0c0907)" },
];

export const TEAPOT_VIEWS = [
  { at: 0, label: "Side" },
  { at: 90, label: "Handle" },
  { at: 180, label: "Other side" },
  { at: 270, label: "Spout" },
];

export default function TurntableViewerExample() {
  const [note, setNote] = useState("");
  return (
    <div className="grid gap-3 px-3 py-8 sm:px-8">
      <TurntableViewer
        product={{
          eyebrow: "Wheel-thrown stoneware · 0.9 l",
          name: "Rowan teapot",
          price: "$86",
          blurb: "A pinched spout that pours without a drip, and a lid with a locking lip that stays put when you tip the last cup out.",
          facts: [
            { label: "Holds", value: "4 cups" },
            { label: "Weight", value: "780 g" },
            { label: "Dishwasher", value: "Safe" },
          ],
        }}
        finishes={TEAPOT_FINISHES}
        views={TEAPOT_VIEWS}
        onAdd={(id) => setNote(`Demo only: nothing was ordered (${id}).`)}
      />
      <p className="min-h-5 text-center text-[12.5px] text-muted-foreground">{note}</p>
    </div>
  );
}
