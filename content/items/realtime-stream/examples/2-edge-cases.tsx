"use client";

import { useState } from "react";
import { RealtimeStream } from "@/components/ui/some-uiux/realtime-stream/realtime-stream";
import { Card, CardContent } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { useFeed } from "./use-feed";

export const title = "Edge cases";

function Stalled() {
  const points = useFeed({ interval: 700, base: 220, noise: 30, limit: 12, seed: 3 });
  return <RealtimeStream points={points} label="Feed that stops after twelve readings" unit="ms" interval={700} windowMs={20000} height={150} />;
}
function Huge() {
  const points = useFeed({ interval: 600, base: 48_000_000, noise: 6_000_000, events: { every: 9, tag: "A very long anomaly tag", scale: 1.7 }, seed: 9 });
  return <RealtimeStream points={points} label="Very large values" unit="bytes/s" interval={600} windowMs={20000} height={150} formatValue={(v) => `${(v / 1e6).toFixed(1)}M`} />;
}

export default function RealtimeEdgeCases() {
  const [set, setSet] = useState("waiting");
  return (
    <>
      <div className="w-full max-w-[560px]">
        <Card>
          <CardContent className="pt-5">
            {set === "waiting" && <RealtimeStream points={[]} label="Feed not connected" height={150} empty="Connecting to the feed…" />}
            {set === "stalled" && <Stalled />}
            {set === "huge" && <Huge />}
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Data">
            <SegmentedControl
              aria-label="Data"
              size="sm"
              value={set}
              onValueChange={setSet}
              options={[
                { value: "waiting", label: "Waiting" },
                { value: "stalled", label: "Feed stalls" },
                { value: "huge", label: "Large values, long tag" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
