"use client";
/**
 * A pie (or donut) whose wedges are two-tone ordered Bayer halftone cells: each wedge fills with its base colour and
 * lights its ink colour more densely towards the rim along its bisector. An optional dotted dial with four cardinal
 * ticks frames it, a legend pairs every slice with a matching dithered swatch, value and share, and optional card
 * chrome (brand row, eyebrow, headline, total and footer) turns it into an editorial milestone card.
 */

import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { DITHER_STYLE, prepareCanvas, resolveColors, useBoxSize, useEased, useThemeTick } from "../dither/dither-core";

export interface DitherPieSlice {
  key: string;
  label: string;
  value: number | null | undefined;
  /** The ink of the wedge's halftone. Default: from the palette. */
  color?: string;
  /** The paper under the ink. Default: from the palette (or a light mix of `color`). */
  baseColor?: string;
}

export type DitherPiePalette = "editorial" | "cobalt" | "auto";

export interface DitherPieChartProps {
  /** One slice each. Zero and missing values are left out. */
  data: DitherPieSlice[];
  /** Full wedges from the centre, or a ring with a live centre readout. Default "pie". */
  variant?: "pie" | "donut";
  /** Built-in two-tone presets for light and dark; "auto" follows the accent token. Default "editorial". */
  palette?: DitherPiePalette;
  /** The dotted outer track and the four cardinal ticks. Default true. */
  dial?: boolean;
  /** The widest the figure gets, in px. Default 268. */
  size?: number;
  /** Ring share of the radius in donut mode (0.18 to 0.65). Default 0.42. */
  thickness?: number;
  /** Ordered Bayer matrix dimension. Default 8 (64 density steps). */
  matrix?: 4 | 8;
  /** Card chrome: a brand row on the left of the top line. */
  header?: ReactNode;
  /** Card chrome: a quiet uppercase line on the right of the top line. */
  eyebrow?: ReactNode;
  /** Card chrome: the display figure under the top line. */
  headline?: ReactNode;
  /** Card chrome: the word after the total in the bottom line ("total"). */
  totalLabel?: ReactNode;
  /** Card chrome: the right of the bottom line, e.g. a link. */
  footer?: ReactNode;
  /** Small text over the total in donut mode. Default "Total". */
  centerLabel?: ReactNode;
  /** The value format of the legend, centre and data table. Default integer with the locale's grouping. */
  format?: (v: number) => string;
  /** The highlighted slice, controlled. null for none. */
  activeIndex?: number | null;
  onActiveChange?: (index: number | null) => void;
  /** Names the chart for screen readers and the data table caption. */
  label?: string;
  /** Cell size in CSS px, a whole number of device pixels. Default 4. */
  pitch?: number;
  className?: string;
}

const TAU = Math.PI * 2;
const intFormat = (v: number) => Math.round(v).toLocaleString();

/** The Bayer matrix of size n (4 or 8) as thresholds 0..1, row-major. */
function bayer(n: 4 | 8): number[] {
  let m = [[0]];
  while (m.length < n) {
    const s = m.length;
    const next: number[][] = Array.from({ length: s * 2 }, () => Array<number>(s * 2).fill(0));
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        const v = (m[y]?.[x] ?? 0) * 4;
        next[y]![x] = v;
        next[y]![x + s] = v + 2;
        next[y + s]![x] = v + 3;
        next[y + s]![x + s] = v + 1;
      }
    m = next;
  }
  return m.flat().map((v) => (v + 0.5) / (n * n));
}
const BAYER = { 4: bayer(4), 8: bayer(8) } as const;

