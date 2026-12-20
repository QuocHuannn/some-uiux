"use client";

import { useState } from "react";
import { ToggleLever, type ToggleLeverSize } from "@/components/ui/some-uiux/toggle-lever/toggle-lever";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Workshop power";
export const flush = true;

const CIRCUITS = [
  { id: "lights", label: "Bench lights", description: "Strip lights over both benches." },
  { id: "dust", label: "Dust extractor", description: "Starts the extractor in the corner; give it a few seconds to spin up." },
  { id: "air", label: "Compressor", description: "Fills the tank to 8 bar, then cuts out by itself." },
] as const;

export default function ToggleLeverExample() {
  const [on, setOn] = useState<Record<string, boolean>>({ lights: true });
  const [size, setSize] = useState<ToggleLeverSize>("md");
  const count = CIRCUITS.filter((c) => on[c.id]).length;
  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <section aria-labelledby="tl-shop" className="w-full max-w-md rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
          <header className="flex items-baseline justify-between gap-3">
            <h3 id="tl-shop" className="text-[14px] font-medium">
              Workshop circuits
            </h3>
            <span className="text-[12.5px] text-muted-foreground tabular-nums">{count} of 3 on</span>
          </header>
          <div className="mt-3 divide-y divide-border">
            {CIRCUITS.map((c) => (
              <ToggleLever
                key={c.id}
                size={size}
                label={c.label}
                description={c.description}
                checked={!!on[c.id]}
                onCheckedChange={(v) => setOn((s) => ({ ...s, [c.id]: v }))}
                lamp={c.id === "air" ? "amber" : "green"}
                className="py-3"
              />
            ))}
          </div>
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as ToggleLeverSize)}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
                { value: "lg", label: "Large" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
