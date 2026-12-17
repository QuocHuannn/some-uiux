"use client";

import { useState } from "react";
import { StickerPeel, type StickerItem, type StickerSpot } from "@/components/ui/some-uiux/sticker-peel/sticker-peel";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Sticker Peel";

const STICKERS: StickerItem[] = [
  {
    id: "sunrise",
    label: "Sunrise sticker",
    cut: "circle",
    x: 0.22,
    y: 0.75,
    tilt: -8,
    face: (
      <svg viewBox="0 0 64 64" className="block size-16 bg-chart-4">
        <circle cx="32" cy="40" r="14" className="fill-background" />
        <rect x="8" y="40" width="48" height="16" className="fill-chart-4" />
        <path d="M10 42h44M16 48h32" className="stroke-background" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "fresh-ink",
    label: "Fresh ink sticker",
    cut: "capsule",
    x: 0.72,
    y: 0.2,
    tilt: 5,
    face: <span className="block bg-foreground px-4 py-1.5 text-[13px] font-semibold tracking-tight text-background">fresh ink</span>,
  },
  {
    id: "cactus",
    label: "Cactus sticker",
    cut: "square",
    x: 0.78,
    y: 0.6,
    tilt: 11,
    face: (
      <svg viewBox="0 0 56 56" className="block size-14 bg-muted">
        <path d="M28 46V14M28 30h-8v-8M28 26h8v-6" className="stroke-chart-3" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M17 46h22" className="stroke-foreground/40" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "open-studio",
    label: "Open studio sticker",
    cut: "capsule",
    x: 0.34,
    y: 0.47,
    tilt: -4,
    face: <span className="block bg-primary px-3.5 py-1 text-[12px] font-medium text-primary-foreground">open studio · sat</span>,
  },
  {
    id: "spiral",
    label: "Spiral sticker",
    cut: "circle",
    x: 0.52,
    y: 0.76,
    tilt: 0,
    face: (
      <svg viewBox="0 0 48 48" className="block size-12 bg-chart-5">
        <path d="M24 24c0-2 3-2 3 0 0 4-6 4-6 0 0-6 9-6 9 0 0 8-12 8-12 0 0-10 15-10 15 0" className="stroke-background" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </svg>
    ),
  },
];

const HOME = Object.fromEntries(STICKERS.map((s) => [s.id, { x: s.x, y: s.y, tilt: s.tilt ?? 0 }]));
const ROW: Record<string, StickerSpot> = {
  sunrise: { x: 0.16, y: 0.8, tilt: 0 },
  spiral: { x: 0.32, y: 0.8, tilt: 0 },
  cactus: { x: 0.48, y: 0.8, tilt: 0 },
  "open-studio": { x: 0.7, y: 0.8, tilt: 0 },
  "fresh-ink": { x: 0.7, y: 0.62, tilt: 0 },
};

export default function StickerPeelExample() {
  const [spots, setSpots] = useState<Record<string, StickerSpot>>(HOME);
  const [moves, setMoves] = useState(0);

  return (
    <>
      <div className="mx-auto w-full max-w-[520px] py-4">
        <StickerPeel
          label="Sketchbook cover"
          items={STICKERS}
          placements={spots}
          onPlacementsChange={(next) => {
            setSpots(next);
            setMoves((m) => m + 1);
          }}
          className="aspect-square border border-border bg-card shadow-sm sm:aspect-[4/3]"
        >
          {/* The cover: a printed plate and the elastic band. */}
          <div aria-hidden className="absolute top-5 left-5 flex flex-col gap-0.5 rounded-md border border-dashed border-border px-3 py-2">
            <span className="text-[11px] tracking-wide text-muted-foreground uppercase">Sketchbook</span>
            <span className="text-sm font-medium">No. 3 · Tomasz Ilunga</span>
          </div>
          <div aria-hidden className="absolute inset-y-0 right-8 w-2.5 bg-foreground/10" />
        </StickerPeel>
        <p className="mt-3 text-center text-xs text-muted-foreground tabular-nums">{moves === 0 ? "Nothing moved yet" : `${moves} ${moves === 1 ? "move" : "moves"} saved`}</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => setSpots(ROW)}>
                Line them up
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setSpots(HOME)}>
                Start over
              </Button>
            </div>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
