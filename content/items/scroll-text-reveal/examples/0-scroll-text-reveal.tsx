"use client";

import { ScrollTextReveal } from "@/components/ui/some-uiux/scroll-text-reveal/scroll-text-reveal";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Scroll Text Reveal";
export const flush = true;

export default function ScrollTextRevealExample() {
  return (
    <>
      {/* The reveal follows the nearest scroller: here the preview box, on a page the window. */}
      <div
        role="region"
        aria-label="Scroll to reveal the text"
        tabIndex={0}
        className="h-[520px] overflow-y-auto overscroll-contain bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div className="mx-auto flex max-w-[640px] flex-col px-6">
          <p className="pt-16 text-[13px] font-medium text-muted-foreground">Why we built it</p>
          <div className="h-[120px]" />
          <ScrollTextReveal range={[30, 70]} className="text-[26px] leading-[1.35] font-semibold tracking-tight sm:text-[32px]">
            Most agent runs fail quietly. A tool times out, a retry hides the error, and the answer still looks confident. We built a run view where every step, every token and every cost is on the record, so you can see what happened before a customer does.
          </ScrollTextReveal>
          <div className="h-[420px]" />
        </div>
      </div>
      <ExamplePanel>
        <p className="text-center text-[12px] text-muted-foreground">Scroll inside the preview</p>
      </ExamplePanel>
    </>
  );
}
