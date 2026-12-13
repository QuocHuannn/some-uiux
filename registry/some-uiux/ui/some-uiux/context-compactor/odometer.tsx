"use client";

import { cn } from "@/lib/some-uiux/utils";
import { EASE, MOTION } from "@/lib/some-uiux/motion-utils";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function Digit({ d, delay, ms }: { d: number; delay: number; ms: number }) {
  return (
    <span style={{ position: "relative", display: "inline-block", overflow: "hidden", verticalAlign: "bottom" }}>
      <span style={{ visibility: "hidden" }}>{d}</span>
      <span
        className="motion-reduce:!transition-none"
        style={{
          position: "absolute",
          insetInline: 0,
          top: 0,
          display: "flex",
          flexDirection: "column",
          transform: `translateY(${-d * 10}%)`,
          transition: `transform ${ms}ms ${EASE.out} ${delay}ms`,
        }}
      >
        {DIGITS.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </span>
    </span>
  );
}

/**
 * A number that rolls like an odometer: only the digits that change turn, carried from the right.
 * The plain text is read by assistive tech; the rolling digits are hidden. Reduced motion: at once.
 */
export function Odometer({ value, className, ms = MOTION.slow + 140 }: { value: string; className?: string; ms?: number }) {
  const chars = [...value];
  const n = chars.length;
  return (
    <span className={cn("inline-flex tabular-nums", className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" style={{ display: "inline-flex" }}>
        {chars.map((c, i) => (/\d/.test(c) ? <Digit key={n - i} d={Number(c)} delay={(n - 1 - i) * 24} ms={ms} /> : <span key={n - i}>{c}</span>))}
      </span>
    </span>
  );
}
