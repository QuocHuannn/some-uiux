"use client";
/** @registry name="gauge" type="ui" title="Gauge" description="One value in a range on a ring, a three-quarter arc or a semicircle: thresholds that set the tone and a status word, a centre readout, a sweep while there is no reading, and an accessible meter role." */
// Adapted from sadmann7/diceui (MIT, © 2024 Sadman Sakib) docs/registry/bases/radix/ui/gauge.tsx @8385bba.

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { arcBounds, arcPath, GAUGE_ANGLES, gaugeFraction, polar, zoneFor, type GaugeThreshold, type GaugeTone, type GaugeVariant } from "./gauge-utils";

export { arcBounds, arcPath, GAUGE_ANGLES, gaugeFraction, polar, zoneFor, type GaugeThreshold, type GaugeTone, type GaugeVariant } from "./gauge-utils";

/** Full class strings, so Tailwind sees every one. Accent follows --su-accent (default --primary). */
const STROKE: Record<GaugeTone, string> = {
  accent: "stroke-[color:var(--su-accent,var(--primary))]",
  info: "stroke-sky-500",
  success: "stroke-emerald-500",
  warning: "stroke-amber-500",
  danger: "stroke-red-500",
};
const DOT: Record<GaugeTone, string> = {
  accent: "bg-[color:var(--su-accent,var(--primary))]",
  info: "bg-sky-500",
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
};

const SIZE = { sm: 80, md: 120, lg: 160 } as const;

export type GaugeProps = {
  /** The reading. null or undefined: no reading yet, shown as a sweeping arc and a dash. */
  value?: number | null;
  min?: number;
  max?: number;
  /** circle (a full ring), arc (three quarters, open at the bottom) or semicircle. Default arc. */
  variant?: GaugeVariant;
  /** A preset (sm 80, md 120, lg 160) or a width in px. */
  size?: keyof typeof SIZE | number;
  /** Ring thickness in px. Default about 8% of the size. */
  thickness?: number;
  /** Colour of the filled arc when no threshold applies. Default accent. */
  tone?: GaugeTone;
  /** Zones by value: each sets the tone and a status word from its `from` up. Ticks mark where they start. */
  thresholds?: GaugeThreshold[];
  /** The centre text. Default: the percentage of the range, "72%". */
  format?: (value: number, fraction: number) => string;
  /** The centre text while there is no reading. Default "–". */
  placeholder?: string;
  /** Under the value instead of the zone label, e.g. "of 16 GB". */
  caption?: ReactNode;
  /** Fill from empty when it first appears. Skipped with reduced motion. */
  animateOnMount?: boolean;
  className?: string;
} & ({ label: ReactNode; "aria-label"?: string } | { label?: undefined; "aria-label": string });

const pctText = (_v: number, f: number) => `${Math.round(f * 100)}%`;

/**
 * One value in a range on a ring, three-quarter arc or semicircle. The centre shows the value, and the zone's word
 * when you pass thresholds; the label sits underneath. Screen readers get role="meter" with the same text.
 */
