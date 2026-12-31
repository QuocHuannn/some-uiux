"use client";
/** @registry part-of="template-sea-bath" */
/* The stair in the harbour wall, drawn to scale behind the headline: the same water that stands in the letters stands on the steps. */
import type { CSSProperties } from "react";

export interface StepsArtProps {
  count: number;
  /** Metres from one step to the next, for the size of the person. */
  rise: number;
  /** Steps under water. */
  wet: number;
}

/** How deep somebody likes to stand while they make up their mind: just over the hips. */
const NERVE = 0.95;

/** Fills its box from the lowest step to the top of the wall. `--r` is the height of one step, `--run` its depth, and `--tail` how far the wall goes on below. */
export function StepsArt({ count, rise, wet }: StepsArtProps) {
  // The step they stand on, counted from the bottom.
  const on = Math.max(0, Math.min(count - 1, Math.round(wet - NERVE / rise)));
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 forced-color-adjust-none select-none [--way:1] rtl:[--way:-1]">
      <div className="absolute inset-x-0 top-0 -bottom-(--tail) flex items-end justify-end [mask-image:linear-gradient(#000_calc(100%-var(--tail)),transparent)]">
        {Array.from({ length: count }, (_, k) => (
          <div key={k} style={{ height: `calc(${k} * var(--r) + var(--tail))`, width: "var(--run)" }} className="flex-none border-t-[3px] border-(--stone-top) bg-(--stone) border-s border-s-(--stone-joint)">
            <span className="mt-[0.12em] ms-[0.35em] hidden @min-[44rem]/bath:block text-[length:clamp(9px,calc(var(--r)*0.46),15px)] leading-none font-semibold text-(--stone-ink) tabular-nums">{count - k}</span>
          </div>
        ))}
        <div style={{ height: `calc(${count} * var(--r) + var(--tail))` }} className="w-(--quay) flex-none border-t-[3px] border-(--stone-top) bg-(--stone) border-s border-s-(--stone-joint)" />
      </div>
      <div
        className="absolute bottom-0 flex w-0 justify-center transition-transform duration-[900ms] ease-[cubic-bezier(.3,.9,.3,1)] motion-reduce:transition-none"
        style={{ "--on": on, insetInlineEnd: `calc(var(--quay) + ${count} * var(--run))`, transform: "translate(calc((var(--on) + 0.5) * var(--run) * var(--way)), calc(var(--on) * var(--r) * -1))" } as CSSProperties}
      >
        {/* 1.72 m with the hat on. */}
        <svg viewBox="0 0 44 112" className="block w-auto max-w-none flex-none" style={{ height: `calc(${(1.78 / rise).toFixed(3)} * var(--r))` }}>
          <g fill="none" stroke="var(--skin)" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 66 16.5 107M27 66 27.5 107" strokeWidth="7.5" />
            <path d="M12 39 4 50 9 57M32 39 40 50 35 57" strokeWidth="5.5" />
            <path d="M22 26V36" strokeWidth="7" />
          </g>
          <path d="M15.5 109h-5M28.5 109h5" stroke="var(--skin)" strokeWidth="5" strokeLinecap="round" />
          <path d="M11 37q11-5 22 0l-2 16 1.5 17q-5 5-9 1h-3q-4 4-9-1L13 53Z" fill="var(--suit)" />
          <path d="M15 34.5q7 6.5 14 0l-1.5 2.5q-5.5 5-11 0Z" fill="var(--skin)" />
          <circle cx="22" cy="20" r="8.5" fill="var(--skin)" />
          <path d="M12.5 17.5q0-12 9.5-12t9.5 12Z" fill="var(--float)" />
          <rect x="11.5" y="14.5" width="21" height="5.5" rx="2.5" fill="var(--float-top)" />
          <circle cx="22" cy="4" r="3.8" fill="var(--float-top)" />
        </svg>
      </div>
    </div>
  );
}
