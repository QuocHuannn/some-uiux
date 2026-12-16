"use client";

import { useEffect, useState } from "react";
import type { StreamPoint } from "@/components/ui/some-uiux/realtime-stream/realtime-stream";

/** A simulated feed for the demos: a seeded random walk around `base`, with an occasional flagged event. */
export function useFeed({ interval, base, noise, events, keep = 240, limit = Infinity, seed = 7 }: { interval: number; base: number; noise: number; events?: { every: number; tag: string; scale: number }; keep?: number; limit?: number; seed?: number }) {
  const [points, setPoints] = useState<StreamPoint[]>([]);
  useEffect(() => {
    let s = seed >>> 0;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 2 ** 32;
    };
    let value = base;
    let n = 0;
    const next = (t: number): StreamPoint => {
      n += 1;
      value += (base - value) * 0.12 + (rand() - 0.5) * noise;
      const spike = events && n % events.every === 0;
      return { t, value: Math.max(0, Math.round(spike ? value * events.scale : value)), anomaly: spike ? events.tag : undefined };
    };
    // Start with a full window of history, then append one reading per interval.
    const start = Date.now();
    const history = Math.min(limit, Math.round(60000 / interval));
    const first = setTimeout(() => setPoints(Array.from({ length: history }, (_, i) => next(start - (history - i) * interval))), 0);
    let sent = history;
    const id = setInterval(() => {
      if (sent >= limit) return;
      sent += 1;
      const p = next(Date.now());
      setPoints((list) => [...list.slice(-(keep - 1)), p]);
    }, interval);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [interval, base, noise, events?.every, events?.tag, events?.scale, keep, limit, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  return points;
}
