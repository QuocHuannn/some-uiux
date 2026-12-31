"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { ZipperReveal } from "@/components/ui/some-uiux/zipper-reveal/zipper-reveal";

export const title = "Zipper Reveal";
export const flush = true;

export default function ZipperRevealExample() {
  const [held, setHeld] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[388px] px-3 py-6">
      <ZipperReveal label="The winter drop" print="Winter drop" color="color-mix(in oklab, var(--chart-5) 78%, black)" printColor="color-mix(in oklab, var(--chart-5) 14%, white)" footer="Members only, until Sunday.">
        <div className="flex min-h-[430px] flex-col p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/demo/commerce-app/cap.webp" alt="A mushroom-shaped table lamp, lit" className="aspect-[4/3] w-full rounded-xl bg-muted object-cover" />
          <p className="mt-4 px-1 text-[20px] leading-tight font-semibold tracking-[-0.02em]">Hollow lamp, in cream</p>
          <p className="mt-1 px-1 text-[13.5px] leading-relaxed text-pretty text-muted-foreground">Blown glass, one run of 300. Ships from 12 January.</p>
          <div className="mt-auto flex items-center justify-between px-1 pt-4">
            <span className="text-[15px] font-medium tabular-nums">€148</span>
            <Button variant={held ? "secondary" : "primary"} aria-pressed={held} onClick={() => setHeld(!held)}>
              {held ? "Held for you" : "Reserve one"}
            </Button>
          </div>
        </div>
      </ZipperReveal>
    </div>
  );
}
