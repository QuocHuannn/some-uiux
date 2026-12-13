"use client";

import { useState } from "react";
import { RequestLogs, formatRange, type RequestLog, type TimeRange } from "@/components/ui/some-uiux/blocks/logs/request-logs";
import { LOGS, RELEASES } from "../logs-data";

export const title = "Request logs";
export const flush = true;

const CAPTION = "Drag across the bars to zoom. Try status:5xx in the query line, then open a row and press Replay (the first replay times out, the next goes through).";

/** The first replay never answers and gives up after 5 s; the next one goes through. */
function replayOnce() {
  let calls = 0;
  return (log: RequestLog, signal: AbortSignal) =>
    new Promise<{ statusCode: number; latencyMs: number }>((resolve, reject) => {
      calls += 1;
      if (calls === 1) {
        const t = setTimeout(() => reject(new Error("The replay timed out after 5 s.")), 5000);
        signal.addEventListener("abort", () => clearTimeout(t), { once: true });
        return;
      }
      const t = setTimeout(() => resolve({ statusCode: log.status, latencyMs: log.latencyMs }), 700);
      signal.addEventListener("abort", () => clearTimeout(t), { once: true });
    });
}

export default function RequestLogsExample() {
  const [note, setNote] = useState(CAPTION);
  const [onReplay] = useState(replayOnce);
  return (
    <div className="p-4 @2xl:p-8">
      <div className="mx-auto max-w-[1100px]">
        <RequestLogs
          logs={LOGS}
          releases={RELEASES}
          origin="https://api.example.com"
          onRangeChange={(r: TimeRange | null) => setNote(`onRangeChange: ${r ? `${formatRange(r).split(" UTC")[0]}` : "all"}`)}
          onReplay={async (log, signal) => {
            const res = await onReplay(log, signal);
            setNote(`onReplay: ${log.method} ${log.path} answered ${res.statusCode}`);
            return res;
          }}
        />
        <p role="status" className="mt-3 text-[13px] text-muted-foreground">
          {note}
        </p>
      </div>
    </div>
  );
}
