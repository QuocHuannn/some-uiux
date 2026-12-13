"use client";

import { useEffect, useRef, useState } from "react";
import { SkeletonGate, SkeletonText } from "@/components/ui/some-uiux/skeleton";
import { ShimmerText } from "@/components/ui/some-uiux/text-animation/shimmer-text";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED } from "@/components/docs/example-kit";

export const title = "With Shimmer Text";
export const flush = true;

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);
const OFF = "bg-transparent text-muted-foreground shadow-none dark:bg-transparent";

export default function SkeletonShimmerExample() {
  const [loaded, setLoaded] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const reload = () => {
    clearTimeout(timer.current);
    setLoaded(false);
    timer.current = setTimeout(() => setLoaded(true), 2200);
  };
  return (
    <>
      <div className="flex justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-2xl border bg-card p-5">
          <SkeletonGate
            loading={!loaded}
            skeleton={
              <div role="status" aria-busy="true" aria-label="Summarising" className="flex flex-col gap-3">
                <ShimmerText text="Summarising the run…" className="text-[13.5px] font-medium" />
                <SkeletonText lines={3} />
              </div>
            }
          >
            <div className="flex flex-col gap-3">
              <p className="text-[13.5px] leading-5 font-medium">Summary</p>
              <p className="pr-2 text-[13.3px] leading-[21px] text-muted-foreground">Three agents finished the migration. One test is flaky in the billing package; the planner reran it twice and opened an issue. Nothing is blocking the release.</p>
            </div>
          </SkeletonGate>
        </div>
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
