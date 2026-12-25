"use client";
/** @registry part-of="template-home-repairs" */
/**
 * The bucket under the drip. Its side is a calendar: the water stands where it will be when the crew comes, every visit
 * before it runs over is a line with a label, between the days or hours, and the rim is the hour it is full. Drops fall at the measured pace, or exactly when
 * somebody taps.
 */
import { useEffect, useRef } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import type { VesselId } from "./home-repairs-data";
import { heightFor } from "./home-repairs-utils";

/** Drawn sizes: width at the rim, height, and how much narrower the bottom is. */
const SHAPE: Record<VesselId, { top: number; tall: number; foot: number }> = {
  bucket: { top: 300, tall: 290, foot: 0.74 },
  bowl: { top: 380, tall: 168, foot: 0.78 },
  pan: { top: 236, tall: 140, foot: 0.96 },
};
const X = 236;
const FLOOR = 556;
const TOP = 112;

export interface Mark {
  id: string;
  /** Share of the bucket that is full by then. */
  share: number;
  label: string;
  /** The visit the water is drawn for. "tick" is only a time on the scale. */
  kind: "target" | "visit" | "tick";
}
export interface BucketProps {
  scene: "pipe" | "ceiling";
  vessel: VesselId;
  /** How full it is drawn, 0 to 1. */
  share: number;
  /** Drips a minute; 0 stops them. */
  rate: number;
  marks: Mark[];
  /** What stands at the rim. */
  rim?: string;
  /** Goes up with every press; that drop falls at once. */
  presses: number;
  /** Somebody is counting: only pressed drops fall. */
  counting: boolean;
  running?: boolean;
  className?: string;
}

