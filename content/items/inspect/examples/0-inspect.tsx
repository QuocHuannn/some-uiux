"use client";

import { useState } from "react";
import { Inspect } from "@/components/ui/some-uiux/illustrations/inspect/inspect";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED } from "@/components/docs/example-kit";

export const title = "Inspect";

const TOGGLE = "px-2.5 text-muted-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]";

export default function InspectExample() {
  const [still, setStill] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="w-full px-4 py-10 sm:px-8 sm:py-14">
        <Inspect key={`${run}-${autoplay}`} still={still} autoplay={autoplay} />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" aria-pressed={still} className={cn(TOGGLE, still && PRESSED)} onClick={() => setStill((v) => !v)}>
              Still frame
            </Button>
            <Button variant="ghost" size="sm" aria-pressed={autoplay} className={cn(TOGGLE, autoplay && PRESSED)} onClick={() => setAutoplay((v) => !v)}>
              Autoplay states
            </Button>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
