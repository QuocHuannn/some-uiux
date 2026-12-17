"use client";

import { useEffect, useRef, useState } from "react";
import { Package, RotateCw } from "lucide-react";
import { MorphBlock, SkeletonMorph } from "@/components/ui/some-uiux/skeleton-morph/skeleton-morph";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Skeleton Morph";
export const flush = true;

const STOPS = [
  { what: "Left the sorting hub", when: "07:42" },
  { what: "Reached the city depot", when: "05:10" },
  { what: "Handed over by the shop", when: "Mon 18:20" },
];

export default function SkeletonMorphExample() {
  const [loading, setLoading] = useState(true);
  const [network, setNetwork] = useState<"quick" | "slow">("quick");
  const timer = useRef(0);
  const load = (ms: number) => {
    window.clearTimeout(timer.current);
    setLoading(true);
    timer.current = window.setTimeout(() => setLoading(false), ms);
  };
  useEffect(() => {
    timer.current = window.setTimeout(() => setLoading(false), 1100);
    return () => window.clearTimeout(timer.current);
  }, []);

  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <SkeletonMorph loading={loading} label="Loading the parcel" as="section" className="w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
          <div className="flex items-center gap-3">
            <MorphBlock width={40} height={40} round="circle" className="shrink-0">
              <span className="grid size-10 place-items-center rounded-full bg-sky-500/12 text-sky-700 dark:text-sky-300">
                <Package aria-hidden="true" className="size-5" />
              </span>
            </MorphBlock>
            <div className="grid min-w-0 flex-1 gap-0.5">
              <MorphBlock width="60%" lines={1} lineHeight={20}>
                <h3 className="truncate text-sm leading-5 font-medium">Ceramic planter, 2 boxes</h3>
              </MorphBlock>
              <MorphBlock width="42%" lines={1} lineHeight={18}>
                <p className="truncate text-[12.5px] leading-[18px] text-muted-foreground">Parcel BX-3318-07</p>
              </MorphBlock>
            </div>
          </div>
          <MorphBlock height={28} round={8} className="mt-4">
            <div className="grid gap-1.5">
              <div className="flex items-baseline justify-between text-[13px] leading-4">
                <span className="font-medium">With the courier</span>
                <span className="tabular-nums text-muted-foreground">Today 14:00 to 16:00</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full w-3/4 rounded-full bg-sky-500" />
              </div>
            </div>
          </MorphBlock>
          <ol className="mt-4 grid gap-2.5 border-t border-border pt-3.5">
            {STOPS.map((s) => (
              <MorphBlock key={s.what} as="li" width="80%" lines={1} lineHeight={20}>
                <div className="flex items-center justify-between gap-3 text-[13px] leading-5">
                  <span className="truncate">{s.what}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{s.when}</span>
                </div>
              </MorphBlock>
            ))}
          </ol>
        </SkeletonMorph>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Network">
            <SegmentedControl
              aria-label="Network"
              size="sm"
              value={network}
              onValueChange={(v) => setNetwork(v as "quick" | "slow")}
              options={[
                { value: "quick", label: "Quick" },
                { value: "slow", label: "Slow" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Data">
            <Button size="sm" variant="secondary" icon={<RotateCw />} loading={loading} onClick={() => load(network === "quick" ? 700 : 2400)}>
              Fetch again
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
