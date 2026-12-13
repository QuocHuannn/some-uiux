"use client";

import { useRef } from "react";
import { beat, useScrollStage } from "@/lib/some-uiux/scroll-stage";

export const title = "Inside a scroll container, pass mode";
export const flush = true;

const STOPS = [
  { x: 40, y: 150, label: "Intake" },
  { x: 150, y: 60, label: "Triage" },
  { x: 270, y: 130, label: "Agent draft" },
  { x: 390, y: 50, label: "Review" },
  { x: 500, y: 110, label: "Resolved" },
];
const PATH = "M40 150 C 90 150, 100 60, 150 60 S 220 130, 270 130 S 340 50, 390 50 S 460 110, 500 110";

export default function ScrollStagePass() {
  const frame = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const dots = useRef<(SVGGElement | null)[]>([]);

  // Pass mode: 0 as the figure's top enters at the bottom of the frame, 1 as its bottom leaves at the top.
  useScrollStage(
    figure,
    (p) => {
      const drawn = beat(p, 0.2, 0.7);
      if (line.current) line.current.style.strokeDashoffset = String(1 - drawn);
      STOPS.forEach((_, i) => {
        const g = dots.current[i];
        if (!g) return;
        const on = drawn >= i / (STOPS.length - 1) - 0.001;
        g.style.opacity = on ? "1" : "0.3";
      });
    },
    { root: frame, mode: "pass" },
  );

  return (
    <div className="px-3 py-6 sm:px-6">
      <div ref={frame} tabIndex={0} role="region" aria-label="Scrolling path demo" className="mx-auto h-[360px] max-w-[640px] overflow-y-auto overscroll-contain rounded-xl border bg-background outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <p className="px-5 pt-5 text-[13px] text-muted-foreground">Scroll down. The route draws itself while the figure passes through the frame, with nothing pinned.</p>
        <div className="h-[160px]" />
        <div ref={figure} className="mx-auto w-full max-w-[560px] px-4">
          <svg viewBox="0 0 540 200" className="w-full" role="img" aria-label="A ticket's route: intake, triage, agent draft, review, resolved">
            <path d={PATH} fill="none" className="stroke-border" strokeWidth="2" strokeDasharray="4 6" />
            <path ref={line} d={PATH} fill="none" className="stroke-foreground" strokeWidth="2.5" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset="1" />
            {STOPS.map((s, i) => (
              <g
                key={s.label}
                ref={(el) => {
                  dots.current[i] = el;
                }}
                style={{ opacity: 0.3, transition: "opacity 160ms" }}
              >
                <circle cx={s.x} cy={s.y} r="6" className="fill-card stroke-foreground" strokeWidth="2" />
              </g>
            ))}
            {STOPS.map((s) => (
              <text key={s.label} x={s.x} y={s.y + (s.y > 100 ? 28 : -16)} textAnchor="middle" className="fill-foreground text-[13px]">
                {s.label}
              </text>
            ))}
          </svg>
        </div>
        <div className="h-[220px]" />
      </div>
    </div>
  );
}
