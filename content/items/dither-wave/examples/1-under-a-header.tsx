"use client";

import { DitherWave } from "@/components/ui/some-uiux/blocks/backgrounds/dither-wave";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Under a header";
export const flush = true;

/** A hero background that hangs from the top: clearTop keeps a 64px strip clean for a header over it. */
export default function DitherWaveHeaderExample() {
  return (
    <div className="relative isolate w-full overflow-hidden">
      <DitherWave direction="hang" level={0.62} amplitude={0.1} fade={0.3} clearTop={64} color="#0ea5e9" className="absolute inset-0" />
      <div className="relative flex h-16 items-center justify-between border-b border-transparent px-5">
        <span className="text-[15px] font-semibold tracking-tight">Northwind</span>
        <Button size="sm">Sign up</Button>
      </div>
      <div className="relative flex min-h-[18rem] flex-col items-center justify-end gap-3 px-6 pt-10 pb-12 text-center">
        <h3 className="max-w-[20ch] text-balance text-[26px] leading-[1.1] font-semibold tracking-[-0.02em]">Agents that report back</h3>
        <p className="max-w-[44ch] text-pretty text-[14px] leading-relaxed text-muted-foreground">The wave hangs from the top and leaves the header strip clean.</p>
      </div>
    </div>
  );
}
