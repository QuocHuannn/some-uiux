"use client";

import { useEffect, useRef, useState } from "react";
import { EngineTelegraph, type TelegraphOrder } from "@/components/ui/some-uiux/engine-telegraph/engine-telegraph";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Engine Telegraph";
export const flush = true;

const ORDERS: TelegraphOrder[] = [
  { value: "back", label: "Roll back", tone: "danger" },
  { value: "hold", label: "Hold" },
  { value: "canary", label: "Canary" },
  { value: "half", label: "Half" },
  { value: "full", label: "Full" },
];

const SHARE: Record<string, string> = { back: "previous build", hold: "paused at 5%", canary: "5% of traffic", half: "50% of traffic", full: "all traffic" };

export default function EngineTelegraphExample() {
  const [ordered, setOrdered] = useState("canary");
  const [confirmed, setConfirmed] = useState("canary");
  const [delay, setDelay] = useState<"1000" | "4000" | "never">("1000");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const order = (next: string) => {
    setOrdered(next);
    window.clearTimeout(timer.current);
    // The cluster picks up the new order after a while, or never when it is unreachable.
    if (delay !== "never") timer.current = window.setTimeout(() => setConfirmed(next), Number(delay));
  };

  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <section aria-labelledby="et-title" className="grid w-full max-w-md justify-items-center gap-5 rounded-xl border border-border bg-card px-4 pt-4 pb-5 shadow-xs sm:px-6">
          <header className="flex w-full items-baseline justify-between gap-3 border-b border-border pb-3">
            <h3 id="et-title" className="text-[14px] font-medium">
              checkout-api v2.14
            </h3>
            <span className="text-[12.5px] text-muted-foreground tabular-nums">Serving {SHARE[confirmed]}</span>
          </header>
          <EngineTelegraph label="Rollout for checkout-api v2.14" orders={ORDERS} value={ordered} onValueChange={order} confirmed={confirmed} peer="the cluster" />
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Cluster answers">
            <SegmentedControl
              aria-label="Cluster answers"
              size="sm"
              value={delay}
              onValueChange={(v) => setDelay(v as typeof delay)}
              options={[
                { value: "1000", label: "In 1 s" },
                { value: "4000", label: "In 4 s" },
                { value: "never", label: "Never" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
