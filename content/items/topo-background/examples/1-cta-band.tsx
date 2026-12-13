"use client";

import { TopoBackground } from "@/components/ui/some-uiux/topo-background/topo-background";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "CTA band";
export const flush = true;

export default function TopoCtaBand() {
  return (
    <div className="px-4 py-10">
      <TopoBackground color="primary" density="low" labels={false} mask="radial" seed={7} className="mx-auto w-full max-w-[860px] rounded-2xl border border-border bg-card">
        <div className="flex flex-col items-start gap-4 px-6 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-10">
          <div>
            <h3 className="text-[22px] leading-tight font-semibold tracking-[-0.01em] text-foreground">See where your agents lose their way</h3>
            <p className="mt-1.5 max-w-[46ch] text-[14px] leading-relaxed text-muted-foreground">Trace every run across 30 days of history. Free for teams up to five.</p>
          </div>
          <Button className="shrink-0">Start tracing</Button>
        </div>
      </TopoBackground>
    </div>
  );
}
