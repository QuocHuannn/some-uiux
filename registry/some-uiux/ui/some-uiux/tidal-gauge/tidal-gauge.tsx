"use client";
/** @registry name="tidal-gauge" type="ui" title="Tidal Gauge" description="A round glass vessel that fills with liquid to show how full something is. The surface drifts in two slow waves, the level glides to each new value and the liquid sloshes when it changes; the colour is a theme token and the reading sits in the middle." */
/* Adapted from educlopez/smoothui (MIT, © 2024 Eduardo Calvo) packages/smoothui/components/tidal-gauge/index.tsx @dae24ee (layout and tick ring; the WebGL water is replaced by SVG waves). */

import { useEffect, useRef, type CSSProperties, type HTMLAttributes } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useLive } from "@/components/ui/some-uiux/illustrations/use-in-view";

export interface TidalGaugeProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children" | "color"> {
  /** The reading, held between 0 and max. */
  value: number;
  max?: number;
  /** Accessible name, such as "Rain tank". */
  label: string;
  /** Liquid colour, any CSS colour. A theme token keeps it on theme. */
  color?: string;
  /** Width and height in px. */
  size?: number;
  /** Text in the middle and the spoken value. Defaults to the percentage. */
  format?: (value: number, fraction: number) => string;
  /** Show the reading in the middle. When false it is still announced. */
  showValue?: boolean;
  /** Let the surface drift. It still pauses off screen, in hidden tabs and under reduced motion. */
  flowing?: boolean;
}

const TICKS = Array.from({ length: 60 }, (_, i) => i * 6);
/** Two wave periods across a 200-wide tile, so sliding it by half loops seamlessly. The mean line is y=8 (mid-tile). */
const WAVE = "M0 8 Q25 0 50 8 T100 8 T150 8 T200 8 V16 H0Z";
const percent = (_: number, f: number) => `${Math.round(f * 100)}%`;

export function TidalGauge({
  value,
  max = 100,
  label,
  color = "var(--chart-1)",
  size = 192,
  format = percent,
  showValue = true,
  flowing = true,
  className,
  style,
  ...rest
}: TidalGaugeProps) {
  const top = max > 0 ? max : 100;
  const v = Number.isFinite(value) ? Math.min(top, Math.max(0, value)) : 0;
  const fraction = v / top;
  const text = format(v, fraction);
  const root = useRef<HTMLSpanElement>(null);
  const tilt = useRef<HTMLSpanElement>(null);
  const last = useRef(fraction);
  const { live, reduced } = useLive(root, !flowing);

  // A change sloshes the liquid: a damped tilt towards the side the level moved.
  useEffect(() => {
    const delta = fraction - last.current;
    last.current = fraction;
    const el = tilt.current;
    if (!el || reduced || Math.abs(delta) < 0.005 || typeof el.animate !== "function") return;
    const a = Math.min(7, 2 + Math.abs(delta) * 30) * Math.sign(delta);
    const anim = el.animate(
      [{ transform: "rotate(0deg)" }, { transform: `rotate(${-a}deg)` }, { transform: `rotate(${a * 0.55}deg)` }, { transform: `rotate(${-a * 0.25}deg)` }, { transform: "rotate(0deg)" }],
      { duration: 1300, easing: "ease-in-out" },
    );
    return () => anim.cancel();
  }, [fraction, reduced]);

  return (
    <span
      {...rest}
      ref={root}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={top}
      aria-valuenow={v}
      aria-valuetext={text}
      data-su-tidal=""
      data-live={live}
      style={{ "--su-tg": color, width: size, height: size, ...style } as CSSProperties}
      className={cn("group/tg relative isolate inline-block shrink-0 overflow-hidden rounded-full bg-card shadow-sm ring-1 ring-border", className)}
    >
      <span className="absolute inset-[6%] overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--su-tg)_9%,var(--card))] ring-1 ring-[color-mix(in_oklab,var(--su-tg)_25%,transparent)]">
        {/* 12% overscan on every side, so a sloshing tilt never shows a corner; the level math below accounts for it. */}
        <span ref={tilt} className="absolute -inset-[12%]">
          <span
            className="absolute inset-x-0 bottom-0 h-full transition-transform duration-[900ms] ease-(--su-ease-glide) motion-reduce:transition-none"
            style={{ transform: `translateY(${((12 + (1 - fraction) * 100) / 124) * 100}%)` }}
          >
            {/* Back wave: lighter, slower, a phase ahead; front wave: full colour. The strip sits half below the level
                line (the body covers that half), so the waves' mean height is the reading. Both tiles start at left 0
                so the slide never uncovers an edge; the phase offset is a negative delay. */}
            <span className={cn("absolute inset-x-0 bottom-full -mb-px h-4 translate-y-1/2 overflow-hidden transition-opacity duration-(--su-dur) motion-reduce:transition-none", fraction === 0 && "opacity-0")}>
              <svg aria-hidden="true" viewBox="0 0 200 16" preserveAspectRatio="none" className="absolute inset-y-0 left-0 h-full w-[200%] animate-[su-tidal-drift_9s_linear_infinite] [animation-delay:-3.4s] group-data-[live=false]/tg:[animation-play-state:paused] motion-reduce:animate-none">
                <path d={WAVE} fill="color-mix(in oklab, var(--su-tg) 45%, var(--card))" />
              </svg>
              <svg aria-hidden="true" viewBox="0 0 200 16" preserveAspectRatio="none" className="absolute inset-y-0 left-0 h-full w-[200%] translate-y-[3px] animate-[su-tidal-drift_5.5s_linear_infinite_reverse] group-data-[live=false]/tg:[animation-play-state:paused] motion-reduce:animate-none">
                <path d={WAVE} fill="var(--su-tg)" />
              </svg>
            </span>
            <span className="absolute inset-0 bg-(--su-tg)" />
          </span>
        </span>
        {/* Glass: a soft window highlight and a darker rim. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(ellipse_at_32%_18%,rgb(255_255_255/0.55),transparent_22%),radial-gradient(circle_at_50%_45%,transparent_62%,color-mix(in_oklab,var(--su-tg)_30%,transparent)_100%)] opacity-60" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-[3%] -rotate-[28deg] rounded-full border-t-2 border-white/50" />
      </span>
      <svg viewBox="0 0 120 120" aria-hidden="true" className="absolute inset-0 size-full text-foreground">
        {TICKS.map((a) => (
          <path key={a} d={a % 30 === 0 ? "M60 2v4" : "M60 3v2"} transform={`rotate(${a} 60 60)`} stroke="currentColor" strokeWidth=".8" opacity={a % 30 === 0 ? 0.6 : 0.24} />
        ))}
      </svg>
      {showValue ? (
        <span aria-hidden="true" className="absolute inset-0 grid place-items-center">
          <span className="rounded-full bg-card/85 px-2.5 py-0.5 font-semibold tabular-nums tracking-tight text-foreground shadow-sm backdrop-blur-sm" style={{ fontSize: Math.max(12, Math.round(size * 0.11)) }}>
            {text}
          </span>
        </span>
      ) : null}
    </span>
  );
}
