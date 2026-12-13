"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { StatusDot } from "@/components/ui/some-uiux/status-dot";
import { ActivityTicks } from "@/components/ui/some-uiux/live-activity/live-activity";
import { NotchElapsed, NotchIsland, type NotchShape, type NotchState } from "@/components/ui/some-uiux/notch-island/notch-island";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Three states";

const ORDERS: [string, string, "Refund" | "Shipped" | "Delivered"][] = [
  ["#4821", "Wool scarf, grey", "Refund"],
  ["#4817", "Desk lamp", "Shipped"],
  ["#4815", "Ceramic mug, set of 2", "Refund"],
  ["#4809", "Notebook set", "Delivered"],
  ["#4806", "Wool socks", "Delivered"],
  ["#4802", "Linen shirt", "Delivered"],
  ["#4798", "Travel kettle", "Shipped"],
  ["#4791", "Desk organiser", "Delivered"],
  ["#4786", "Reading light", "Delivered"],
  ["#4780", "Canvas tote", "Delivered"],
];

const START = new Date(0);
const NOW = new Date(161_000);

export default function ThreeStatesExample() {
  const [shape, setShape] = useState<NotchShape>("island");
  const [state, setState] = useState<NotchState>("compact");
  return (
    <>
      <div className="flex justify-center py-[19px]">
        <div className="relative h-[650px] w-[372px] overflow-hidden rounded-[52px] border-[8px] border-neutral-900 dark:border-neutral-700 bg-muted">
          <div className="absolute inset-x-[10px] top-[78px] bottom-[34px] flex flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-[0_12px_32px_-16px_rgb(0_0_0/.35)]">
            <div className="flex flex-none items-center gap-2 border-b border-border px-4 py-2.5">
              <span className="flex gap-1.5">
                <span className="size-2.5 rounded-full bg-foreground/15" />
                <span className="size-2.5 rounded-full bg-foreground/15" />
                <span className="size-2.5 rounded-full bg-foreground/15" />
              </span>
              <span className="ml-2 text-[13px] font-medium">Orders</span>
              <span className="ml-auto text-[12px] text-muted-foreground">2 refunds waiting</span>
            </div>
            <div className="min-h-0 flex-1 divide-y divide-border overflow-hidden">
              {ORDERS.map(([id, name, status]) => (
                <div key={id} className="flex items-center gap-3 px-4 py-2.5 text-[12.5px]">
                  <span className="w-12 flex-none tabular-nums text-muted-foreground">{id}</span>
                  <span className="min-w-0 flex-1 truncate">{name}</span>
                  <span className={status === "Refund" ? "rounded-full bg-amber-500/12 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300" : "rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"}>{status}</span>
                </div>
              ))}
            </div>
            <div className="flex-none border-t border-border bg-muted/40 px-4 py-2 text-[12px] text-muted-foreground">10 of 128 orders</div>
          </div>
          <NotchIsland
            shape={shape}
            label="Refund agent"
            state={state}
            onStateChange={setState}
            message={state === "expanded" ? "Refund agent needs approval to refund order 4821" : "Refund agent: Drafting refund"}
            left={
              <>
                <StatusDot state="busy" label={false} pulse={false} />
                <span>Refund agent</span>
              </>
            }
            right={<NotchElapsed startedAt={START} now={NOW} running={false} />}
            peek={
              <div className="w-[240px]">
                <p className="text-[13px] text-white/60">Drafting refund</p>
                <ActivityTicks value={0.66} color="var(--color-sky-500)" track="rgb(255 255 255 / .22)" className="mt-2" label="Run progress" />
              </div>
            }
          >
            <div className="grid gap-3 px-4 pb-4">
              <div>
                <p className="text-[12.5px] text-white/60">Refund agent wants to</p>
                <p className="mt-1 text-[15px] font-medium">Refund order #4821, EUR 39.00</p>
              </div>
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="secondary" className="rounded-full!" onClick={() => setState("compact")}>
                  Deny
                </Button>
                <Button size="sm" className="rounded-full!" onClick={() => setState("compact")}>
                  Approve
                </Button>
              </div>
            </div>
          </NotchIsland>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shape">
            <SegmentedControl aria-label="Shape" size="sm" value={shape} onValueChange={(s) => setShape(s as NotchShape)} options={[{ value: "notch", label: "Notch" }, { value: "island", label: "Island" }]} />
          </PanelRow>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={(s) => setState(s as NotchState)} options={[{ value: "compact", label: "Compact" }, { value: "peek", label: "Peek" }, { value: "expanded", label: "Expanded" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
