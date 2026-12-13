"use client";
/**
 * A donut drawn as dither cells, each slice in its own colour with a vertical fade, the total in the centre and a legend
 * that lists every value and share and highlights a slice. Pointer and arrow keys read each slice.
 */

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { SERIES_COLORS, compact } from "@/components/ui/some-uiux/chart/chart-utils";
import { ACCENT, lit, prepareCanvas, resolveColors, useBoxSize, useEased, useThemeTick } from "../dither/dither-core";

export interface DitherDonutSlice {
  key: string;
  label: string;
  value: number | null | undefined;
  /** Any CSS colour. Default: the accent, then the chart palette. */
  color?: string;
}

export interface DitherDonutChartProps {
  /** One slice each. Zero and missing values are left out of the ring. */
  data: DitherDonutSlice[];
  /** The widest the donut gets, in px. Default 240. */
  size?: number;
  /** Ring thickness as a share of the radius (0.15 to 0.7). Default 0.34. */
  thickness?: number;
  /** Small text over the total. Default "Total". */
  centerLabel?: ReactNode;
  /** The value format. Default compact. */
  format?: (v: number) => string;
  /** Names the chart for screen readers and the data table caption. */
  label?: string;
  /** Cell size in CSS px, a whole number of device pixels. Default 4. */
  pitch?: number;
  className?: string;
}

const sliceColor = (d: DitherDonutSlice, i: number) => d.color ?? (i === 0 ? ACCENT : (SERIES_COLORS[i % SERIES_COLORS.length] ?? "currentColor"));
const TAU = Math.PI * 2;

export function DitherDonutChart({ data, size = 240, thickness = 0.34, centerLabel = "Total", format = compact, label = "Donut chart", pitch = 4, className }: DitherDonutChartProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { w } = useBoxSize(root);
  const theme = useThemeTick();
  const [active, setActive] = useState<number | null>(null);
  const D = Math.max(0, Math.min(size, w || size));
  const thick = Math.min(0.7, Math.max(0.15, thickness));

  const values = data.map((d) => (typeof d.value === "number" && Number.isFinite(d.value) && d.value > 0 ? d.value : 0));
  const total = values.reduce((a, b) => a + b, 0);
  const eased = useEased(values);
  const colorKey = data.map(sliceColor).join("|");
  const ring = data.map((_, i) => i).filter((i) => (values[i] ?? 0) > 0);

  useLayoutEffect(() => {
    const el = canvas.current;
    const host = root.current;
    if (!el || !host || D <= 0) return;
    const s = prepareCanvas(el, D, D, pitch);
    if (!s) return;
    const colors = resolveColors(host, colorKey.split("|"));
    const sum = eased.reduce((a, b) => a + Math.max(0, b), 0);
    if (sum <= 0) return;
    // Where each slice ends, as a share of the turn from 12 o'clock, clockwise.
    let acc = 0;
    const ends = eased.map((v) => (acc += Math.max(0, v) / sum));
    const R = D / 2;
    const r0 = R * (1 - thick);
    const { ctx, p, dpr } = s;
    const cells = Math.ceil(s.W / p);
    for (let r = 0; r < cells; r++) {
      const yc = ((r + 0.5) * p) / dpr;
      const density = 0.95 - 0.45 * (yc / D);
      for (let c = 0; c < cells; c++) {
        const xc = ((c + 0.5) * p) / dpr;
        const dx = xc - R;
        const dy = yc - R;
        const dist = Math.hypot(dx, dy);
        if (dist > R || dist < r0 || !lit(c, r, density)) continue;
        const turn = ((Math.atan2(dx, -dy) + TAU) % TAU) / TAU;
        const i = ends.findIndex((e) => turn < e);
        if (i < 0) continue;
        ctx.globalAlpha = active === null || active === i ? 1 : 0.3;
        ctx.fillStyle = colors[i] ?? "currentColor";
        ctx.fillRect(c * p, r * p, p, p);
      }
    }
    ctx.globalAlpha = 1;
  }, [eased, D, thick, pitch, theme, colorKey, active]);

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - b.left - D / 2;
    const dy = e.clientY - b.top - D / 2;
    const dist = Math.hypot(dx, dy);
    if (dist > D / 2 || dist < (D / 2) * (1 - thick) || total <= 0) return setActive(null);
    const turn = ((Math.atan2(dx, -dy) + TAU) % TAU) / TAU;
    let acc = 0;
    setActive(values.findIndex((v) => turn < (acc += v / total)));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!ring.length) return;
    const at = active === null ? -1 : ring.indexOf(active);
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? ring[(at + 1) % ring.length] : e.key === "ArrowLeft" || e.key === "ArrowUp" ? ring[at <= 0 ? ring.length - 1 : at - 1] : e.key === "Home" ? ring[0] : e.key === "End" ? ring[ring.length - 1] : e.key === "Escape" ? null : undefined;
    if (next === undefined) return;
    e.preventDefault();
    setActive(next);
  };

  const share = (v: number) => (total > 0 ? `${Math.round((v / total) * 100)}%` : "0%");
  const cur = active === null ? null : data[active];

  return (
    <figure ref={root} className={cn("flex min-w-0 flex-wrap items-center gap-x-8 gap-y-6", className)}>
      <div
        role="img"
        tabIndex={0}
        aria-label={`${label}. Donut chart, ${ring.length} slices, total ${format(total)}. Arrow keys read each slice; the data table follows.`}
        aria-describedby={`${id}-live`}
        className={cn("relative flex-none rounded-full", focusRing)}
        style={{ width: D, height: D }}
        onPointerMove={pick}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
      >
        <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 block" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <span className="text-[12.5px] text-muted-foreground">{cur ? cur.label : centerLabel}</span>
          <span className="text-[24px] font-semibold leading-tight tracking-tight text-foreground tabular-nums">{cur ? format(values[active!] ?? 0) : format(total)}</span>
        </div>
      </div>

      <div id={`${id}-live`} className="sr-only" aria-live="polite">
        {cur && `${cur.label}: ${format(values[active!] ?? 0)}, ${share(values[active!] ?? 0)}`}
      </div>

      <ul aria-label="Slices" className="flex min-w-0 flex-1 basis-56 flex-col gap-1 text-[13.5px] sm:max-w-[284px]">
        {data.map((d, i) => {
          const v = values[i] ?? 0;
          return (
            <li key={d.key}>
              <button
                type="button"
                aria-pressed={active === i}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className={cn(
                  "grid h-7 w-full grid-cols-[auto_minmax(0,1fr)_auto_2.75rem] items-center gap-x-2.5 rounded-md px-2 text-left transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)",
                  active !== null && active !== i && "opacity-45",
                  focusRing,
                )}
              >
                <span className="size-2.5 rounded-[3px]" style={{ background: sliceColor(d, i) }} />
                <span className="truncate text-foreground">{d.label}</span>
                <span className="font-medium text-foreground tabular-nums">{format(v)}</span>
                <span className="text-right text-muted-foreground tabular-nums">{share(v)}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Slice</th>
              <th scope="col">Value</th>
              <th scope="col">Share</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={d.key}>
                <th scope="row">{d.label}</th>
                <td>{format(values[i] ?? 0)}</td>
                <td>{share(values[i] ?? 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export default DitherDonutChart;
