"use client";

import { useState } from "react";
import { LineReplay, type ReplayMoment, type ReplayPoint } from "@/components/ui/some-uiux/line-replay/line-replay";

export const title = "Incident review, no comparison";

/** Ninety minutes of invented checkout errors per minute; minute 0 is 14:00. */
const POINTS: ReplayPoint[] = Array.from({ length: 91 }, (_, m) => {
  const spike = m >= 22 && m < 58 ? 140 * Math.min(1, (m - 22) / 6) * (m >= 41 ? Math.exp(-(m - 41) / 5) : 1) : 0;
  return { time: m, value: Math.round(6 + 3 * Math.sin(m * 0.9) + spike) };
});
const MOMENTS: ReplayMoment[] = [
  { id: "deploy", time: 20, title: "Payment service deploy", detail: "Release 4.18 to all regions", kind: "launch" },
  { id: "alert", time: 26, title: "Error rate alert fires", kind: "incident" },
  { id: "rollback", time: 41, title: "Rollback started", detail: "Back to 4.17", kind: "milestone" },
];
const clock = (m: number) => {
  const t = 14 * 60 + Math.round(m);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

export default function LineReplayIncident() {
  const [log, setLog] = useState<string[]>([]);
  return (
    <div className="mx-auto grid w-full max-w-[1120px] gap-3 p-4 sm:p-6">
      <LineReplay
        title="Checkout errors"
        description="Failed payments per minute, 14:00 to 15:30"
        data={POINTS}
        moments={MOMENTS}
        seriesLabel="Errors"
        valueLabel="Errors"
        formatTime={clock}
        formatTick={clock}
        duration={12}
        defaultPosition="start"
        onMomentReached={(m) => setLog((l) => [...l.slice(-2), m.title])}
      />
      <p className="text-[12.5px] text-muted-foreground" aria-hidden="true">
        onMomentReached: {log.length ? log.join(" → ") : "nothing yet"}
      </p>
    </div>
  );
}
