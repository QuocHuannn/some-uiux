"use client";

import { useState } from "react";
import { RealtimeStream } from "@/components/ui/some-uiux/realtime-stream/realtime-stream";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/some-uiux/card";
import { Button } from "@/components/ui/some-uiux/button";
import { useFeed } from "./use-feed";

export const title = "Controlled pause, fixed scale";

const BACKLOG = { every: 23, tag: "Backlog", scale: 2.1 };

export default function RealtimeControlled() {
  const [paused, setPaused] = useState(false);
  const points = useFeed({ interval: 1000, base: 38, noise: 9, events: BACKLOG, seed: 41 });
  return (
    <div className="w-full max-w-[520px]">
      <Card>
        <CardHeader>
          <CardTitle>Eval queue depth</CardTitle>
          <CardDescription>Jobs waiting, 0 to 100. Hovering does not hold the view here; the page owns the pause.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          <RealtimeStream points={points} label="Eval queue depth" unit="jobs" interval={1000} windowMs={45000} height={160} min={0} max={100} paused={paused} onPausedChange={setPaused} pauseOnHover={false} formatValue={(v) => String(Math.round(v))} />
          <div className="flex items-center gap-3">
            <Button size="sm" variant="secondary" onClick={() => setPaused((p) => !p)}>
              {paused ? "Resume" : "Pause"} from the page
            </Button>
            <span className="text-[12.5px] text-muted-foreground">{paused ? "Paused: readings queue behind the held view" : "Streaming"}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
