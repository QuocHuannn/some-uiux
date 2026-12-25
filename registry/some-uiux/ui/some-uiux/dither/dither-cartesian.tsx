"use client";
/**
 * The frame the dither bar and line charts share: Chart's scales and ticks, the y labels, dotted grid, registration
 * marks and x labels as real text, the canvas the chart paints into, the tooltip, the arrow keys, the live region, the
 * legend that toggles series, the data table for screen readers and the optional editorial card chrome. The chart
 * itself only paints cells.
 */

import { useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { compact, niceTicks, valueAt, valueDomain, type ChartDatum, type ChartSeries } from "@/components/ui/some-uiux/chart/chart-utils";
import { DITHER_STYLE, prepareCanvas, resolveColors, useBoxSize, useEased, useThemeTick, type DitherSurface } from "./dither-core";
import { PALETTE_MARK, palettePair, swatchStyle, type DitherPalette } from "./dither-palette";

export type { ChartDatum, ChartSeries } from "@/components/ui/some-uiux/chart/chart-utils";
export type { DitherPalette } from "./dither-palette";

/** A series of a dither chart: Chart's series plus the paper under its ink. */
export interface DitherChartSeries extends ChartSeries {
  /** The paper under the ink (the unlit cells). Default: from the palette, or a light mix of `color`. */
  baseColor?: string;
}

/** Where everything sits, in CSS px, with the values as eased on screen. */
export interface DitherGeometry {
  left: number;
  top: number;
  /** Plot width and height. */
  iw: number;
  ih: number;
  /** Width of one category. */
  band: number;
  /** Centre of category `i`. */
  px: (i: number) => number;
  /** The scale's lowest and highest value, as eased on screen. */
  domain: [number, number];
  /** The y of a value. */
  y: (v: number) => number;
  /** Per series (in `series` order), per category: the eased value, NaN when missing. A hidden bar series eases to 0. */
  values: number[][];
  /** Per series: 1 shown, 0 hidden, eased between. */
  on: number[];
  /** Resolved ink and paper per series, and the muted ink. */
  colors: string[];
  papers: string[];
  muted: string;
  /** The Bayer matrix size. */
  matrix: 4 | 8;
}

export interface DitherCartesianProps {
  data: ChartDatum[];
  x: string;
  series: DitherChartSeries[];
  stacked?: boolean;
  height?: number;
  domain?: [number, number];
  axes?: boolean;
  format?: (v: number) => string;
  formatX?: (x: string) => string;
  legend?: boolean;
  label?: string;
  pitch?: number;
  /** Built-in two-tone presets for light and dark; "auto" follows the accent token. Default "editorial". */
  palette?: DitherPalette;
  /** Ordered Bayer matrix dimension. Default 8. */
  matrix?: 4 | 8;
  /** Card chrome: a brand row on the left of the top line. */
  header?: ReactNode;
  /** Card chrome: a quiet uppercase line on the right of the top line. */
  eyebrow?: ReactNode;
  /** Card chrome: the display figure under the top line. */
  headline?: ReactNode;
  /** Card chrome: the left of the bottom line ("10 weeks, 3 outcomes"). */
  totalLabel?: ReactNode;
  /** Card chrome: the right of the bottom line, e.g. a link. */
  footer?: ReactNode;
  className?: string;
}

interface FrameProps extends DitherCartesianProps {
  kind: "bar" | "line";
  /** Paints the marks; `active` is the category under the pointer or the arrow keys. */
  paint: (s: DitherSurface, g: DitherGeometry, active: number | null) => void;
  /** Anything else the paint reads (fill options, an animation frame): a change redraws. */
  paintKey: string;
  /** Axis titles (line chart). */
  yLabel?: string;
  xLabel?: string;
  /** "month": x values are ISO dates, one label per month centred under its days. */
  xTicks?: "auto" | "month";
}

const M = { top: 10, bottom: 21 };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** A "+" registration mark centred on x, y. */
const Plus = ({ x, y, color }: { x: number; y: number; color: string }) => <path d={`M${x - 3.5} ${y}h7M${x} ${y - 3.5}v7`} stroke={color} strokeWidth={1.1} />;

const subscribeDark = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
};
/** Whether the page is in dark mode (the .dark class on the root). False on the server. */
const usePageDark = () => useSyncExternalStore(subscribeDark, () => document.documentElement.classList.contains("dark"), () => false);

