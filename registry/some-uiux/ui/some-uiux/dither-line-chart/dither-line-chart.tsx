"use client";
/**
 * Lines over two-tone ordered Bayer halftone areas: the ink densest under the ridge and feathering into its paper
 * towards the baseline, or (areaStyle="field") a grain band of dots that thickens towards the baseline over a faint
 * wash. The ridge is a crisp antialiased stroke or a line of cells. Missing values are gaps. Dotted grid, registration
 * marks, axes, tooltip and data table are real text; pointer and arrow keys read each point.
 */

import { useEffect, useState } from "react";
import { areaPath, linePath, type Point } from "@/components/ui/some-uiux/chart/chart-utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import { DitherCartesian, type DitherCartesianProps, type DitherGeometry } from "../dither/dither-cartesian";
import type { DitherSurface } from "../dither/dither-core";
import { bayerN } from "../dither/dither-palette";

export type { ChartDatum, ChartSeries, DitherChartSeries, DitherPalette } from "../dither/dither-cartesian";

/** The grain band of areaStyle="field". */
export interface DitherLineField {
  /** How full the band gets at the baseline (above 1 fills the bottom solid). Default 1.3. */
  level?: number;
  /** How fast the dots thin out towards the ridge (a power). Default 1.5. */
  fade?: number;
  /** How far the band's level sways across the plot, 0 to 0.3. Default 0.05. */
  amplitude?: number;
  /** Random grain mixed into the density, 0 to 1. Default 0.3. */
  grain?: number;
  /** Let the sway drift slowly (off with reduced motion). Default false. */
  drift?: boolean;
  /** The phase of the sway and the grain. Default 0. */
  seed?: number;
  /** Opacity of the ink wash under the dots. Default 0.12. */
  tint?: number;
}

export interface DitherLineChartProps extends Omit<DitherCartesianProps, "stacked" | "axes"> {
  /** Fill the area under each line. Default true. */
  area?: boolean;
  /** Round the curve (a monotone curve that never overshoots a point). Default false. */
  smooth?: boolean;
  /** "fade": a two-tone halftone dense at the ridge, feathered to the baseline. "field": a grain band clipped to the area. Default "fade". */
  areaStyle?: "fade" | "field";
  /** Options of areaStyle="field". */
  field?: DitherLineField;
  /** "smooth": a crisp antialiased ridge over the cells. "pixel": the ridge drawn on the cell grid. Default "pixel". */
  line?: "pixel" | "smooth";
  /** Axis titles: upright along the y axis, centred under the x axis. xLabel also heads the data table's first column. */
  yLabel?: string;
  xLabel?: string;
  /** "month": x values are ISO dates and the axis shows one label per month under its days (three letters when narrow). Default "auto". */
  xTicks?: "auto" | "month";
}