/** Ink and paper per slice for light and dark. */
const PALETTES: Record<Exclude<DitherPiePalette, "auto">, { light: [string, string][]; dark: [string, string][] }> = {
  editorial: {
    light: [
      ["oklch(0.64 0.19 42)", "oklch(0.8 0.12 52)"],
      ["oklch(0.27 0.02 50)", "oklch(0.58 0.03 60)"],
      ["oklch(0.6 0.09 58)", "oklch(0.9 0.04 75)"],
      ["oklch(0.5 0.12 30)", "oklch(0.83 0.06 40)"],
      ["oklch(0.42 0.05 80)", "oklch(0.78 0.05 85)"],
      ["oklch(0.72 0.13 70)", "oklch(0.93 0.05 80)"],
    ],
    dark: [
      ["oklch(0.62 0.18 42)", "oklch(0.8 0.13 55)"],
      ["oklch(0.36 0.02 50)", "oklch(0.6 0.03 60)"],
      ["oklch(0.62 0.08 58)", "oklch(0.88 0.05 75)"],
      ["oklch(0.55 0.13 30)", "oklch(0.8 0.07 40)"],
      ["oklch(0.48 0.05 80)", "oklch(0.76 0.05 85)"],
      ["oklch(0.7 0.13 70)", "oklch(0.9 0.05 80)"],
    ],
  },
  cobalt: {
    light: [
      ["oklch(0.48 0.2 262)", "oklch(0.74 0.11 255)"],
      ["oklch(0.26 0.04 265)", "oklch(0.56 0.04 260)"],
      ["oklch(0.62 0.1 235)", "oklch(0.9 0.04 235)"],
      ["oklch(0.55 0.15 285)", "oklch(0.84 0.06 285)"],
      ["oklch(0.42 0.06 220)", "oklch(0.78 0.04 220)"],
      ["oklch(0.7 0.12 250)", "oklch(0.93 0.03 250)"],
    ],
    dark: [
      ["oklch(0.56 0.2 262)", "oklch(0.78 0.11 255)"],
      ["oklch(0.36 0.04 265)", "oklch(0.6 0.04 260)"],
      ["oklch(0.64 0.1 235)", "oklch(0.88 0.04 235)"],
      ["oklch(0.6 0.15 285)", "oklch(0.82 0.06 285)"],
      ["oklch(0.48 0.06 220)", "oklch(0.76 0.04 220)"],
      ["oklch(0.7 0.12 250)", "oklch(0.9 0.03 250)"],
    ],
  },
};
const ACCENT = "var(--su-accent, var(--primary, oklch(0.585 0.2 277)))";
const AUTO: [string, string][] = [
  [ACCENT, `color-mix(in oklab, ${ACCENT} 45%, var(--card, white))`],
  [`color-mix(in oklab, ${ACCENT} 35%, var(--foreground, black))`, `color-mix(in oklab, ${ACCENT} 25%, var(--muted-foreground, gray))`],
  [`color-mix(in oklab, ${ACCENT} 55%, var(--muted-foreground, gray))`, `color-mix(in oklab, ${ACCENT} 15%, var(--card, white))`],
  [`color-mix(in oklab, ${ACCENT} 70%, var(--foreground, black))`, `color-mix(in oklab, ${ACCENT} 30%, var(--card, white))`],
];
/** The dial and tick colour per palette. */
const TICK: Record<DitherPiePalette, string> = { editorial: "oklch(0.64 0.17 42)", cobalt: "oklch(0.55 0.19 262)", auto: ACCENT };


function pairOf(d: DitherPieSlice, i: number, palette: DitherPiePalette, dark: boolean): [string, string] {
  const set = palette === "auto" ? AUTO : PALETTES[palette][dark ? "dark" : "light"];
  const p = set[i % set.length] ?? AUTO[0]!;
  const ink = d.color ?? p[0];
  return [ink, d.baseColor ?? (d.color ? `color-mix(in oklab, ${d.color} 40%, var(--card, white))` : p[1])];
}

const subscribeDark = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
};
/** Whether the page is in dark mode (the .dark class on the root). False on the server. */
const usePageDark = () => useSyncExternalStore(subscribeDark, () => document.documentElement.classList.contains("dark"), () => false);

/** The pop-out offset of the active wedge, in px. */
const POP = 7;