export function DitherCartesian({
  kind,
  data,
  x,
  series,
  stacked = false,
  height = 240,
  domain,
  axes = true,
  format = compact,
  formatX = (v) => v,
  legend,
  label,
  pitch = 4,
  palette = "editorial",
  matrix = 8,
  header,
  eyebrow,
  headline,
  totalLabel,
  footer,
  yLabel,
  xLabel,
  xTicks = "auto",
  className,
  paint,
  paintKey,
}: FrameProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { w: width } = useBoxSize(box);
  const theme = useThemeTick();
  const dark = usePageDark();
  const [off, setOff] = useState<Set<string>>(() => new Set());
  const [active, setActive] = useState<number | null>(null);
  const name = label ?? `${kind === "bar" ? "Bar" : "Line"} chart`;

  const n = data.length;
  const shownKeys = series.filter((s) => !off.has(s.key)).map((s) => s.key);
  const isBar = kind === "bar";
  const stack = isBar && stacked;
  const dom = domain ?? valueDomain(data, shownKeys, { stacked: stack, zero: true }) ?? [0, 1];
  const ticks = niceTicks(dom[0], dom[1], Math.max(2, Math.round(height / 56)));
  const lo = axes ? (ticks[0] ?? 0) : dom[0];
  const hi = axes ? (ticks[ticks.length - 1] ?? 1) : dom[1] === dom[0] ? dom[0] + 1 : dom[1];
  const yTitle = axes && yLabel ? 20 : 0;
  const xTitle = axes && xLabel ? 24 : 0;
  const left = axes ? Math.max(36, Math.ceil(Math.max(...ticks.map((t) => format(t).length)) * 6.8) + 14) + yTitle : 0;
  // The right gutter keeps the registration marks and the last x label inside the box.
  const right = axes ? 8 : 0;
  const top = axes ? M.top : 2;
  const boxH = height + (axes ? M.top + M.bottom + xTitle : 2);
  const iw = Math.max(0, width - left - right);
  const ih = height;
  const band = n ? iw / n : iw;

  // Scale, visibility and values ease together: one array, [lo, hi, on..., values...].
  const target = [lo, hi, ...series.map((s) => (off.has(s.key) ? 0 : 1))];
  for (const s of series) for (const d of data) {
    const v = valueAt(d, s.key);
    target.push(v === null ? Number.NaN : isBar && off.has(s.key) ? 0 : v);
  }
  const eased = useEased(target);

  const pairs = series.map((s, i) => palettePair(i, palette, dark, s.color, s.baseColor));
  const colorKey = pairs.flat().join("|");
  const mark = PALETTE_MARK[palette];
  useLayoutEffect(() => {
    const el = canvas.current;
    const root = box.current;
    if (!el || !root || width <= 0) return;
    const [eLo = lo, eHi = hi] = eased;
    const span = eHi - eLo || 1;
    const k = series.length;
    const resolved = resolveColors(root, [...colorKey.split("|"), "var(--muted-foreground)"]);
    const g: DitherGeometry = {
      left,
      top,
      iw,
      ih,
      band,
      px: (i) => left + band * (i + 0.5),
      domain: [eLo, eHi],
      y: (v) => top + ih * (1 - (v - eLo) / span),
      on: eased.slice(2, 2 + k),
      values: series.map((_, si) => eased.slice(2 + k + si * n, 2 + k + (si + 1) * n)),
      colors: Array.from({ length: k }, (_, i) => resolved[i * 2] ?? "currentColor"),
      papers: Array.from({ length: k }, (_, i) => resolved[i * 2 + 1] ?? "transparent"),
      muted: resolved[k * 2] ?? "gray",
      matrix,
    };
    const s = prepareCanvas(el, width, boxH, pitch);
    if (s) paint(s, g, active);
    // The paint function is new every render; what it reads is in paintKey.
  }, [eased, width, boxH, pitch, theme, colorKey, active, paintKey, left, top, iw, ih, band, n, matrix]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    if (!n) return;
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - r.left - left) / (band || 1));
    setActive(Math.max(0, Math.min(n - 1, i)));
  };
  const page = Math.max(1, Math.ceil(n / 10));
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!n) return;
    const cur = active ?? -1;
    const next =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? Math.min(n - 1, cur + 1)
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? Math.max(0, cur < 0 ? n - 1 : cur - 1)
          : e.key === "PageUp"
            ? Math.min(n - 1, Math.max(0, cur) + page)
            : e.key === "PageDown"
              ? Math.max(0, (cur < 0 ? n - 1 : cur) - page)
              : e.key === "Home"
                ? 0
                : e.key === "End"
                  ? n - 1
                  : e.key === "Escape"
                    ? null
                    : undefined;
    if (next === undefined) return;
    e.preventDefault();
    setActive(next);
  };

  const labelAt = (i: number) => formatX(String(data[i]?.[x] ?? ""));
  const tipRows = active === null ? [] : series.flatMap((s, i) => (off.has(s.key) ? [] : [{ s, i, v: valueAt(data[active] ?? {}, s.key) }]));
  const total = stack && tipRows.length > 1 ? tipRows.reduce((a, r) => a + (r.v ?? 0), 0) : null;
  const showLegend = legend ?? series.length > 1;
  // Fewer x labels when they would collide: every nth from the first.
  const everyX = n <= 1 || !iw ? 1 : Math.max(1, Math.ceil(n / Math.max(1, Math.floor(iw / 40))));
  const tipX = active === null ? 0 : left + band * (active + 0.5);
  const flip = tipX > width / 2;

  // Month ticks: one label per month, centred under the days it has in the data.
  const months = useMemo(() => {
    if (xTicks !== "month") return [];
    const out: { label: string; from: number; to: number }[] = [];
    data.forEach((d, i) => {
      const t = new Date(String(d[x] ?? ""));
      if (Number.isNaN(t.getTime())) return;
      const name = MONTHS[t.getUTCMonth()] ?? "";
      const last = out[out.length - 1];
      if (last && last.label === name) last.to = i;
      else out.push({ label: name, from: i, to: i });
    });
    return out;
  }, [xTicks, data, x]);
  const shortMonths = months.length > 0 && iw / months.length < 64;

  let tip: ReactNode = null;
  if (active !== null) {
    tip = (
      <div
        key={active}
        aria-hidden="true"
        className={cn("su-dither-tip pointer-events-none absolute z-10 min-w-36 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md", axes ? "top-1" : "-top-1.5")}
        style={{ left: tipX, transform: axes ? `translateX(${flip ? "calc(-100% - 12px)" : "12px"})` : `translate(${flip ? "calc(-100% - 12px)" : "12px"}, -100%)` }}
      >
        <div className="mb-1.5 font-medium">{labelAt(active)}</div>
        <ul className="flex flex-col gap-1">
          {tipRows.map((r) => (
            <li key={r.s.key} className="flex items-center gap-2">
              <span className="size-2.5 flex-none rounded-[2px]" style={swatchStyle(pairs[r.i] ?? ["currentColor", "transparent"])} />
              <span className="text-muted-foreground">{r.s.label}</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">{r.v === null ? "-" : format(r.v)}</span>
            </li>
          ))}
          {total !== null && (
            <li className="mt-0.5 flex items-center gap-2 border-t border-border pt-1.5">
              <span className="text-muted-foreground">Total</span>
              <span className="ml-auto pl-3 font-medium tabular-nums">{format(total)}</span>
            </li>
          )}
        </ul>
      </div>
    );
  }

  const [eLo = lo, eHi = hi] = eased;
  const yOf = (v: number) => top + ih * (1 - (v - eLo) / (eHi - eLo || 1));
  const plotR = left + iw;

  const chart = (
    <div className="flex min-w-0 flex-col gap-4">
      <style>{DITHER_STYLE}</style>
      <div
        ref={box}
        role="img"
        tabIndex={0}
        aria-label={`${name}. ${isBar ? "Bar" : "Line"} chart, ${n} ${n === 1 ? "point" : "points"}. Arrow keys read each point; the data table follows.`}
        aria-describedby={`${id}-live`}
        className={cn("relative w-full rounded-md text-muted-foreground", focusRing)}
        style={{ height: boxH }}
        onPointerMove={pick}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
      >
        {width > 0 && (
          <svg aria-hidden="true" width={width} height={boxH} className="absolute inset-0 block overflow-visible">
            {(axes ? ticks : [lo]).map((t) => (
              <g key={t}>
                <line x1={left} x2={plotR} y1={yOf(t)} y2={yOf(t)} stroke="currentColor" strokeOpacity={axes ? 0.55 : 0.35} strokeWidth={1.2} strokeLinecap="round" strokeDasharray="0 4" />
                {axes && (
                  <text x={left - 10} y={yOf(t) + 0.6} dy="0.32em" textAnchor="end" fontSize={11.5} fill="currentColor" className="tabular-nums">
                    {format(t)}
                  </text>
                )}
              </g>
            ))}
            {axes && (
              <g>
                <Plus x={left} y={top} color={mark} />
                <Plus x={plotR} y={top} color={mark} />
                <Plus x={left} y={top + ih} color={mark} />
                <Plus x={plotR} y={top + ih} color={mark} />
              </g>
            )}
            {axes && yLabel && (
              <text transform={`translate(${8} ${top + ih / 2}) rotate(-90)`} textAnchor="middle" dy="0.32em" fontSize={11.5} fill="currentColor">
                {yLabel}
              </text>
            )}
            {axes && xLabel && (
              <text x={left + iw / 2} y={top + ih + 21 + 24} textAnchor="middle" fontSize={11.5} fill="currentColor">
                {xLabel}
              </text>
            )}
            {axes &&
              (xTicks === "month"
                ? months.map((m) => (
                    <text key={`${m.label}-${m.from}`} x={left + band * ((m.from + m.to + 1) / 2)} y={top + ih + 21} textAnchor="middle" fontSize={11.5} fill="currentColor">
                      {shortMonths ? m.label.slice(0, 3) : m.label}
                    </text>
                  ))
                : data.map((d, i) =>
                    i % everyX === 0 ? (
                      <text key={i} x={left + band * (i + 0.5)} y={top + ih + 21} textAnchor="middle" fontSize={11.5} fill="currentColor">
                        {formatX(String(d[x] ?? ""))}
                      </text>
                    ) : null,
                  ))}
          </svg>
        )}
        {active !== null && !isBar && <div aria-hidden="true" className="absolute w-px border-l border-dashed border-current opacity-50" style={{ left: tipX, top, height: ih }} />}
        <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 block" />
        {active !== null &&
          !isBar &&
          tipRows.map((r) =>
            r.v === null ? null : (
              <span
                key={r.s.key}
                aria-hidden="true"
                className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card shadow-xs"
                style={{ left: tipX, top: yOf(r.v), background: pairs[r.i]?.[0] }}
              />
            ),
          )}
        {tip}
      </div>

      <div id={`${id}-live`} className="sr-only" aria-live="polite">
        {active !== null && `${labelAt(active)}: ${tipRows.map((r) => `${r.s.label} ${r.v === null ? "no value" : format(r.v)}`).join(", ")}`}
      </div>

      {showLegend && (
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]" aria-label="Series">
          {series.map((s, i) => {
            const on = !off.has(s.key);
            return (
              <li key={s.key}>
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={on && shownKeys.length === 1}
                  onClick={() =>
                    setOff((p) => {
                      const nx = new Set(p);
                      if (on) nx.add(s.key);
                      else nx.delete(s.key);
                      return nx;
                    })
                  }
                  className={cn("inline-flex items-center gap-2 rounded-md px-1 py-0.5 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", on ? "text-foreground" : "text-muted-foreground line-through", "enabled:hover:bg-muted", focusRing)}
                >
                  <span className="size-[15px] flex-none rounded-[3px]" style={{ ...swatchStyle(pairs[i] ?? ["currentColor", "transparent"]), opacity: on ? 1 : 0.35 }} />
                  {s.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="sr-only">
        <table>
          <caption>{name}</caption>
          <thead>
            <tr>
              <th scope="col">{xLabel ?? x}</th>
              {series.map((s) => (
                <th key={s.key} scope="col">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i}>
                <th scope="row">{formatX(String(d[x] ?? ""))}</th>
                {series.map((s) => {
                  const v = valueAt(d, s.key);
                  return <td key={s.key}>{v === null ? "" : format(v)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  if (!(header || eyebrow || headline || totalLabel || footer)) return <figure className={cn("min-w-0", className)}>{chart}</figure>;
  return (
    <figure className={cn("min-w-0 rounded-2xl border bg-card p-6 text-card-foreground shadow-xs sm:p-7", className)}>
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
          <span className="text-foreground">{totalLabel}</span>
          {footer}
        </div>
      )}
    </figure>
  );
}
