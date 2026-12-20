"use client";

import { useState } from "react";
import { MetallicButton } from "@/components/ui/some-uiux/metallic-button/metallic-button";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Launch card";

export default function LaunchCardExample() {
  const [joined, setJoined] = useState(false);
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <section aria-labelledby="mb-launch" className="grid w-full max-w-md justify-items-center gap-4 rounded-2xl border border-border bg-[radial-gradient(120%_80%_at_50%_0%,color-mix(in_oklab,var(--foreground)_6%,transparent),transparent)] px-6 pt-10 pb-6 text-center shadow-xs">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">Series 3 · hand-finished</p>
        <h3 id="mb-launch" className="text-2xl font-semibold tracking-tight">
          The brushed steel edition
        </h3>
        <p className="max-w-xs text-[13.5px] leading-relaxed text-muted-foreground">Two hundred numbered pieces, each one polished by hand. Reserve yours before the first batch ships in March.</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          <MetallicButton size="lg" className="px-6" onClick={() => setJoined(true)} aria-describedby="mb-status">
            {joined ? "Reserved" : "Reserve a piece"}
          </MetallicButton>
          <Button size="lg" variant="ghost">
            See the details
          </Button>
        </div>
        <p id="mb-status" aria-live="polite" className="-mt-1 min-h-5 text-[12.5px] text-muted-foreground">
          {joined ? "Piece 117 is held for you for 48 hours." : ""}
        </p>
      </section>
    </div>
  );
}
