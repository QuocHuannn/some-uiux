"use client";

import { ScrollTextReveal } from "@/components/ui/some-uiux/scroll-text-reveal/scroll-text-reveal";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "As a statement";
export const flush = true;

export default function AsAStatementExample() {
  return (
    <>
      <div
        role="region"
        aria-label="Scroll to reveal the statement"
        tabIndex={0}
        className="h-[520px] overflow-y-auto overscroll-contain bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div className="mx-auto max-w-[760px] px-6 pt-[360px] pb-[380px] text-center">
          <ScrollTextReveal as="h2" range={[10, 45]} to="var(--chart-1)" className="text-[32px] leading-[1.2] font-bold tracking-tight text-balance sm:text-[44px]">
            Agents should show their work. Every step, every source, every cent.
          </ScrollTextReveal>
          <p className="mt-6 text-[14px] text-muted-foreground">Open runs, open costs, open sources.</p>
        </div>
      </div>
      <ExamplePanel>
        <p className="text-center text-[12px] text-muted-foreground">Scroll inside the preview</p>
      </ExamplePanel>
    </>
  );
}
