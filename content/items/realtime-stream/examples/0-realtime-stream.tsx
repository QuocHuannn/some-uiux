"use client";

import { useState } from "react";
import { RealtimeStream } from "@/components/ui/some-uiux/realtime-stream/realtime-stream";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { useFeed } from "./use-feed";

export const title = "Realtime Stream";

const DROP = { every: 37, tag: "Throttled", scale: 0.35 };

export default function RealtimeStreamExample() {
  const [win, setWin] = useState("30000");
  const points = useFeed({ interval: 500, base: 1840, noise: 140, events: DROP });
  return (
    <>
      <div className="w-full max-w-[640px]">
        <Card>
          <CardHeader>
            <CardTitle>Inference throughput</CardTitle>
            <CardDescription>Tokens per second summed over the GPU pool. Demo data, one new reading each half second.</CardDescription>
          </CardHeader>
          <CardContent>
            <RealtimeStream points={points} label="Inference throughput" unit="tok/s" interval={500} windowMs={Number(win)} formatValue={(v) => Math.round(v).toLocaleString("en-US")} />
          </CardContent>
        </Card>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Window">
            <SegmentedControl aria-label="Window" size="sm" value={win} onValueChange={setWin} options={[{ value: "15000", label: "15s" }, { value: "30000", label: "30s" }, { value: "60000", label: "60s" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
