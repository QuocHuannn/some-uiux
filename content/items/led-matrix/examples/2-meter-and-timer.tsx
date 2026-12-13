"use client";

import { useEffect, useMemo, useState } from "react";
import { LedMatrix, textFrame } from "@/components/ui/some-uiux/led-matrix/led-matrix";
import { useReducedMotion } from "@/components/ui/some-uiux/illustrations/use-in-view";

export const title = "Level meter and timer";
export const flush = true;

const BANDS = 16;

/** Made-up music levels: each band drifts on its own, lows louder than highs. */
function useLevels(on: boolean) {
  const [levels, setLevels] = useState<number[]>(() => Array.from({ length: BANDS }, (_, i) => 0.7 - i * 0.03));
  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => {
      const t = performance.now() / 1000;
      setLevels(Array.from({ length: BANDS }, (_, i) => Math.max(0.05, Math.min(1, (0.85 - i * 0.035) * (0.55 + 0.45 * Math.abs(Math.sin(t * (2.1 + i * 0.37) + i)))))));
    }, 90);
    return () => window.clearInterval(id);
  }, [on]);
  return levels;
}

function useSeconds(start: number) {
  const [s, setS] = useState(start);
  useEffect(() => {
    const id = window.setInterval(() => setS((v) => v + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  return s;
}

export default function MeterAndTimerExample() {
  // Made-up music flickering eleven times a second is motion too: hold it still under reduced motion.
  const reduce = useReducedMotion();
  const levels = useLevels(!reduce);
  const seconds = useSeconds(754);
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const timer = useMemo(() => textFrame(clock, { monospace: true }), [clock]);
  const minutes = Math.floor(seconds / 60);

  return (
    <div className="flex flex-wrap items-center justify-center gap-4 px-4 py-12">
      <div className="flex flex-col items-center gap-3 rounded-xl border bg-card px-5 py-4">
        <LedMatrix rows={7} cols={BANDS} levels={levels} size={6} gap={2} shape="square" label="Output level" className="text-emerald-600 dark:text-emerald-400" />
        <span className="text-[12.5px] text-muted-foreground">Output level</span>
      </div>
      <div className="flex flex-col items-center gap-3 rounded-xl border bg-card px-5 py-4">
        <LedMatrix rows={7} cols={29} pattern={timer} size={6} gap={2} label={`Call time ${minutes} minutes ${seconds % 60} seconds`} className="text-[color:var(--su-accent,var(--primary))]" />
        <span className="text-[12.5px] text-muted-foreground">Call time</span>
      </div>
    </div>
  );
}
