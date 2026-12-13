"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { SHINE_ACCENT, SHINE_AGENTS, ShineBorder, type ShineMode } from "@/components/ui/some-uiux/shine-border";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Upgrade card";
export const flush = true;

export default function UpgradeCardExample() {
  const [mode, setMode] = useState<ShineMode>("hover");
  const [width, setWidth] = useState("1");
  const [colours, setColours] = useState<"accent" | "agents">("accent");

  return (
    <>
      <div className="flex justify-center px-4 py-14">
        <div tabIndex={-1} className="relative w-full max-w-[384px] rounded-[16px] border bg-card p-6 shadow-sm">
          <ShineBorder key={mode} mode={mode} width={Number(width)} colors={colours === "accent" ? SHINE_ACCENT : SHINE_AGENTS} />
          <p className="text-[12.5px] font-semibold text-indigo-600 dark:text-indigo-400">Pro</p>
          <h3 className="mt-3 text-[19px] font-semibold tracking-tight">Run agents on a schedule</h3>
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
            Nightly runs, retries and approvals in Huddle.
            <br />
            Included in Team and Business.
          </p>
          <div className="mt-5 flex items-center gap-2">
            <Button size="sm">Upgrade</Button>
            <Button size="sm" variant="ghost">
              Compare plans
            </Button>
          </div>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Mode">
            <SegmentedControl
              aria-label="Mode"
              size="sm"
              value={mode}
              onValueChange={(v) => setMode(v as ShineMode)}
              options={[
                { value: "hover", label: "On hover" },
                { value: "continuous", label: "Continuous" },
                { value: "once", label: "Once" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Width">
            <SegmentedControl
              aria-label="Width"
              size="sm"
              value={width}
              onValueChange={setWidth}
              options={[
                { value: "1", label: "1px" },
                { value: "2", label: "2px" },
                { value: "3", label: "3px" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Colours">
            <SegmentedControl
              aria-label="Colours"
              size="sm"
              value={colours}
              onValueChange={(v) => setColours(v as "accent" | "agents")}
              options={[
                { value: "accent", label: "Accent" },
                { value: "agents", label: "Agent colours" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