/** A stable 0..1 hash of a cell, the grain of the field. */
const hash = (c: number, r: number, seed: number) => {
  const v = Math.sin(c * 127.1 + r * 311.7 + seed * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

export function DitherLineChart({ area = true, smooth = false, areaStyle = "fade", field, line = "pixel", pitch = 4, ...rest }: DitherLineChartProps) {
  const { level = 1.3, fade = 1.5, amplitude = 0.05, grain = 0.3, drift = false, seed = 0, tint = 0.12 } = field ?? {};
  const [phase, setPhase] = useState(0);
  const drifting = area && areaStyle === "field" && drift;
  useEffect(() => {
    if (!drifting || prefersReducedMotion()) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      // About 15 frames a second is enough for a slow sway and keeps the canvas cheap.
      if (now - last > 66) {
        last = now;
        setPhase(now / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [drifting]);

  const paint = (s: DitherSurface, g: DitherGeometry) => {
    const { ctx, dpr, p, W, H } = s;
    const cols = Math.ceil(W / p);
    const rows = Math.ceil(H / p);
    const base = g.y(Math.max(g.domain[0], Math.min(0, g.domain[1])));
    const lines: Point[][] = g.values.map((vals) => vals.map((v, i) => ({ x: g.px(i), y: Number.isNaN(v) ? null : g.y(v) })));
    // A scratch canvas one pixel per cell: shapes are rasterised there and read back as cell coverage.
    const scratch = document.createElement("canvas");
    scratch.width = cols;
    scratch.height = rows;
    const sc = scratch.getContext("2d", { willReadFrequently: true });
    if (!sc) return;
    const T = dpr / p;
    const cover = (draw: () => void) => {
      sc.setTransform(1, 0, 0, 1, 0, 0);
      sc.clearRect(0, 0, cols, rows);
      sc.setTransform(T, 0, 0, T, 0, 0);
      draw();
      return sc.getImageData(0, 0, cols, rows).data;
    };
    const baseRow = (base * dpr) / p;
    const shift = seed + phase * 0.35;

    // Areas from the last series to the first, so the first sits in front.
    if (area)
      for (let si = lines.length - 1; si >= 0; si--) {
        const on = g.on[si] ?? 0;
        const d = areaPath(lines[si] ?? [], base, smooth);
        if (on <= 0.01 || !d) continue;
        const px = cover(() => {
          sc.fillStyle = "#000";
          sc.fill(new Path2D(d));
        });
        const ink = g.colors[si] ?? "currentColor";
        const paper = g.papers[si] ?? "transparent";
        for (let c = 0; c < cols; c++) {
          // The ridge of this column is its first covered cell from the top.
          let ridge = -1;
          for (let r = 0; r < rows; r++)
            if ((px[(r * cols + c) * 4 + 3] ?? 0) > 110) {
              ridge = r;
              break;
            }
          if (ridge < 0) continue;
          const depth = Math.max(1, baseRow - ridge);
          for (let r = ridge; r < rows; r++) {
            if ((px[(r * cols + c) * 4 + 3] ?? 0) <= 110) continue;
            const t = Math.min(1, (r - ridge) / depth);
            if (areaStyle === "field") {
              ctx.globalAlpha = on * tint;
              ctx.fillStyle = ink;
              ctx.fillRect(c * p, r * p, p, p);
              const sway = amplitude * Math.sin(c * 0.09 + shift * 2.1) + amplitude * 0.6 * Math.sin(c * 0.031 - shift);
              const density = level * Math.pow(Math.max(0, t + sway), fade) + grain * (hash(c, r, seed) - 0.5);
              if (density > bayerN(g.matrix, c, r)) {
                const dot = Math.max(1, Math.round(p * 0.7));
                ctx.globalAlpha = on;
                ctx.fillRect(c * p + (p - dot) / 2, r * p + (p - dot) / 2, dot, dot);
              }
            } else {
              const density = 0.86 - 0.72 * t;
              const lit = density > bayerN(g.matrix, c, r);
              ctx.globalAlpha = on * (lit ? 1 : 0.95 - 0.7 * t);
              ctx.fillStyle = lit ? ink : paper;
              ctx.fillRect(c * p, r * p, p, p);
            }
          }
        }
      }
    ctx.globalAlpha = 1;

    // Ridges over every area.
    lines.forEach((pts, si) => {
      const on = g.on[si] ?? 0;
      const d = linePath(pts, smooth);
      if (on <= 0.01 || !d) return;
      const ink = g.colors[si] ?? "currentColor";
      if (line === "smooth") {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = on;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.lineJoin = ctx.lineCap = "round";
        ctx.stroke(new Path2D(d));
        ctx.restore();
        return;
      }
      const px = cover(() => {
        sc.strokeStyle = "#000";
        sc.lineWidth = (p / dpr) * 1.6;
        sc.lineJoin = sc.lineCap = "round";
        sc.stroke(new Path2D(d));
      });
      ctx.globalAlpha = on;
      ctx.fillStyle = ink;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if ((px[(r * cols + c) * 4 + 3] ?? 0) > 96) ctx.fillRect(c * p, r * p, p, p);
      ctx.globalAlpha = 1;
    });
  };
  const paintKey = [area, smooth, areaStyle, line, level, fade, amplitude, grain, seed, tint, phase].join(",");
  return <DitherCartesian kind="line" pitch={pitch} paint={paint} paintKey={paintKey} {...rest} />;
}

export default DitherLineChart;
