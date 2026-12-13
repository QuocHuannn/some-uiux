"use client";

import { useEffect, useState } from "react";
import { ActivityGraph, type ActivityEvent, type ActivityRange } from "@/components/ui/some-uiux/activity-graph/activity-graph";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED } from "@/components/docs/example-kit";
import { ACTORS, EVENTS, LIVE_SCRIPT, NOW, OBJECTS } from "../data";

export const title = "Activity Graph";

const OFF = "bg-transparent text-muted-foreground dark:bg-transparent";
const TICK_MS = 2400;

const Check = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export default function ActivityGraphExample() {
  const [range, setRange] = useState<ActivityRange>("1h");
  const [live, setLive] = useState(false);
  const [sim, setSim] = useState<{ now: number; events: ActivityEvent[]; step: number }>({ now: NOW, events: EVENTS, step: 0 });

  // Play live: every few seconds the clock moves on 20 seconds and someone touches the task they are on.
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => {
      setSim((s) => {
        const now = s.now + 20_000;
        const [actorId, objectId] = LIVE_SCRIPT[s.step % LIVE_SCRIPT.length]!;
        return { now, step: s.step + 1, events: [...s.events, { id: `live-${s.step}`, actorId, objectId, at: now }] };
      });
    }, TICK_MS);
    return () => clearInterval(t);
  }, [live]);

  return (
    <>
      <div className="py-4">
        <ActivityGraph header="Live activity" actors={ACTORS} objects={OBJECTS} events={sim.events} now={sim.now} range={range} onRangeChange={setRange} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Range">
            <SegmentedControl
              aria-label="Range"
              size="sm"
              value={range}
              onValueChange={(v) => setRange(v as ActivityRange)}
              options={[
                { value: "15m", label: "15m" },
                { value: "1h", label: "1h" },
                { value: "today", label: "Today" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={live} icon={live ? <Check className="-ml-0.5" /> : undefined} className={live ? PRESSED : OFF} onClick={() => setLive((v) => !v)}>
            Play live
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
