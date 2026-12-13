"use client";

import { useState } from "react";
import { Sheet, type SheetSide } from "@/components/ui/some-uiux/sheet";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Sheet";
export const flush = true;

const SIDES: { side: SheetSide; label: string }[] = [
  { side: "right", label: "Right" },
  { side: "left", label: "Left" },
  { side: "top", label: "Top" },
  { side: "bottom", label: "Bottom drawer" },
];

export default function SheetExample() {
  const [side, setSide] = useState<SheetSide | null>(null);
  const [last, setLast] = useState<SheetSide>("right");
  return (
    <div className="flex flex-col items-center gap-7 px-4 py-10">
      <div className="flex flex-wrap justify-center gap-2.5">
        {SIDES.map((s) => (
          <Button
            key={s.side}
            variant="secondary"
            onClick={() => {
              setLast(s.side);
              setSide(s.side);
            }}
          >
            {s.label}
          </Button>
        ))}
      </div>
      <p className="max-w-[24rem] text-center text-[13px] leading-5 text-muted-foreground">On a phone, open the bottom drawer and drag its handle down to close it.</p>
      <Sheet
        open={side !== null}
        onOpenChange={(o) => !o && setSide(null)}
        side={last}
        title="Run details"
        description="Backfill tax IDs, 4 m 12 s."
        footer={<Button onClick={() => setSide(null)}>Close</Button>}
      >
        <p className="text-[13.5px] text-muted-foreground">Three steps finished. One step is waiting for your approval.</p>
      </Sheet>
    </div>
  );
}
