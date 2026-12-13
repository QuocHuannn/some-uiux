"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { ActivityCountdown } from "@/components/ui/some-uiux/live-activity/live-activity";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Countdown";

const TOTAL = 30_000;

export default function CountdownExample() {
  const [endsAt, setEndsAt] = useState<Date | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- demo state set once on mount
  useEffect(() => setEndsAt(new Date(Date.now() + 27_000)), []);
  const restart = () => setEndsAt(new Date(Date.now() + TOTAL));
  return (
    <>
      <div className="flex min-h-48 items-start justify-center py-6">
        {endsAt && (
          <ActivityCountdown
            title="Handoff to checker"
            subtitle="After the draft is approved"
            leading={<Avatar label="checker" size="sm" shape="circle" />}
            endsAt={endsAt}
            totalMs={TOTAL}
            defaultExpanded
            actions={
              <Button size="sm" variant="secondary" onClick={() => setEndsAt(new Date())}>
                Hand off now
              </Button>
            }
          />
        )}
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={restart}>
            Restart (30s)
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