export function Bucket({ scene, vessel, share, rate, marks, rim, presses, counting, running, className }: BucketProps) {
  const drop = useRef<SVGGElement>(null);
  const ring = useRef<SVGEllipseElement>(null);
  const shape = SHAPE[vessel];
  const level = heightFor(share, shape.foot);
  const surface = FLOOR - 10 - level * (shape.tall - 10);
  const fall = surface - TOP - 14;
  const half = (h: number) => (shape.top / 2) * (shape.foot + (1 - shape.foot) * h);

  useEffect(() => {
    const el = drop.current;
    const wave = ring.current;
    if (!el || !wave || counting || running || rate <= 0 || prefersReducedMotion()) return;
    const every = 60000 / rate;
    const part = Math.min(0.55, 480 / every);
    const a = el.animate(
      [
        { transform: "translateY(0) scale(.15)", opacity: 1 },
        { transform: "translateY(0) scale(1)", opacity: 1, offset: 1 - part, easing: "cubic-bezier(.5,0,.9,.6)" },
        { transform: `translateY(${fall}px) scale(1)`, opacity: 1 },
      ],
      { duration: every, iterations: Infinity },
    );
    const b = wave.animate([{ transform: "scale(.1)", opacity: 0.9 }, { transform: "scale(1)", opacity: 0, offset: Math.min(1, 700 / every) }, { transform: "scale(1)", opacity: 0 }], { duration: every, iterations: Infinity });
    // Nobody pays for a drip they cannot see.
    const seen = new IntersectionObserver(([e]) => [a, b].forEach((x) => (e?.isIntersecting ? x.play() : x.pause())));
    seen.observe(wave.ownerSVGElement!);
    return () => {
      seen.disconnect();
      a.cancel();
      b.cancel();
    };
  }, [rate, fall, counting, running]);

  useEffect(() => {
    if (!presses || prefersReducedMotion()) return;
    drop.current?.animate([{ transform: "translateY(0) scale(1)" }, { transform: `translateY(${fall}px) scale(1)` }], { duration: 380, easing: "cubic-bezier(.5,0,.9,.6)" });
    ring.current?.animate([{ transform: "scale(.1)", opacity: 0.9 }, { transform: "scale(1)", opacity: 0 }], { duration: 600, delay: 360 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one drop for each press, wherever the water stands then
  }, [presses]);

  const w = half(level);
  const y = (h: number) => FLOOR - 10 - h * (shape.tall - 10);
  return (
    <div className={cn("relative", className)}>
      <svg viewBox="0 0 620 590" aria-hidden="true" className="block w-full overflow-visible">
        {scene === "pipe" ? (
          <g>
            <rect x="-1400" y="58" width="3600" height="34" fill="var(--copper)" />
            <rect x="-1400" y="63" width="3600" height="6" fill="var(--copper-hi)" />
            <rect x="-1400" y="84" width="3600" height="8" fill="var(--copper-lo)" />
            {[-560, 590, 1150].map((x) => (
              <g key={x}>
                <rect x={x} y="44" width="20" height="60" rx="4" fill="var(--steel)" />
                <rect x={x + 4} y="26" width="12" height="22" fill="var(--steel)" />
              </g>
            ))}
            <rect x={X - 58} y="50" width="116" height="50" rx="6" fill="var(--copper)" />
            <rect x={X - 58} y="57" width="116" height="8" fill="var(--copper-hi)" />
            <rect x={X - 58} y="88" width="116" height="12" rx="5" fill="var(--copper-lo)" />
            <rect x={X - 74} y="44" width="24" height="62" rx="5" fill="var(--steel)" />
            <rect x={X + 50} y="44" width="24" height="62" rx="5" fill="var(--steel)" />
            <path d={`M${X - 26} 100q26 16 52 0Z`} fill="var(--water)" opacity=".7" />
          </g>
        ) : (
          <g>
            <rect x="-1400" y="-400" width="3600" height="401" fill="var(--plaster)" className="hidden @min-[60rem]/tiles:block" />
            <rect x="-1400" y="0" width="3600" height="92" fill="var(--plaster)" />
            <rect x="-1400" y="92" width="3600" height="10" fill="var(--plaster-lo)" />
            <path d={`M${X - 150} 92C${X - 170} 40 ${X - 90} 6 ${X - 20} 16 ${X + 60} -8 ${X + 170} 30 ${X + 140} 92Z`} fill="var(--stain)" opacity=".55" />
            <path d={`M${X - 96} 92C${X - 104} 58 ${X - 50} 36 ${X} 44 ${X + 60} 34 ${X + 104} 60 ${X + 86} 92Z`} fill="var(--stain)" />
            <path d={`M${X - 30} 102q30 15 60 0Z`} fill="var(--water)" opacity=".7" />
          </g>
        )}

        {/* Behind the rim, the inside of the back wall; in front of the water, nothing: the bucket is cut open. */}
        <ellipse cx={X} cy={FLOOR + 10} rx={half(0) + 40} ry="12" fill="var(--floor-shadow)" />
        {vessel === "bucket" && <path d={`M${X - 150} ${FLOOR - 282}C${X - 130} ${FLOOR - 410} ${X + 130} ${FLOOR - 410} ${X + 150} ${FLOOR - 282}`} fill="none" stroke="var(--steel)" strokeWidth="6" />}
        {vessel === "pan" && <rect x={X - half(1) - 128} y={FLOOR - shape.tall + 12} width="134" height="22" rx="11" fill="var(--pail-lo)" />}
        <path d={`M${X - half(1)} ${FLOOR - shape.tall}L${X - half(0)} ${FLOOR}H${X + half(0)}L${X + half(1)} ${FLOOR - shape.tall}Z`} fill="var(--pail-in)" />
        <g className="su-drip-level">
          <path d={`M${X - w + 8} ${surface}L${X - half(0) + 9} ${FLOOR - 10}H${X + half(0) - 9}L${X + w - 8} ${surface}Z`} fill="var(--water)" />
          <path d={`M${X - w + 8} ${surface}H${X + w - 8}`} stroke="var(--water-hi)" strokeWidth="5" />
        </g>
        <path d={`M${X - half(1)} ${FLOOR - shape.tall}L${X - half(0)} ${FLOOR}H${X + half(0)}L${X + half(1)} ${FLOOR - shape.tall}`} fill="none" stroke="var(--pail)" strokeWidth="16" strokeLinejoin="round" />
        <path d={`M${X - half(1) - 12} ${FLOOR - shape.tall}H${X - half(1) + 14}M${X + half(1) - 14} ${FLOOR - shape.tall}H${X + half(1) + 12}`} stroke="var(--pail-lo)" strokeWidth="16" strokeLinecap="round" />

        <g transform={`translate(${X} ${surface})`}>
          <ellipse ref={ring} rx="46" ry="8" fill="none" stroke="var(--water-hi)" strokeWidth="4" opacity="0" />
        </g>
        {running ? (
          <path d={`M${X - 9} ${TOP - 8}L${X - 6} ${surface}H${X + 6}L${X + 9} ${TOP - 8}Z`} fill="var(--drop)" />
        ) : (
          <g transform={`translate(${X} ${TOP})`}>
            <g ref={drop}>
              <path d="M0-14C7-3 11 4 11 10a11 11 0 0 1-22 0C-11 4-7-3 0-14Z" fill="var(--drop)" />
              <path d="M-5 9a5.500 5.500 0 0 0 4 6" fill="none" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" opacity=".8" />
            </g>
          </g>
        )}

        {marks.map((m) => {
          const h = heightFor(m.share, shape.foot);
          return <path key={m.id} d={m.kind === "tick" ? `M${X + half(h) - 26} ${y(h)}H${X + half(h) - 4}` : `M${X + half(h) - (m.kind === "target" ? 70 : 40)} ${y(h)}H${X + half(1) + 34}`} stroke="var(--mark)" strokeWidth={m.kind === "target" ? 5 : 3} strokeLinecap="round" />;
        })}
      </svg>
      <ul className="contents">
        {rim && (
          <li style={{ left: `${((X + half(1) + 30) / 620) * 100}%`, top: `${((FLOOR - shape.tall) / 590) * 100}%` }} className={cn("absolute -translate-y-full text-[13px] leading-[1.15] font-semibold @min-[44rem]/tiles:text-[15px]", marks.some((m) => m.share > 0.86) ? "pb-5" : "pb-0.5")}>
            {rim}
          </li>
        )}
        {marks.map((m) => (
          <li key={m.id} style={{ left: `${((X + half(1) + 42) / 620) * 100}%`, top: `${(y(heightFor(m.share, shape.foot)) / 590) * 100}%` }} className={cn("absolute -translate-y-1/2 text-[13px] leading-[1.15] whitespace-nowrap tabular-nums @min-[44rem]/tiles:text-[15px]", m.kind === "target" ? "rounded-[4px] bg-(--mark) px-1.5 py-1 font-semibold text-(--mark-ink)" : m.kind === "visit" ? "rounded-[4px] px-1.5 py-0.5 font-semibold shadow-[inset_0_0_0_1.5px_var(--mark)]" : "px-1.5")}>
            {m.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The same bucket small, beside a visit in the list. */
export function MiniBucket({ share, over, className }: { share: number; over?: boolean; className?: string }) {
  const h = heightFor(share, 0.74);
  const half = (at: number) => 9 * (0.74 + 0.26 * at);
  const y = (at: number) => 19 - at * 16;
  return (
    <svg viewBox="0 0 24 22" aria-hidden="true" className={cn("h-5 w-[22px] flex-none", className)}>
      <path d={`M${12 - half(h)} ${y(h)}L${12 - half(0)} 19H${12 + half(0)}L${12 + half(h)} ${y(h)}Z`} fill="var(--water)" />
      {over && <path d="M2 4q-1.500 5-.5 10M22 4q1.500 5 .5 10" fill="none" stroke="var(--water)" strokeWidth="2" strokeLinecap="round" />}
      <path d={`M3 3 ${12 - half(0)} 19H${12 + half(0)}L21 3`} fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
