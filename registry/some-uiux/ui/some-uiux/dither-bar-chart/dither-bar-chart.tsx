"use client";
/**
 * Bars drawn as two-tone ordered Bayer halftones: each series is an ink over a paper, the ink densest at the bar's end
 * and thinning towards the axis, with a crisp gap between stacked plates. Or, with fill="dots", columns of evenly
 * spaced dots. Dotted grid, registration marks, axes, tooltip and data table are real text; arrow keys read each bar.
 */

import { DitherCartesian, type DitherCartesianProps, type DitherGeometry } from "../dither/dither-cartesian";
import type { DitherSurface } from "../dither/dither-core";
import { bayerN } from "../dither/dither-palette";

export type { ChartDatum, ChartSeries, DitherChartSeries, DitherPalette } from "../dither/dither-cartesian";

export interface DitherBarChartProps extends DitherCartesianProps {
  /** Stack the series instead of grouping them. Default false. */
  stacked?: boolean;
  /** Draw the y labels, the grid and the x labels. Off gives a small chart for a card; the tooltip, keyboard and data table stay. Default true. */
  axes?: boolean;
  /** "dither" (default) or "dots": every bar as columns of evenly spaced dots, faint for the empty part. Values of zero or more. */
  fill?: "dither" | "dots";
  /** fill="dots": dot columns per bar. Default: as many as fit. */
  dotsPerBar?: number;
  /** fill="dots": dot diameter in px. Setting it replaces pitch. */
  dotSize?: number;
  /** fill="dots": space between dots in px. Default 2. */
  dotGap?: number;
  /** fill="dots": bars start to end (inclusive) in the series colour, every other bar in the muted ink at `dim` opacity. */
  highlight?: [number, number];
  /** fill="dots": opacity of the bars outside `highlight`. Default 0.7. */
  dim?: number;
  /** fill="dots": the dot shape. Default "round". */
  dot?: "round" | "square" | "rounded";
  /** fill="dots": opacity of the empty dots. Default 0.08. */
  track?: number;
}

/** Share of the band the bars of one category take. */
const GROUP = 0.75;
const STACK = 0.72;

interface BarRect {
  i: number;
  si: number;
  x0: number;
  x1: number;
  /** Value range of the bar (stacked: its segment). */
  from: number;
  to: number;
}

/** Every visible bar of the chart, laid out from the eased values: grouped slots share the group by their eased visibility. */
function layout(g: DitherGeometry, stacked: boolean): BarRect[] {
  const out: BarRect[] = [];
  const n = g.values[0]?.length ?? 0;
  const totalOn = g.on.reduce((a, b) => a + b, 0) || 1;
  for (let i = 0; i < n; i++) {
    const c = g.px(i);
    if (stacked) {
      const w = g.band * STACK;
      let acc = 0;
      g.values.forEach((vals, si) => {
        const v = vals[i];
        if (v === undefined || Number.isNaN(v) || v <= 0) return;
        out.push({ i, si, x0: c - w / 2, x1: c + w / 2, from: acc, to: acc + v });
        acc += v;
      });
    } else {
      const w = g.band * GROUP;
      let acc = 0;
      g.values.forEach((vals, si) => {
        const slot = (w * (g.on[si] ?? 0)) / totalOn;
        const v = vals[i];
        const x0 = c - w / 2 + acc;
        acc += slot;
        if (slot < 0.5 || v === undefined || Number.isNaN(v)) return;
        out.push({ i, si, x0, x1: x0 + slot, from: 0, to: v });
      });
    }
  }
  return out;
}