export function Gauge({
  value,
  min = 0,
  max = 100,
  variant = "arc",
  size = "md",
  thickness,
  tone = "accent",
  thresholds,
  format = pctText,
  placeholder = "–",
  caption,
  animateOnMount = false,
  label,
  "aria-label": ariaLabel,
  className,
}: GaugeProps) {
  const box = typeof size === "number" ? size : SIZE[size];
  const stroke = thickness ?? Math.max(4, Math.round(box * 0.08));
  const r = (box - stroke) / 2;
  const [a0, a1] = GAUGE_ANGLES[variant];
  const b = arcBounds(r, stroke, a0, a1);
  const d = arcPath(r, a0, a1);
  const full = variant === "circle";

  const known = typeof value === "number" && Number.isFinite(value);
  const v = known ? Math.min(max, Math.max(min, value)) : min;
  const f = gaugeFraction(v, min, max);
  const zone = known ? zoneFor(v, thresholds) : undefined;
  const t = zone?.tone ?? tone;
  const text = known ? format(v, f) : placeholder;
  const status = zone?.label;

  // Fill from empty: one painted frame at 0, then the value, and the transition runs between them. It waits for the
  // first reading, and arms again whenever the reading goes away.
  const [armed, setArmed] = useState(animateOnMount);
  if (!known && animateOnMount && !armed) setArmed(true);
  useEffect(() => {
    if (!armed || !known) return;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setArmed(false));
    });
    return () => cancelAnimationFrame(id);
  }, [armed, known]);
  const drawn = armed ? 0 : f;

  // The no-reading sweep pauses while the gauge is off screen.
  const root = useRef<HTMLDivElement>(null);
  const [offscreen, setOffscreen] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (known || !el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOffscreen(!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [known]);

  const labelId = useId();
  const inner = 2 * r - stroke;
  const statusInside = box >= 104 && !caption;
  const valueSize = Math.max(14, Math.round(box * (variant === "semicircle" ? 0.19 : 0.21)));
  const valueText = known ? (status ? `${text}, ${status}` : text) : undefined;

  const ticks = (thresholds ?? []).filter((z) => z.from > min && z.from < max);
  // Ticks cross the track where a zone starts; the filled arc covers the ones it has passed.
  const tickOuter = r + stroke / 2;
  const tickInner = r - stroke / 2;

  const statusRow = status && (
    <span className={cn("inline-flex min-w-0 items-center gap-1.5 font-medium text-foreground", box >= 140 ? "text-[13px]" : "text-[12px]")}>
      <span aria-hidden="true" className={cn("size-1.5 flex-none rounded-full", DOT[t])} />
      <span className="truncate">{status}</span>
    </span>
  );

  return (
    <div
      ref={root}
      role={known ? "meter" : "progressbar"}
      aria-labelledby={label != null ? labelId : undefined}
      aria-label={label != null ? undefined : ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={known ? v : undefined}
      aria-valuetext={valueText}
      aria-busy={known ? undefined : true}
      data-variant={variant}
      className={cn("inline-flex max-w-full flex-col items-center gap-2", className)}
    >
      <div className="relative flex-none" style={{ width: box, height: b.height }}>
        <svg viewBox={`${b.minX} ${b.minY} ${b.width} ${b.height}`} width={box} height={b.height} aria-hidden="true" className="block">
          <path d={d} fill="none" strokeWidth={stroke} strokeLinecap="round" className="stroke-[color-mix(in_srgb,var(--foreground)_9%,transparent)]" />
          {ticks.map((z) => {
            const a = a0 + gaugeFraction(z.from, min, max) * (a1 - a0);
            const p = polar(tickOuter, a);
            const q = polar(tickInner, a);
            return <line key={z.from} x1={p.x} y1={p.y} x2={q.x} y2={q.y} strokeWidth={2} className="stroke-[color-mix(in_srgb,var(--foreground)_32%,transparent)]" />;
          })}
          {known ? (
            <path
              d={d}
              fill="none"
              pathLength={100}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${drawn * 100} 200`}
              className={cn(
                STROKE[t],
                "transition-[stroke-dasharray,stroke] duration-[calc(var(--su-dur-slow)*2)] ease-(--su-ease-out) motion-reduce:transition-none",
                drawn === 0 && "opacity-0",
              )}
            />
          ) : (
            <path
              d={d}
              fill="none"
              pathLength={100}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={full ? "28 72" : "28 172"}
              strokeDashoffset={full ? 0 : 28}
              style={{ "--su-gauge-from": full ? 0 : 28, animationPlayState: offscreen ? "paused" : undefined } as CSSProperties}
              className={cn(
                STROKE[tone],
                full ? "animate-[su-gauge-sweep_1.6s_linear_infinite]" : "animate-[su-gauge-sweep_1.6s_var(--su-ease-inout)_infinite]",
                // Reduced motion: no sweep, just the empty track and the dash.
                "motion-reduce:animate-none motion-reduce:opacity-0",
              )}
            />
          )}
        </svg>

        <div
          className={cn(
            "absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-0.5 text-center",
            variant === "semicircle" ? "bottom-0" : "-translate-y-1/2",
          )}
          style={{ top: variant === "semicircle" ? undefined : -b.minY, maxWidth: Math.max(0, inner - 8) }}
        >
          <span
            aria-hidden="true"
            className={cn("max-w-full truncate leading-none font-semibold tracking-[-0.02em] tabular-nums", known ? "text-foreground" : "text-muted-foreground")}
            style={{ fontSize: valueSize }}
          >
            {text}
          </span>
          {caption != null && box >= 104 && <span className="max-w-full truncate text-[12px] text-muted-foreground">{caption}</span>}
          {statusInside && statusRow}
        </div>
      </div>

      {(label != null || (status && !statusInside) || (caption != null && box < 104)) && (
        <div className="flex max-w-full flex-col items-center gap-1 text-center" style={{ minWidth: box }}>
          {label != null && (
            <span id={labelId} className="max-w-full text-[13px] leading-4 font-medium text-muted-foreground">
              {label}
            </span>
          )}
          {caption != null && box < 104 && <span className="text-[12px] text-muted-foreground">{caption}</span>}
          {!statusInside && statusRow}
        </div>
      )}
    </div>
  );
}

export default Gauge;
