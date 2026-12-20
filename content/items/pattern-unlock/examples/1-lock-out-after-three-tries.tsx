"use client";

import { useEffect, useState } from "react";
import { PatternUnlock } from "@/components/ui/some-uiux/pattern-unlock/pattern-unlock";

export const title = "Lock-out after three tries";
export const flush = true;

// A gentle S through the middle row: top right, top middle, centre, bottom middle, bottom left.
const ANSWER = "2,1,4,7,6";
const LIMIT = 3;
const WAIT = 15;

export default function LockOutExample() {
  const [misses, setMisses] = useState(0);
  const [wait, setWait] = useState(0);
  const [inside, setInside] = useState(false);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const left = LIMIT - misses;
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-8">
      <PatternUnlock
        verify={(p) => p.join(",") === ANSWER}
        onFail={() => {
          if (misses + 1 < LIMIT) return setMisses(misses + 1);
          setMisses(0);
          setWait(WAIT);
        }}
        onUnlock={() => {
          setMisses(0);
          setInside(true);
        }}
        disabled={wait > 0}
        prompt={wait > 0 ? `Too many tries. Wait ${wait} s` : inside ? "Locked again. Draw to open" : "Draw to open the studio files"}
        label="Studio files lock"
        className="max-w-[320px]"
      />
      <p className="text-center text-xs text-muted-foreground tabular-nums" aria-live="polite">
        {wait > 0 ? "The board is paused." : misses > 0 ? `${left} ${left === 1 ? "try" : "tries"} left before a ${WAIT}-second pause.` : "Demo pattern: an S from the top right corner."}
      </p>
    </div>
  );
}
