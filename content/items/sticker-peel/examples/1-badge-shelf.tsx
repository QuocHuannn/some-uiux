"use client";

import { useState } from "react";
import { BookOpen, Flame, Moon, Target } from "lucide-react";
import { StickerPeel, type StickerItem } from "@/components/ui/some-uiux/sticker-peel/sticker-peel";

export const title = "Badge shelf";

const BADGES: StickerItem[] = [
  { id: "streak", label: "Seven-day streak badge", cut: "circle", x: 0.2, y: 0.5, tilt: -6, face: <span className="grid size-14 place-items-center bg-chart-5 text-background"><Flame className="size-6" strokeWidth={2.2} /></span> },
  { id: "owl", label: "Night owl badge", cut: "circle", x: 0.42, y: 0.38, tilt: 4, face: <span className="grid size-14 place-items-center bg-chart-1 text-background"><Moon className="size-6" strokeWidth={2.2} /></span> },
  { id: "words", label: "First hundred words badge", cut: "circle", x: 0.63, y: 0.6, tilt: -2, face: <span className="grid size-14 place-items-center bg-chart-3 text-background"><BookOpen className="size-6" strokeWidth={2.2} /></span> },
  { id: "quiz", label: "Perfect quiz badge", cut: "circle", x: 0.83, y: 0.42, tilt: 9, face: <span className="grid size-14 place-items-center bg-chart-4 text-foreground"><Target className="size-6" strokeWidth={2.2} /></span> },
];

export default function BadgeShelfExample() {
  const [last, setLast] = useState<string | null>(null);
  const [prev, setPrev] = useState<Record<string, { x: number; y: number }>>(() => Object.fromEntries(BADGES.map((b) => [b.id, { x: b.x, y: b.y }])));

  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col gap-3 py-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold">Your badges</h3>
        <span className="text-xs text-muted-foreground">4 earned this month</span>
      </div>
      <StickerPeel
        label="Badge shelf"
        items={BADGES}
        onPlacementsChange={(next) => {
          // The badge whose spot changed is the one just pressed down.
          const moved = BADGES.find((b) => prev[b.id]?.x !== next[b.id]?.x || prev[b.id]?.y !== next[b.id]?.y);
          setPrev(next);
          setLast(moved?.label.replace(/ badge$/, "") ?? null);
        }}
        className="h-44 border border-border bg-muted/60 bg-[radial-gradient(circle,color-mix(in_oklab,var(--color-foreground)_10%,transparent)_1px,transparent_1.5px)] bg-[size:14px_14px]"
      />
      <p className="text-xs text-muted-foreground">{last ? `Moved ${last}. Your shelf is saved to your profile.` : "Arrange them the way you want visitors to see them."}</p>
    </div>
  );
}
