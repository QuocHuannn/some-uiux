"use client";
/** @registry name="waterfall-chart" type="ui" title="Waterfall Chart" description="A value bridge: an opening total, increases and decreases that float from the running total, subtotals and a closing total, with dashed connectors, signed value labels, a running-total readout, a fitted or zero axis with a break mark, rows on a narrow card, and a tooltip on hover and keyboard focus." */
/* Adapted from klar-run/klar (MIT, © 2026 The Klar authors) src/components/charts/basic/Waterfall.tsx @dff08d8. */

import { useId, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { cn, focusRing, layoutScale, localRect, onPaper } from "@/lib/some-uiux/utils";
import { niceTicks } from "@/components/ui/some-uiux/chart/chart-utils";

export interface WaterfallStep {
  label: string;
  /**
   * "start": the opening total (the default for the first step; needs value). "delta" (the default after it): a signed
   * change. "subtotal" and "total": the running total so far; value is ignored.
   */
  type?: "start" | "delta" | "subtotal" | "total";
  value?: number;
  /** Unique key. Default: the label. */
  key?: string;
}

export interface WaterfallBar {
  key: string;
  label: string;
  type: "start" | "delta" | "subtotal" | "total";
  /** The level the bar starts from and ends at; totals start from 0. */
  from: number;
  to: number;
  /** The signed change; 0 for totals. */
  delta: number;
  /** The running total after this step. */
  running: number;
}

export interface WaterfallChartProps {
  steps: WaterfallStep[];
  /** Names the chart for assistive tech: "Monthly recurring revenue, October to November". */
  label: string;
  /** A value as text. Default: compact numbers (12.4k). */
  format?: (n: number) => string;
  /** Which way is good news: "down" for a cost bridge (increases turn red). "none" keeps both neutral. Default "up". */
  goodWhen?: "up" | "down" | "none";
  /** "zero" starts the axis at 0; "fit" zooms on the changes and marks the cut total bars with a break. Default "zero". */
  baseline?: "zero" | "fit";
  /** "auto" draws columns on a wide card and rows below 520 px. Default "auto". */
  orientation?: "auto" | "vertical" | "horizontal";
  /** The running total and the change since the start over the chart; it follows hover and focus. Default true. */
  readout?: boolean;
  /** The caption of the readout and the tooltip row. Default "Running total". */
  runningLabel?: string;
  /** Height of the columns drawing in px. Default 300. */
  height?: number;
  /** Shown when there are no steps. Default "No data". */
  empty?: string;
  className?: string;
}

/** Resolve steps into bars with running totals: the rows of the chart and of its table. */
export function waterfallBars(steps: WaterfallStep[]): WaterfallBar[] {
  let run = 0;
  return steps.map((s, i) => {
    const type = s.type ?? (i === 0 ? "start" : "delta");
    const key = s.key ?? s.label;
    if (type === "start") {
      run = s.value ?? 0;
      return { key, label: s.label, type, from: 0, to: run, delta: 0, running: run };
    }
    if (type === "subtotal" || type === "total") return { key, label: s.label, type, from: 0, to: run, delta: 0, running: run };
    const from = run;
    run += s.value ?? 0;
    return { key, label: s.label, type, from, to: run, delta: s.value ?? 0, running: run };
  });
}

/** Text width in px for a CSS font, on one shared canvas made on first use; null before there is a document. */
let measureCanvas: CanvasRenderingContext2D | null = null;
function textWidth(text: string, cssFont: string): number | null {
  if (typeof document === "undefined") return null;
  measureCanvas ??= document.createElement("canvas").getContext("2d");
  if (!measureCanvas) return null;
  measureCanvas.font = cssFont;
  return measureCanvas.measureText(text).width;
}

const compactFormat = (n: number) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const MINUS = "\u2212";
const GOOD = "var(--chart-3, oklch(0.66 0.14 160))";
const BAD = "var(--chart-5, oklch(0.62 0.19 20))";
const NEUTRAL_UP = "var(--chart-1, oklch(0.585 0.2 277))";
const TOTAL = "var(--chart-2, oklch(0.62 0 0))";
const FONT = 11.5;
const TIP =
  "pointer-events-none absolute left-0 top-0 z-20 w-max min-w-44 max-w-64 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/** A waterfall. One tab stop: arrow keys move between steps, each with its tooltip and the running total in the readout. */
export function WaterfallChart({
  steps,
  label,
  format = compactFormat,
  goodWhen = "up",
  baseline = "zero",
  orientation = "auto",
  readout = true,
  runningLabel = "Running total",
  height = 300,
  empty = "No data",
  className,
}: WaterfallChartProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [font, setFont] = useState("");
  const [hover, setHover] = useState<number | null>(null);
  const [focus, setFocus] = useState<number | null>(null);
  const [tab, setTab] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  // The chart is only there with steps to draw, which can come after mount.
  const drawn = steps.length > 0;
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    setFont(getComputedStyle(el).fontFamily);
    const ro = new ResizeObserver(read);
    ro.observe(el);
    const offPaper = onPaper(() => flushSync(read));
    return () => {
      ro.disconnect();
      offPaper();
    };
  }, [drawn]);

  const measure = (text: string, weight = 400) => (font ? textWidth(text, `${weight} ${FONT}px ${font}`) : null) ?? text.length * FONT * 0.56;

  const bars = useMemo(() => waterfallBars(steps), [steps]);
  const n = bars.length;
  const isTotal = (b: WaterfallBar) => b.type !== "delta";
  const signed = (v: number) => (v === 0 ? format(0) : `${v > 0 ? "+" : MINUS}${format(Math.abs(v))}`);
  const toneOf = (b: WaterfallBar) => (isTotal(b) ? "total" : goodWhen === "none" ? "neutral" : (b.delta >= 0) === (goodWhen === "up") ? "good" : "bad");
  const colorOf = (b: WaterfallBar) => ({ total: TOTAL, neutral: b.delta >= 0 ? NEUTRAL_UP : TOTAL, good: GOOD, bad: BAD })[toneOf(b)];
  const textTone = (b: WaterfallBar) => ({ total: "text-foreground", neutral: "text-foreground", good: "text-emerald-700 dark:text-emerald-400", bad: "text-red-700 dark:text-red-400" })[toneOf(b)];

  // Axis: every level a bar reaches; "fit" leaves the totals cut at the bottom (marked with a break).
  const { ticks, zoom } = useMemo(() => {
    if (!n) return { ticks: [0, 1], zoom: false };
    const floats = bars.flatMap((b) => (isTotal(b) ? [b.to] : [b.from, b.to]));
    const lo = Math.min(...floats);
    const hi = Math.max(...floats);
    const z = baseline === "fit" && lo > 0 && hi > lo;
    const count = Math.max(3, Math.min(6, Math.round(height / 60)));
    return { ticks: z ? niceTicks(lo - (hi - lo) * 0.35, hi, count) : niceTicks(Math.min(0, lo), Math.max(0, hi), count), zoom: z };
  }, [bars, n, baseline, height]);
  const d0 = ticks[0] ?? 0;
  const d1 = ticks[ticks.length - 1] ?? 1;
  const frac = (v: number) => (Math.max(d0, Math.min(d1, v)) - d0) / (d1 - d0 || 1);

  const vertical = orientation === "vertical" || (orientation === "auto" && width >= 520);
  const raw = hover ?? focus;
  const active = !hidden && raw !== null && raw < n ? raw : null;
  const [tipAt, setTipAt] = useState<number | null>(null);
  if (active !== null && active !== tipAt) setTipAt(active);
  const tipBar = tipAt !== null && tipAt < n ? bars[tipAt] : undefined;

  useLayoutEffect(() => {
    const el = root.current;
    const t = tipRef.current;
    if (active === null || !el || !t) return;
    const bar = el.querySelector(`[data-bar="${active}"]`);
    if (!bar) return;
    const r = localRect(bar, el);
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    let x: number;
    let y: number;
    if (vertical) {
      // Beside the column, on the side with room, centred on it.
      x = r.right + 8 + w <= el.clientWidth ? r.right + 8 : r.left - 8 - w;
      y = r.top + r.height / 2 - h / 2;
    } else {
      x = r.left + r.width / 2 - w / 2;
      y = el.getBoundingClientRect().top + r.top - h - 6 >= 0 ? r.top - h - 6 : r.bottom + 6;
    }
    x = Math.max(0, Math.min(el.clientWidth - w, x));
    if (vertical) y = Math.max(0, Math.min(el.clientHeight - h, y));
    setPos((p) => (p && p.x === x && p.y === y ? p : { x, y }));
  }, [active, tipBar, width, vertical]);

  const describe = (b: WaterfallBar) =>
    isTotal(b)
      ? `${b.label}: ${b.type === "start" ? "opening" : b.type} ${format(b.running)}.`
      : `${b.label}: ${b.delta === 0 ? "no change" : `${b.delta > 0 ? "up" : "down"} ${format(Math.abs(b.delta))}`}. ${runningLabel}: ${format(b.running)}.`;

  const step = (e: KeyboardEvent<HTMLElement | SVGSVGElement>, i: number, forward: string[], back: string[]) => {
    if (e.key === "Escape" && active !== null) {
      e.preventDefault();
      setHidden(true);
      return null;
    }
    const next = forward.includes(e.key) ? Math.min(n - 1, i + 1) : back.includes(e.key) ? Math.max(0, i - 1) : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (next === null) return null;
    e.preventDefault();
    setHidden(false);
    setTab(next);
    return next;
  };

  if (!n) {
    return (
      <div role="img" aria-label={`${label}: no data`} className={cn("grid min-h-32 place-items-center rounded-xl border border-dashed border-border text-[13px] text-muted-foreground", className)}>
        {empty}
      </div>
    );
  }

  const start = bars[0]!;
  const shownBar = active !== null ? bars[active]! : bars[n - 1]!;
  const change = shownBar.running - start.running;
  const tabAt = Math.min(tab, n - 1);

  // ── Columns (SVG) ────────────────────────────────────────────────────────────────────────────────────────────────
  const columns = () => {
    const padT = 22;
    const labelLines = 2;
    const padB = 10 + labelLines * 14;
    const padL = Math.ceil(Math.max(...ticks.map((t) => measure(format(t))))) + 12;
    const iw = Math.max(0, width - padL);
    const ih = height - padT - padB;
    const band = iw / n;
    const bw = Math.max(6, Math.min(56, band * 0.62));
    const bx = (i: number) => padL + band * i + (band - bw) / 2;
    const y = (v: number) => padT + ih - frac(v) * ih;
    const lines = (text: string) => {
      const room = band - 6;
      const words = text.split(" ");
      const out: string[] = [];
      let cur = "";
      for (const w of words) {
        const next = cur ? `${cur} ${w}` : w;
        if (measure(next) <= room || !cur) cur = next;
        else {
          out.push(cur);
          cur = w;
        }
      }
      if (cur) out.push(cur);
      const fit = out.slice(0, labelLines);
      if (out.length > labelLines || measure(fit[fit.length - 1]!) > room) {
        let last = fit[fit.length - 1]!;
        if (out.length > labelLines) last = `${last} ${out[labelLines]}`;
        while (last.length > 1 && measure(`${last}…`) > room) last = last.slice(0, -1);
        fit[fit.length - 1] = `${last.trimEnd()}…`;
      }
      return fit;
    };
    // The step under the pointer, read against the box around the drawing.
    const pick = (e: PointerEvent<SVGSVGElement>) => {
      const el = e.currentTarget.parentElement;
      if (!el) return null;
      const R = el.getBoundingClientRect();
      const s = layoutScale(el);
      const x = (e.clientX - R.left) / s.x - padL;
      return x < 0 ? null : Math.max(0, Math.min(n - 1, Math.floor(x / band)));
    };
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        tabIndex={0}
        aria-label={`${label}. Waterfall, ${n} steps from ${format(start.running)} to ${format(bars[n - 1]!.running)}. Arrow keys read each step; the data table follows.`}
        aria-describedby={`${uid}-live`}
        className={cn("block touch-pan-y overflow-visible rounded-md text-muted-foreground select-none", focusRing)}
        onPointerMove={(e) => {
          setHidden(false);
          setHover(pick(e));
        }}
        onPointerDown={(e) => {
          setHidden(false);
          setHover(pick(e));
        }}
        onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
        onFocus={(e) => {
          if (e.currentTarget.matches(":focus-visible")) setFocus(tabAt);
        }}
        onBlur={() => {
          setFocus(null);
          setHover(null);
        }}
        onKeyDown={(e) => {
          const next = step(e, focus ?? tabAt, ["ArrowRight", "ArrowDown"], ["ArrowLeft", "ArrowUp"]);
          if (next !== null) {
            setHover(null);
            setFocus(next);
          }
        }}
      >
        {active !== null && <rect x={padL + band * active + 2} y={padT - 18} width={Math.max(0, band - 4)} height={ih + 18 + padB - 2} rx={8} fill="currentColor" opacity={0.08} />}
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={width} y1={y(t)} y2={y(t)} stroke="currentColor" strokeOpacity={t === 0 ? 0.35 : 0.14} />
            <text x={padL - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="currentColor" className="tabular-nums">
              {format(t)}
            </text>
          </g>
        ))}
        {bars.slice(0, -1).map((b, i) => (
          <line key={`c${b.key}`} x1={bx(i) + bw} x2={bx(i + 1)} y1={y(b.running)} y2={y(b.running)} stroke="currentColor" strokeOpacity={0.55} strokeDasharray="2 3" />
        ))}
        {bars.map((b, i) => {
          const total = isTotal(b);
          const a = y(total ? (zoom ? d0 : 0) : b.from);
          const z = y(b.to);
          const top = Math.min(a, z);
          const h = Math.max(2, Math.abs(z - a));
          const up = total ? b.to >= 0 : b.delta >= 0;
          const pin = total ? format(b.to) : signed(b.delta);
          const on = active === i;
          return (
            <g key={b.key} opacity={active !== null && !on ? 0.55 : 1} className="transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none">
              <rect data-bar={i} x={bx(i)} y={top} width={bw} height={h} rx={3} fill={colorOf(b)} />
              {zoom && total && h > 24 && <path d={`M${bx(i) - 2},${top + h - 8}l${bw + 4},-6`} stroke="var(--su-chart-bg, var(--card))" strokeWidth={3.5} />}
              {(measure(pin, 600) <= band - 2 || on) && (
                <text
                  x={bx(i) + bw / 2}
                  y={up ? top - 6 : top + h + 14}
                  textAnchor="middle"
                  fontSize={FONT}
                  fontWeight={600}
                  className={cn("tabular-nums", toneOf(b) === "good" ? "fill-emerald-700 dark:fill-emerald-400" : toneOf(b) === "bad" ? "fill-red-700 dark:fill-red-400" : "fill-foreground")}
                  stroke="var(--su-chart-bg, var(--card))"
                  strokeWidth={3}
                  paintOrder="stroke"
                >
                  {pin}
                </text>
              )}
              <text x={bx(i) + bw / 2} y={height - padB + 18} textAnchor="middle" fontSize={11} fill={total ? "var(--foreground)" : "currentColor"} fontWeight={total ? 500 : 400}>
                {lines(b.label).map((l, j) => (
                  <tspan key={j} x={bx(i) + bw / 2} dy={j ? 14 : 0}>
                    {l}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  // ── Rows (HTML) ──────────────────────────────────────────────────────────────────────────────────────────────────
  const rows = () => {
    const grid = "grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)_4rem] @sm:grid-cols-[minmax(0,9rem)_minmax(0,1fr)_4.5rem] items-center gap-x-3";
    return (
      <>
        <ol
          aria-label={`${label}. Waterfall, ${n} steps; Up and Down arrows move between them.`}
          className="flex flex-col"
          onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
          onBlur={(e) => {
            if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
            setFocus(null);
            setHover(null);
          }}
        >
          {bars.map((b, i) => {
            const total = isTotal(b);
            const lo = total ? (zoom ? d0 : 0) : Math.min(b.from, b.to);
            const hi = total ? b.to : Math.max(b.from, b.to);
            const next = bars[i + 1];
            const on = active === i;
            return (
              <li key={b.key}>
                <div
                  data-row={i}
                  role="group"
                  tabIndex={tabAt === i ? 0 : -1}
                  aria-label={describe(b)}
                  className={cn(grid, "rounded-md px-2 py-1 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none", on && "bg-muted/70", focusRing)}
                  onPointerEnter={() => {
                    setHidden(false);
                    setHover(i);
                  }}
                  onFocus={(e: FocusEvent<HTMLDivElement>) => {
                    setTab(i);
                    setHidden(false);
                    setFocus(e.currentTarget.matches(":focus-visible") ? i : null);
                  }}
                  onKeyDown={(e) => {
                    const nx = step(e, i, ["ArrowDown"], ["ArrowUp"]);
                    if (nx !== null) e.currentTarget.closest("ol")?.querySelector<HTMLElement>(`[data-row="${nx}"]`)?.focus();
                  }}
                >
                  <span className={cn("truncate text-[12.5px]", total ? "font-medium text-foreground" : "text-muted-foreground")}>{b.label}</span>
                  <span aria-hidden="true" className="relative h-5">
                    {ticks.map((t) => (
                      <span key={t} className="absolute inset-y-[-4px] w-px bg-border" style={{ left: `${frac(t) * 100}%` }} />
                    ))}
                    <span data-bar={i} className="absolute inset-y-0 rounded-[3px]" style={{ left: `${frac(lo) * 100}%`, width: `max(2px, ${(frac(hi) - frac(lo)) * 100}%)`, background: colorOf(b) }} />
                    {zoom && total && <span className="absolute -inset-y-px left-2 w-[3px] -skew-x-[24deg] bg-(--su-chart-bg,var(--card))" />}
                    {next && <span className="absolute top-full h-[calc(100%+4px)] border-l border-dashed border-muted-foreground/70" style={{ left: `${frac(b.running) * 100}%` }} />}
                  </span>
                  <span aria-hidden="true" className={cn("text-right text-[12.5px] font-medium whitespace-nowrap tabular-nums", textTone(b))}>
                    {total ? format(b.to) : signed(b.delta)}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
        <div aria-hidden="true" className={cn(grid, "mt-1 px-2 text-[11px] text-muted-foreground tabular-nums")}>
          <span />
          <span className="relative h-4">
            {ticks.map((t, i) =>
              i === 0 || i === ticks.length - 1 || ticks.length <= 4 ? (
                <span key={t} className={cn("absolute whitespace-nowrap", i === 0 ? "" : i === ticks.length - 1 ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: `${frac(t) * 100}%` }}>
                  {format(t)}
                </span>
              ) : null,
            )}
          </span>
          <span />
        </div>
      </>
    );
  };

  const tipTone = tipBar ? textTone(tipBar) : "";
  return (
    <figure ref={root} data-slot="waterfall-chart" className={cn("@container relative m-0 w-full text-[13px]", className)}>
      {readout && (
        <div aria-hidden="true" className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <div className="truncate text-[12px] text-muted-foreground">{active !== null && !isTotal(shownBar) ? `${runningLabel} after ${shownBar.label}` : active !== null ? shownBar.label : runningLabel}</div>
            <div className="text-[20px] leading-7 font-semibold tracking-tight tabular-nums">{format(shownBar.running)}</div>
          </div>
          {shownBar !== start && (
            <div className="flex items-center gap-1.5 pb-1 text-[12px] text-muted-foreground">
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 font-medium tabular-nums",
                  change === 0 || goodWhen === "none" ? "bg-muted text-foreground" : (change > 0) === (goodWhen === "up") ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400" : "bg-red-500/12 text-red-700 dark:text-red-400",
                )}
              >
                {signed(change)}
                {start.running !== 0 && ` · ${change >= 0 ? "+" : MINUS}${Math.abs(Math.round((change / Math.abs(start.running)) * 1000) / 10)}%`}
              </span>
              <span className="truncate">vs {start.label}</span>
            </div>
          )}
        </div>
      )}

      <div>{width > 0 ? vertical ? columns() : rows() : <div style={{ height }} />}</div>

      <div id={`${uid}-live`} className="sr-only" aria-live="polite">
        {vertical && focus !== null && bars[focus] ? describe(bars[focus]) : ""}
      </div>

      <div ref={tipRef} aria-hidden="true" className={cn(TIP, active !== null && pos ? "opacity-100" : "opacity-0")} style={{ transform: pos ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}>
        {tipBar && (
          <>
            <div className="mb-1 flex items-center gap-2 font-medium">
              <span className="size-2 flex-none rounded-[3px]" style={{ background: colorOf(tipBar) }} />
              <span className="min-w-0 truncate">{tipBar.label}</span>
            </div>
            {isTotal(tipBar) ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">{tipBar.type === "start" ? "Opening" : tipBar.type === "subtotal" ? "Subtotal" : "Total"}</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{format(tipBar.running)}</span>
                </div>
                {tipBar.type !== "start" && (
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="min-w-0 truncate text-muted-foreground">vs {start.label}</span>
                    <span className="ml-auto pl-3 font-medium tabular-nums">{signed(tipBar.running - start.running)}</span>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Change</span>
                  <span className={cn("ml-auto pl-3 font-medium tabular-nums", tipTone)}>{signed(tipBar.delta)}</span>
                </div>
                {start.running !== 0 && (
                  <div className="mt-0.5 flex items-center gap-2">
                    <span className="min-w-0 truncate text-muted-foreground">Of {start.label}</span>
                    <span className="ml-auto pl-3 font-medium tabular-nums">
                      {tipBar.delta >= 0 ? "+" : MINUS}
                      {Math.abs(Math.round((tipBar.delta / Math.abs(start.running)) * 1000) / 10)}%
                    </span>
                  </div>
                )}
                <div className="mt-1.5 flex items-center gap-2 border-t border-border pt-1.5">
                  <span className="text-muted-foreground">Before</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{format(tipBar.from)}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="text-muted-foreground">{runningLabel}</span>
                  <span className="ml-auto pl-3 font-medium tabular-nums">{format(tipBar.running)}</span>
                </div>
              </>
            )}
          </>
        )}
      </div>

      <div className="sr-only">
        {/* A table ignores width: 1px, so sr-only on the table itself still widens the page; the wrapper collapses. */}
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Step</th>
              <th scope="col">Change</th>
              <th scope="col">{runningLabel}</th>
            </tr>
          </thead>
          <tbody>
            {bars.map((b) => (
              <tr key={b.key}>
                <th scope="row">{b.label}</th>
                <td>{isTotal(b) ? (b.type === "start" ? "Opening" : b.type === "subtotal" ? "Subtotal" : "Total") : signed(b.delta)}</td>
                <td>{format(b.running)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export default WaterfallChart;
