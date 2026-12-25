"use client";

import { useEffect, useRef, useState } from "react";
import { LogViewer, type LogLine, type LogState } from "@/components/ui/some-uiux/log-viewer/log-viewer";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { serviceLog } from "../log-data";

export const title = "Log Viewer";
export const flush = true;

const RATES = [
  { value: "0", label: "Pause" },
  { value: "2", label: "Calm" },
  { value: "40", label: "Busy" },
];

export default function LogViewerExample() {
  const [lines, setLines] = useState<readonly LogLine[]>([]);
  const [state, setState] = useState<LogState>("loading");
  const [rate, setRate] = useState("2");
  const next = useRef<((at: number) => LogLine) | null>(null);

  // Stands in for your log stream: 120,000 lines to begin with, then a few more every 400 ms.
  useEffect(() => {
    const t = setTimeout(() => {
      const log = serviceLog(120_000, Date.now());
      next.current = log.next;
      setLines(log.lines);
      setState("live");
    }, 300);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (rate === "0") return;
    const t = setInterval(() => {
      const more = next.current;
      if (more) setLines((all) => [...all, ...Array.from({ length: Number(rate) }, (_, i) => more(Date.now() + i))]);
    }, 400);
    return () => clearInterval(t);
  }, [rate]);

  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Ferry bookings</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">Every line the service wrote since yesterday evening.</p>
        </div>
        <SegmentedControl size="sm" aria-label="How fast lines come in" options={RATES} value={rate} onValueChange={setRate} />
      </div>
      <LogViewer label="Ferry bookings log" lines={lines} state={state} fileName="ferry-bookings.log" />
    </div>
  );
}
