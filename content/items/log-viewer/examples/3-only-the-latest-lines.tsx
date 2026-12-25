"use client";

import { useEffect, useState } from "react";
import { LogViewer, type LogLine } from "@/components/ui/some-uiux/log-viewer/log-viewer";
import { serviceLog } from "../log-data";

export const title = "Only the latest lines";
export const flush = true;

const KEEP = 600;

export default function LatestLinesExample() {
  const [log, setLog] = useState<{ first: number; lines: LogLine[] }>({ first: 1, lines: [] });
  // Drops what is older than the latest 600 lines and moves the first number up by as many.
  useEffect(() => {
    const { lines, next } = serviceLog(KEEP, Date.now(), 7);
    const add = (more: LogLine[]) =>
      setLog(({ first, lines }) => {
        const all = [...lines, ...more];
        const drop = Math.max(0, all.length - KEEP);
        return { first: first + drop, lines: all.slice(drop) };
      });
    const start = setTimeout(() => setLog({ first: 48_201, lines }), 0);
    const t = setInterval(() => add(Array.from({ length: 4 }, (_, i) => next(Date.now() + i))), 500);
    return () => {
      clearTimeout(start);
      clearInterval(t);
    };
  }, []);
  return (
    <div className="mx-auto w-full max-w-4xl p-3 sm:p-6">
      <LogViewer label="Ferry bookings, latest" lines={log.lines} firstLineNumber={log.first} hashPrefix="latest-L" height={300} />
    </div>
  );
}
