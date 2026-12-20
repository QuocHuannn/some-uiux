"use client";

import { useEffect, useRef, useState } from "react";
import { Compass, windOf } from "@/components/ui/some-uiux/compass/compass";
import { useInView, usePageVisible } from "@/components/ui/some-uiux/illustrations/use-in-view";

export const title = "Wind readout";

/** A recorded afternoon at the harbour mouth: direction in degrees and speed in knots, one reading every 2.5 s. */
const READINGS: [number, number][] = [
  [232, 14],
  [241, 16],
  [228, 13],
  [236, 15],
  [252, 19],
  [244, 17],
  [221, 12],
  [238, 15],
];

export default function WindReadoutExample() {
  const [i, setI] = useState(0);
  const box = useRef<HTMLElement>(null);
  const inView = useInView(box);
  const visible = usePageVisible();
  useEffect(() => {
    if (!inView || !visible) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % READINGS.length), 2500);
    return () => window.clearInterval(t);
  }, [inView, visible]);
  const [dir, knots] = READINGS[i];
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <section ref={box} aria-labelledby="cp-wind" className="grid w-full max-w-xs justify-items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div className="text-center">
          <h3 id="cp-wind" className="text-[14px] font-medium">
            Harbour mouth, live
          </h3>
          <p className="text-[12.5px] text-muted-foreground tabular-nums">
            {knots} knots from the {windOf(dir).long}
          </p>
        </div>
        <Compass label="Wind direction" value={dir} readOnly damping={0.35} className="max-w-[200px]" />
      </section>
    </div>
  );
}
