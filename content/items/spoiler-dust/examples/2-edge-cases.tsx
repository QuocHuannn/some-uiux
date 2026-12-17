"use client";

import { useState } from "react";
import { SpoilerDust, SpoilerItem } from "@/components/ui/some-uiux/spoiler-dust/spoiler-dust";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";

export const title = "Edge cases";

export default function SpoilerDustEdgeCases() {
  const [grain, setGrain] = useState("1");
  const [paused, setPaused] = useState(false);
  return (
    <>
      <SpoilerDust grain={Number(grain)} paused={paused} className="mx-auto flex w-full max-w-[420px] flex-col gap-3 py-4 text-sm leading-relaxed">
        <p className="max-w-[240px] rounded-lg border border-border bg-card px-3.5 py-2.5 text-pretty">
          A long one in a narrow column:{" "}
          <SpoilerItem label="the long note">the lighthouse keeper rowed out at dawn, found the boat empty and the lamp still warm, and never told anyone what he heard</SpoilerItem>
          .
        </p>
        <p className="ml-auto max-w-[280px] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-primary-foreground">
          Bring <SpoilerItem label="the present">the blue kite</SpoilerItem> on Sunday.
        </p>
        <p className="rounded-lg border border-border bg-card px-3.5 py-2.5">
          Already open: <SpoilerItem label="the score" defaultOpen>3 to 2 after extra time</SpoilerItem>. Short: <SpoilerItem label="the number">7</SpoilerItem>.
        </p>
      </SpoilerDust>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Grain">
            <SegmentedControl
              aria-label="Grain"
              size="sm"
              value={grain}
              onValueChange={setGrain}
              options={[
                { value: "0.5", label: "Sparse" },
                { value: "1", label: "Normal" },
                { value: "1.6", label: "Thick" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Drift">
            <Button size="sm" variant="secondary" aria-pressed={paused} className={paused ? PRESSED : undefined} onClick={() => setPaused((p) => !p)}>
              Pause the drift
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
