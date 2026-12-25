"use client";

import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { ScratchReveal } from "@/components/ui/some-uiux/scratch-reveal/scratch-reveal";

export const title = "Scratch Reveal";
export const flush = true;

export default function ScratchRevealExample() {
  return (
    <div className="mx-auto w-full max-w-sm px-3 py-6 sm:py-10">
      <div className="rounded-2xl border bg-card p-4 shadow-xs">
        <h3 className="text-[16px] font-semibold tracking-[-0.01em]">Your card from the bakery</h3>
        <p className="mt-1 mb-4 text-[13px] leading-relaxed text-muted-foreground">Every card has something on it. Nothing to buy first.</p>
        <ScratchReveal label="Your bakery card" footer="Good until 31 January, once per person.">
          <div className="grid min-h-36 place-content-center justify-items-center gap-1 p-4 text-center">
            <p className="text-[22px] font-semibold tracking-[-0.02em]">A free cinnamon bun</p>
            <p className="text-[13px] text-muted-foreground">Say this at the counter, or paste it when you order.</p>
            <span className="mt-2 flex items-center gap-2 rounded-lg bg-muted py-1 pr-1 pl-3">
              <code className="font-mono text-[14px] font-medium tracking-wide">BUN-7K2M</code>
              <CopyButton value="BUN-7K2M" label="Copy the code" size="xs" iconOnly variant="ghost" />
            </span>
          </div>
        </ScratchReveal>
      </div>
    </div>
  );
}