export function DitherPieChart({
  data,
  variant = "pie",
  palette = "editorial",
  dial = true,
  size = 268,
  thickness = 0.42,
  matrix = 8,
  header,
  eyebrow,
  headline,
  totalLabel,
  footer,
  centerLabel = "Total",
  format = intFormat,
  activeIndex,
  onActiveChange,
  label = "Pie chart",
  pitch = 4,
  className,
}: DitherPieChartProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { w } = useBoxSize(figure);
  const theme = useThemeTick();
  const [own, setOwn] = useState<number | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const active = activeIndex !== undefined ? activeIndex : own;
  const setActive = (i: number | null) => {
    if (i === active) return;
    if (activeIndex === undefined) setOwn(i);
    onActiveChange?.(i);
  };
  const dark = usePageDark();

  // The dial needs room around the figure: the ring sits 12px outside, the ticks 18px.
  const pad = dial ? 22 : POP + 2;
  const D = Math.max(0, Math.min(size, w || size));
  const R = Math.max(0, D / 2 - pad);
  const donut = variant === "donut";
  const thick = Math.min(0.65, Math.max(0.18, thickness));
  const inner = donut ? R * (1 - thick) : 0;

  const values = data.map((d) => (typeof d.value === "number" && Number.isFinite(d.value) && d.value > 0 ? d.value : 0));
  const total = values.reduce((a, b) => a + b, 0);
  const eased = useEased(values);
  const pairs = data.map((d, i) => pairOf(d, i, palette, dark));
  const colorKey = pairs.flat().join("|");
  const ring = data.map((_, i) => i).filter((i) => (values[i] ?? 0) > 0);

  useLayoutEffect(() => {
    const el = canvas.current;
    const host = root.current;
    if (!el || !host || D <= 0 || R <= 0) return;
    const s = prepareCanvas(el, D, D, pitch);
    if (!s) return;
    const flat = resolveColors(host, colorKey.split("|"));
    const sum = eased.reduce((a, b) => a + Math.max(0, b), 0);
    if (sum <= 0) return;
    // Where each slice starts and ends, as a turn from 12 o'clock, clockwise.
    let acc = 0;
    const spans = eased.map((v) => {
      const a = acc;
      acc += Math.max(0, v) / sum;
      return [a, acc] as const;
    });
    const many = spans.filter(([a, b]) => b - a > 0).length > 1;
    const { ctx, p, dpr } = s;
    const n = matrix;
    const thresholds = BAYER[matrix];
    const cells = Math.ceil(s.W / p);
    const c0 = D / 2;
    // The divider half-width between wedges, in px.
    const gap = Math.max(1, (p / dpr) * 0.45);
    for (let i = 0; i < spans.length; i++) {
      const [a, b] = spans[i]!;
      if (b - a <= 0) continue;
      const mid = ((a + b) / 2) * TAU;
      const ux = Math.sin(mid);
      const uy = -Math.cos(mid);
      const off = active === i ? POP : 0;
      const ox = c0 + ux * off;
      const oy = c0 + uy * off;
      const ink = flat[i * 2] ?? "currentColor";
      const paper = flat[i * 2 + 1] ?? "transparent";
      ctx.globalAlpha = active === null || active === i ? 1 : 0.35;
      for (let r = 0; r < cells; r++) {
        const yc = ((r + 0.5) * p) / dpr;
        const dy = yc - oy;
        for (let c = 0; c < cells; c++) {
          const xc = ((c + 0.5) * p) / dpr;
          const dx = xc - ox;
          const dist = Math.hypot(dx, dy);
          if (dist > R || dist < inner) continue;
          const turn = ((Math.atan2(dx, -dy) + TAU) % TAU) / TAU;
          if (turn < a || turn >= b) continue;
          // Leave a transparent divider along both radial edges.
          if (many) {
            const ea = Math.abs(Math.sin((turn - a) * TAU)) * dist;
            const eb = Math.abs(Math.sin((b - turn) * TAU)) * dist;
            if ((turn - a < 0.25 && ea < gap) || (b - turn < 0.25 && eb < gap)) continue;
          }
          // Ink grows denser along the bisector, from the centre to the rim, and a touch across it.
          const along = (dx * ux + dy * uy) / R;
          const across = (dx * uy - dy * ux) / R;
          const density = Math.max(0.08, Math.min(0.96, 0.22 + 0.62 * along + 0.1 * across));
          const th = thresholds[(r % n) * n + (c % n)] ?? 0.5;
          ctx.fillStyle = density > th ? ink : paper;
          ctx.fillRect(c * p, r * p, p, p);
        }
      }
    }
    ctx.globalAlpha = 1;
  }, [eased, D, R, inner, pitch, matrix, theme, colorKey, active]);

  const turnAt = (x: number, y: number) => {
    const dx = x - D / 2;
    const dy = y - D / 2;
    const dist = Math.hypot(dx, dy);
    if (dist > R + POP || dist < inner || total <= 0) return null;
    const turn = ((Math.atan2(dx, -dy) + TAU) % TAU) / TAU;
    let acc = 0;
    const i = values.findIndex((v) => turn < (acc += v / total));
    return i < 0 ? null : i;
  };
  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - b.left;
    const y = e.clientY - b.top;
    const i = turnAt(x, y);
    setActive(i);
    setTip(i === null ? null : { x, y });
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!ring.length) return;
    const at = active === null ? -1 : ring.indexOf(active);
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? ring[(at + 1) % ring.length]
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? ring[at <= 0 ? ring.length - 1 : at - 1]
          : e.key === "Home"
            ? ring[0]
            : e.key === "End"
              ? ring[ring.length - 1]
              : e.key === "Escape"
                ? null
                : undefined;
    if (next === undefined) return;
    e.preventDefault();
    setTip(null);
    setActive(next ?? null);
  };

  const share = (v: number) => (total > 0 ? `${Math.round((v / total) * 100)}%` : "0%");
  const cur = active === null ? null : data[active];
  const curV = active === null ? 0 : (values[active] ?? 0);
  const swatch = (i: number) => {
    const [ink, paper] = pairs[i] ?? AUTO[0]!;
    return { background: `repeating-conic-gradient(${ink} 0 25%, ${paper} 0 50%) 0 0 / 4px 4px` };
  };
  const chrome = header || eyebrow || headline || totalLabel || footer;
  const tick = TICK[palette];

  const chart = (
    <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-10 gap-y-6">
      <style>{DITHER_STYLE}</style>
      <div ref={figure} className="w-full min-w-0 flex-1 basis-[220px]" style={{ maxWidth: size }}>
        <div
          role="img"
          tabIndex={0}
          aria-label={`${label}. ${donut ? "Donut" : "Pie"} chart, ${ring.length} slices, total ${format(total)}. Arrow keys read each slice; the data table follows.`}
          aria-describedby={`${id}-live`}
          className={cn("relative mx-auto rounded-full", focusRing)}
          style={{ width: D, height: D }}
          onPointerMove={pick}
          onPointerLeave={() => {
            setActive(null);
            setTip(null);
          }}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
        >
          {dial && D > 0 && (
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0" width={D} height={D} viewBox={`0 0 ${D} ${D}`}>
              <circle cx={D / 2} cy={D / 2} r={R + 12} fill="none" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" strokeDasharray="0 5" className="text-muted-foreground/60" />
              {[0, 1, 2, 3].map((k) => {
                const a = (k * Math.PI) / 2;
                const x = D / 2 + Math.sin(a) * (R + 18.5);
                const y = D / 2 - Math.cos(a) * (R + 18.5);
                return <path key={k} d={`M${x - 3.5} ${y}h7M${x} ${y - 3.5}v7`} stroke={tick} strokeWidth={1.1} />;
              })}
            </svg>
          )}
          <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 block" />
          {donut && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-content-center text-center">
              <span className="text-[12.5px] text-muted-foreground">{cur ? cur.label : centerLabel}</span>
              <span className="text-[24px] font-semibold leading-tight tracking-tight text-foreground tabular-nums">{format(cur ? curV : total)}</span>
            </div>
          )}
          {tip && cur && (
            <div
              aria-hidden="true"
              className="su-dither-tip pointer-events-none absolute z-10 whitespace-nowrap rounded-md border bg-popover px-2 py-1 text-[12px] text-popover-foreground shadow-md"
              style={{ left: Math.min(tip.x + 12, D - 40), top: tip.y + 12 }}
            >
              <span className="text-muted-foreground">{cur.label}</span> <span className="font-medium tabular-nums">{format(curV)}</span> <span className="text-muted-foreground tabular-nums">{share(curV)}</span>
            </div>
          )}
        </div>
      </div>

      <div id={`${id}-live`} className="sr-only" aria-live="polite">
        {cur && `${cur.label}: ${format(curV)}, ${share(curV)}`}
      </div>

      <ul aria-label="Slices" className="flex min-w-0 flex-1 basis-56 flex-col sm:max-w-[260px]">
        {data.map((d, i) => {
          const v = values[i] ?? 0;
          return (
            <li key={d.key} className="border-b border-border/70 last:border-b-0">
              <button
                type="button"
                aria-pressed={active === i}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                onClick={() => setActive(i)}
                className={cn(
                  "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-0.5 rounded-md px-1 py-2.5 text-left transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)",
                  active !== null && active !== i && "opacity-45",
                  focusRing,
                )}
              >
                <span aria-hidden="true" className="size-[15px] rounded-[3px] [image-rendering:pixelated]" style={swatch(i)} />
                <span className="col-span-2 truncate text-[13.5px] text-foreground">{d.label}</span>
                <span className="col-span-2 col-start-1 text-[22px] font-semibold leading-tight tracking-tight text-foreground tabular-nums">{format(v)}</span>
                <span className="self-end text-right text-[13px] text-muted-foreground tabular-nums">{share(v)}</span>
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
    </div>
  );

  if (!chrome) {
    return (
      <figure ref={root} className={cn("min-w-0", className)}>
        {chart}
      </figure>
    );
  }
  return (
    <figure ref={root} className={cn("min-w-0 rounded-2xl border bg-card p-6 text-card-foreground shadow-xs sm:p-7", className)}>
      {(header || eyebrow) && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex min-w-0 items-center gap-2 text-[14.5px] font-semibold">{header}</div>
          {eyebrow && <div className="text-[11.5px] font-medium tracking-[0.14em] text-muted-foreground uppercase">{eyebrow}</div>}
        </div>
      )}
      {headline && <div className="mt-5">{headline}</div>}
      <div className="mt-6 border-t pt-6">{chart}</div>
      {(totalLabel || footer) && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t pt-5 text-[13.5px]">
          <span className="text-foreground tabular-nums">{totalLabel ? <>{format(total)} {totalLabel}</> : null}</span>
          {footer}
        </div>
      )}
    </figure>
  );
}

export default DitherPieChart;