export function DitherBarChart({ fill = "dither", dotsPerBar, dotSize, dotGap = 2, highlight, dim = 0.7, dot = "round", track = 0.08, stacked = false, pitch = 4, ...rest }: DitherBarChartProps) {
  const paint = (s: DitherSurface, g: DitherGeometry, active: number | null) => {
    const bars = layout(g, stacked);
    if (fill === "dither") {
      const { ctx, dpr, p } = s;
      const sep = stacked ? 1.5 : 0;
      for (const b of bars) {
        let yA = g.y(Math.max(b.from, b.to));
        let yB = g.y(Math.min(b.from, b.to));
        // Stacked plates part with a hairline of the card between them.
        if (b.from > 0) yB -= sep;
        else if (b.from < 0) yA += sep;
        if (yB - yA < 0.5) continue;
        // A negative bar hangs from the axis: its dense end is the bottom.
        const down = b.to < 0;
        const ink = g.colors[b.si] ?? "currentColor";
        const paper = g.papers[b.si] ?? "transparent";
        const X0 = Math.round(b.x0 * dpr);
        const X1 = Math.round(b.x1 * dpr);
        const Y0 = Math.round(yA * dpr);
        const Y1 = Math.round(yB * dpr);
        ctx.save();
        ctx.beginPath();
        ctx.rect(X0, Y0, X1 - X0, Y1 - Y0);
        ctx.clip();
        ctx.globalAlpha = active === null || active === b.i ? 1 : 0.45;
        const r0 = Math.floor(Y0 / p);
        const r1 = Math.ceil(Y1 / p);
        const c0 = Math.floor(X0 / p);
        const c1 = Math.ceil(X1 / p);
        for (let r = r0; r < r1; r++) {
          const t = r1 - r0 <= 1 ? 0 : (r - r0) / (r1 - r0 - 1);
          const density = 0.92 - 0.66 * (down ? 1 - t : t);
          for (let c = c0; c < c1; c++) {
            ctx.fillStyle = density > bayerN(g.matrix, c, r) ? ink : paper;
            ctx.fillRect(c * p, r * p, p, p);
          }
        }
        ctx.restore();
      }
      return;
    }
    // Dots: a lattice of `step` px; each bar takes the columns that fit in its width.
    const { ctx, dpr } = s;
    const step = dotSize !== undefined ? dotSize + dotGap : pitch;
    const stepD = Math.max(1, Math.round(step * dpr));
    const dD = Math.max(1, Math.round((dotSize ?? Math.max(1, step - dotGap)) * dpr));
    const base = g.y(0) * dpr;
    const rows = Math.max(1, Math.floor((base - g.top * dpr) / stepD));
    const n = g.values[0]?.length ?? 0;
    const lead = active ?? n - 1;
    const shape = (cx: number, cy: number) => {
      const x = cx - dD / 2;
      const y = cy - dD / 2;
      ctx.beginPath();
      if (dot === "round") ctx.arc(cx, cy, dD / 2, 0, Math.PI * 2);
      else if (dot === "rounded") ctx.roundRect(x, y, dD, dD, dD / 4);
      else ctx.rect(x, y, dD, dD);
      ctx.fill();
    };
    // One column of dots per bar slot; stacked segments colour their own rows.
    const groups = new Map<string, BarRect[]>();
    for (const b of bars) {
      const k = stacked ? `${b.i}` : `${b.i}:${b.si}`;
      groups.set(k, [...(groups.get(k) ?? []), b]);
    }
    for (const segs of groups.values()) {
      const first = segs[0];
      if (!first) continue;
      const wD = (first.x1 - first.x0) * dpr;
      const cols = Math.max(1, dotsPerBar ?? Math.floor(wD / stepD));
      const x0 = Math.round(((first.x0 + first.x1) / 2) * dpr - ((cols - 1) * stepD) / 2);
      const inRange = highlight ? first.i >= highlight[0] && first.i <= highlight[1] : first.i === lead;
      const ink = (si: number) => (inRange ? (g.colors[si] ?? g.muted) : g.muted);
      const alpha = inRange ? 1 : highlight ? dim : 1;
      for (let r = 0; r < rows; r++) {
        const cy = Math.round(base - stepD / 2 - r * stepD);
        // A dot row is filled by the segment whose rounded row span covers it.
        const seg = segs.find((b) => {
          const lo = Math.round((base - g.y(b.from) * dpr) / stepD);
          const hi = Math.round((base - g.y(b.to) * dpr) / stepD);
          return r >= lo && r < hi;
        });
        ctx.fillStyle = ink(seg?.si ?? first.si);
        ctx.globalAlpha = seg ? alpha : track;
        for (let c = 0; c < cols; c++) shape(x0 + c * stepD, cy);
      }
    }
    ctx.globalAlpha = 1;
  };
  const paintKey = [fill, dotsPerBar, dotSize, dotGap, highlight?.join("-"), dim, dot, track, stacked].join(",");
  return <DitherCartesian kind="bar" stacked={stacked} pitch={pitch} paint={paint} paintKey={paintKey} {...rest} />;
}

export default DitherBarChart;
