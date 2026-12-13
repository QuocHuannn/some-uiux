"use client";

import { useEffect, useRef, useState } from "react";
import { SkeletonGate, SkeletonProfile } from "@/components/ui/some-uiux/skeleton";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED } from "@/components/docs/example-kit";

export const title = "Loaded crossfade";
export const flush = true;

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const OFF = "bg-transparent text-muted-foreground shadow-none dark:bg-transparent";

export default function SkeletonLoadedExample() {
  const [loaded, setLoaded] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const reload = () => {
    clearTimeout(timer.current);
    setLoaded(false);
    timer.current = setTimeout(() => setLoaded(true), 1600);
  };
  return (
    <>
      <div className="flex justify-center px-4 py-10">
        <SkeletonGate loading={!loaded} skeleton={<SkeletonProfile lines={3} />} className="w-full max-w-sm">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-12 flex-none items-center justify-center rounded-full bg-foreground text-[15px] font-semibold text-background">MV</div>
              <div>
                <p className="text-[15px] leading-5 font-semibold">Mira Vo</p>
                <p className="text-[13px] leading-5 text-muted-foreground">@mira</p>
              </div>
            </div>
            <p className="text-[13px] leading-[21px] text-muted-foreground">Runs the planner agent for the platform team. Splits work across sub-agents and reviews every merge before it ships.</p>
          </div>
        </SkeletonGate>
      </div>
      <ExamplePanel>
        <div className="flex items-center justify-between">
          <Button variant="secondary" size="sm" aria-pressed={loaded} icon={loaded ? <Check className="-ml-0.5" /> : undefined} className={loaded ? PRESSED : OFF} onClick={() => setLoaded((v) => !v)}>
            Loaded
          </Button>
          <Button variant="secondary" size="sm" onClick={reload}>
            Reload
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
