"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Slider } from "@/components/ui/some-uiux/slider";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";
import { cn } from "@/lib/some-uiux/utils";

export const title = "Shimmer Text";
export const flush = true;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

function StepDot({ state }: { state: "done" | "active" | "todo" }) {
  if (state === "done")
    return (
      <span className="grid size-5 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 [&_svg]:size-3">
        <Check />
      </span>
    );
  return <span className="size-5 rounded-full border border-dashed border-muted-foreground/40" aria-hidden="true" />;
}

export default function ShimmerTextExample() {
  const [variant, setVariant] = useState<"wave" | "sweep">("wave");
  const [duration, setDuration] = useState(2);
  const [spread, setSpread] = useState(6);
  const [working, setWorking] = useState(true);

  return (
    <>
      <div className="flex justify-center px-4 pb-[41px] pt-[41px]">
        <div className="w-full max-w-[416px] rounded-[14px] border bg-card px-5 pb-5 pt-[19px] shadow-sm">
          <div className="flex items-center gap-3 border-b pb-[13px]">
            <span className="grid size-9 place-items-center rounded-[9px] bg-foreground text-[13px] font-semibold text-background">OR</span>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-medium">Orchestrator</div>
              <div className="truncate text-[12.5px] text-muted-foreground">Atlas Max 5 · Fix flaky webhook test</div>
            </div>
            <span className="rounded-full bg-muted px-2.5 py-1 text-[12px] tabular-nums text-muted-foreground">12 s · $0.04</span>
          </div>
          <ol className="flex flex-col gap-3 pt-4 text-[13.5px]">
            <li className="flex items-center gap-3">
              <StepDot state="done" />
              <span className="flex-1">Read the failing test</span>
              <span className="text-[12.5px] tabular-nums text-muted-foreground">0.8 s</span>
            </li>
            <li className="flex items-center gap-3">
              <StepDot state="active" />
              <ShimmerText text="Patching the retry loop in webhooks.ts" variant={variant} duration={duration} spread={spread} active={working} className="font-medium" />
            </li>
            <li className="flex items-center gap-3 text-muted-foreground">
              <StepDot state="todo" />
              <span>Run the tests in the sandbox</span>
            </li>
          </ol>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Variant">
            <SegmentedControl
              aria-label="Variant"
              size="sm"
              value={variant}
              onValueChange={(v) => setVariant(v as "wave" | "sweep")}
              options={[
                { value: "wave", label: "Wave" },
                { value: "sweep", label: "Sweep" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Duration">
            <div className="flex items-center gap-2.5">
              <Slider aria-label="Duration" size="sm" min={1} max={5} step={0.5} value={duration} onValueChange={setDuration} className="w-40" />
              <span className="text-[12.5px] leading-4 tabular-nums text-muted-foreground">{duration}s</span>
            </div>
          </PanelRow>
          <PanelRow label="Spread">
            <div className="flex items-center gap-2.5">
              <Slider aria-label="Spread" size="sm" min={2} max={14} value={spread} onValueChange={setSpread} className="w-40" />
              <span className="text-[12.5px] leading-4 tabular-nums text-muted-foreground">{spread}</span>
            </div>
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" icon={working ? <Check /> : undefined} aria-pressed={working} className={cn(working && PRESSED)} onClick={() => setWorking((w) => !w)}>
            Working
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
