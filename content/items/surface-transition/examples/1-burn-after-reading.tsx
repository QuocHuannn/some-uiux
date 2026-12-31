"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SurfaceTransition } from "@/components/ui/some-uiux/surface-transition/surface-transition";

export const title = "Burn after reading";
export const flush = true;

export default function BurnAfterReading() {
  const [read, setRead] = useState(false);
  return (
    <div className="flex min-h-[32rem] items-center justify-center px-4 py-12">
      <SurfaceTransition transitionKey={read ? "gone" : "note"} variant="ember" announce={read ? "The note is destroyed." : undefined} className="w-full max-w-[340px]">
        {read ? (
          <div className="rounded-2xl border border-dashed bg-background p-6 text-center">
            <h3 className="text-[16px] font-semibold">Nothing left to read</h3>
            <p className="mt-1.5 text-[13.5px] text-pretty text-muted-foreground">The note was opened once and is gone from our side too.</p>
            <Button className="mt-5" variant="secondary" data-autofocus onClick={() => setRead(false)}>
              Write a new note
            </Button>
          </div>
        ) : (
          <div className="rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-26px_rgb(0_0_0/0.35)]">
            <p className="text-[13px] text-muted-foreground">One-time note from Ines</p>
            <p className="mt-4 text-[17px] leading-relaxed text-pretty">The spare key is under the third pot from the left. The alarm wants this, then the green button:</p>
            <p className="mt-4 rounded-xl bg-muted py-4 text-center font-mono text-[26px] font-medium tracking-[0.2em] tabular-nums">4471 09</p>
            <p className="mt-4 text-[13.5px] text-muted-foreground">Water the fig on Sunday. Thank you!</p>
            <Button className="mt-6 w-full" size="lg" data-autofocus onClick={() => setRead(true)}>
              Burn this note
            </Button>
          </div>
        )}
      </SurfaceTransition>
    </div>
  );
}
