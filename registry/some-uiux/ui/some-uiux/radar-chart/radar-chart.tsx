"use client";
/** @registry name="radar-chart" type="ui" title="Radar Chart" description="Several profiles over the same axes as polygons on a shared scale: ring gridlines with their values, axis labels that wrap and anchor by side, a dot per value, legend buttons to hide or emphasise a series, arrow keys or hover to read one axis across every series (controllable, to sync another view), and a screen-reader table. Shapes unfold from the centre on first view and morph on a gently bouncing spring when a profile is swapped, its values change or the scale moves." */
/* Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/diagrammatic/src/react/charts/radar.tsx @ec26e44. */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { cn, focusRing, layoutScale, onPaper } from "@/lib/some-uiux/utils";
import { niceTicks, SERIES_COLORS } from "@/components/ui/some-uiux/chart/chart-utils";
import { REVEAL_SPRING, playSpring } from "@/components/ui/some-uiux/chart/chart-parts";

export interface RadarAxis {
  key: string;
  /** Around the chart, in the tooltip and the table. */
  label: string;
}

export interface RadarSeries {
  key: string;
  /** In the legend, the tooltip and the table. */
  label: string;
  /** One value per axis, in axis order. null is no value: the polygon passes through the centre there. */
  values: (number | null)[];
  /** Any CSS colour. Default: the chart palette in order. */
  color?: string;
  /** Draw the outline dashed and leave it unfilled: a target, a baseline, last quarter. */
  dashed?: boolean;
}

export interface RadarChartProps {
  axes: RadarAxis[];
  series: RadarSeries[];
  /** Names the chart for assistive tech and captions its table: "Eval scores by capability, three models". */
  label: string;
  /** The value at the outer ring. Default: a round number at or above the largest value. */
  max?: number;
  /** The value at the centre. Default 0. */
  min?: number;
  /** Number of rings. Default 4. */
  levels?: number;
  /** A value as text on the rings, in the tooltip and the table. Default: up to one decimal. */
  format?: (n: number) => string;
  /** Fill the polygons. Default true (dashed series are never filled). */
  fill?: boolean;
  /** Series buttons under the chart that hide a series on click and emphasise it on hover. Default true with two or more series. */
  legend?: boolean;
  /** Height of the drawing in px; it is never wider than the card. Default 320. */
  height?: number;
  /** Shown when there is no axis or no series. Default "No data". */
  empty?: string;
  /** Controlled axis being read (its key), or null for none. Hover and arrow keys report through onActiveAxisChange. */
  activeAxis?: string | null;
  /** The axis being read changed: hover, arrow keys, Escape or leaving the chart. */
  onActiveAxisChange?: (key: string | null) => void;
  className?: string;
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

/** A profile swap: a gentle bounce, so the new shape settles into place. */
const SWAP = { stiffness: 190, damping: 17, rest: 0.001 };
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const defaultFormat = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(n);
const FONT = 12;
const LINE = 15;
const GAP = 10;
const TIP =
  "pointer-events-none absolute left-0 top-0 z-20 w-max min-w-40 max-w-64 rounded-xl border border-border bg-popover px-3 py-2 text-[12.5px] text-popover-foreground shadow-md transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none";

/** A radar chart. One tab stop: Left and Right (or Up and Down) walk the axes clockwise, each read across every series. */
export function RadarChart({
  axes,
  series,
  label,
  max: maxProp,
  min = 0,
  levels = 4,
  format = defaultFormat,
  fill = true,
  legend,
  height = 320,
  empty = "No data",
  activeAxis,
  onActiveAxisChange,
  className,
}: RadarChartProps) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  // First view: watched from when the chart has something to draw (the empty state has no figure to observe).
  const [seen, setSeen] = useState(false);
  const drawable = axes.length > 0 && series.length > 0;
  useEffect(() => {
    const el = root.current;
    if (!el || seen || !drawable) return;
    if (typeof IntersectionObserver === "undefined") {
      const f = requestAnimationFrame(() => setSeen(true));
      return () => cancelAnimationFrame(f);
    }
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setSeen(true), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, [seen, drawable]);
  const tipRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [font, setFont] = useState("");
  const [hiddenKeys, setHiddenKeys] = useState<Set<string>>(() => new Set());
  const [emph, setEmph] = useState<string | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [keyed, setKeyed] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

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
  }, [drawable]); // The empty state has no figure: measure again when the chart comes back.

  const measure = (text: string) => (font ? textWidth(text, `400 ${FONT}px ${font}`) : null) ?? text.length * FONT * 0.56;

  const n = axes.length;
  const colorOf = (s: RadarSeries, i: number) => s.color ?? SERIES_COLORS[i % SERIES_COLORS.length]!;
  // Hidden keys count only while they name a current series, and never hide every series (the data may change under them).
  const off = useMemo(() => {
    const live = new Set([...hiddenKeys].filter((k) => series.some((s) => s.key === k)));
    return series.some((s) => !live.has(s.key)) ? live : new Set<string>();
  }, [hiddenKeys, series]);
  const shown = series.filter((s) => !off.has(s.key));
  const showLegend = legend ?? series.length > 1;

  const ticks = useMemo(() => {
    const all = series.flatMap((s) => s.values).filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    const hi = maxProp ?? (all.length ? Math.max(...all) : 1);
    if (maxProp !== undefined) return Array.from({ length: levels + 1 }, (_, i) => min + ((maxProp - min) * i) / levels);
    const t = niceTicks(min, hi, levels);
    return t.length > 1 ? t : [min, hi];
  }, [series, maxProp, min, levels]);
  const lo = ticks[0] ?? min;
  const hi = ticks[ticks.length - 1] ?? 1;

  // Every shape is drawn from per-axis shares of the radius, keyed by its position in `series`: replacing the series at
  // a position, changing its values or the scale morphs the shape from where it is drawn on a gently bouncing spring.
  // The first time the chart is seen, every shape unfolds from the centre. Reduced motion: shapes land at once.
  const shares = useMemo(
    () => series.map((s) => axes.map((_, i) => {
      const v = s.values[i];
      return typeof v === "number" && Number.isFinite(v) ? clamp01((v - lo) / (hi - lo || 1)) : 0;
    })),
    [series, axes, lo, hi],
  );
  // A morph starts when the drawn values change, not when the parent passes a new array with the same values.
  const shareKey = shares.map((row) => row.join()).join("|");
  const [morph, setMorph] = useState<{ from: number[][]; to: number[][]; t: number }>(() => ({ from: [], to: [], t: 1 }));
  const drawnShares = useRef<number[][]>([]);
  const unfolded = useRef(false);
  useEffect(() => {
    if (!seen) return;
    const first = !unfolded.current;
    unfolded.current = true;
    const from = shares.map((row, si) => row.map((_, i) => (first ? 0 : (drawnShares.current[si]?.[i] ?? 0))));
    return playSpring(
      (t) => {
        drawnShares.current = shares.map((row, si) => row.map((b, i) => from[si]![i]! + (b - from[si]![i]!) * t));
        setMorph({ from, to: shares, t });
      },
      first ? REVEAL_SPRING : SWAP,
    );
  }, [shareKey, seen]); // eslint-disable-line react-hooks/exhaustive-deps
  const shareAt = (si: number, i: number) => {
    const a = morph.from[si]?.[i] ?? 0;
    const b = morph.to[si]?.[i] ?? 0;
    // The bounce may overshoot past the target, never through the centre.
    return Math.max(0, a + (b - a) * morph.t);
  };

  /** Each axis label in up to two lines that fit the room beside the chart. */
  const geometry = useMemo(() => {
    if (!width || !n) return null;
    const side = Math.max(56, Math.min(140, width * 0.24));
    const wrap = (text: string): string[] => {
      if (measure(text) <= side) return [text];
      const words = text.split(" ");
      let a = "";
      let i = 0;
      while (i < words.length && measure(`${a ? `${a} ` : ""}${words[i]}`) <= side) a = `${a ? `${a} ` : ""}${words[i++]}`;
      if (!a) a = words[i++] ?? "";
      let b = words.slice(i).join(" ");
      if (b && measure(b) > side) {
        while (b.length > 1 && measure(`${b}…`) > side) b = b.slice(0, -1);
        b = `${b.trimEnd()}…`;
      }
      return b ? [a, b] : [a];
    };
    const lines = axes.map((a) => wrap(a.label));
    const widest = Math.max(0, ...lines.flat().map(measure));
    const tall = Math.max(1, ...lines.map((l) => l.length)) * LINE;
    const r = Math.max(24, Math.min((width - 2 * (Math.min(widest, side) + GAP)) / 2, (height - 2 * (tall + GAP)) / 2));
    // When the width binds (a phone), the drawing is only as tall as the radius needs.
    const h = Math.min(height, Math.ceil(2 * (r + tall + GAP) + 4));
    const cx = width / 2;
    const cy = h / 2;
    const angle = (i: number) => (i / n) * Math.PI * 2 - Math.PI / 2;
    return { r, h, cx, cy, lines, angle };
  }, [width, height, axes, n, font]); // eslint-disable-line react-hooks/exhaustive-deps

  const point = (i: number, v: number | null) => {
    if (!geometry) return { x: 0, y: 0 };
    const t = v === null || !Number.isFinite(v) ? 0 : Math.max(0, Math.min(1, (v - lo) / (hi - lo || 1)));
    const a = geometry.angle(i);
    return { x: geometry.cx + Math.cos(a) * t * geometry.r, y: geometry.cy + Math.sin(a) * t * geometry.r };
  };
  const ring = (t: number) => {
    if (!geometry) return "";
    return `${axes.map((_, i) => {
      const a = geometry.angle(i);
      return `${i ? "L" : "M"}${geometry.cx + Math.cos(a) * t * geometry.r},${geometry.cy + Math.sin(a) * t * geometry.r}`;
    }).join("")}Z`;
  };
  /** The point at a share of the radius on axis i. */
  const at = (i: number, t: number) => {
    if (!geometry) return { x: 0, y: 0 };
    const a = geometry.angle(i);
    return { x: geometry.cx + Math.cos(a) * t * geometry.r, y: geometry.cy + Math.sin(a) * t * geometry.r };
  };
  const shape = (si: number) => `${axes.map((_, i) => {
    const p = at(i, shareAt(si, i));
    return `${i ? "L" : "M"}${p.x.toFixed(2)},${p.y.toFixed(2)}`;
  }).join("")}Z`;

  // Indexes kept from before the axes changed are dropped, so a shorter axis list never reads past its end.
  const hoverAxis = hover !== null && hover < n ? hover : null;
  const keyedAxis = keyed !== null && keyed < n ? keyed : null;
  const ownActive = hidden ? null : hoverAxis ?? keyedAxis;
  const controlledIndex = activeAxis === undefined ? undefined : activeAxis === null ? null : axes.findIndex((a) => a.key === activeAxis);
  const active = controlledIndex === undefined ? ownActive : controlledIndex !== null && controlledIndex >= 0 ? controlledIndex : null;
  // Report the axis being read when hover or keys change it (not when the parent sets it).
  const reported = useRef<string | null>(null);
  const ownKey = ownActive !== null ? (axes[ownActive]?.key ?? null) : null;
  useEffect(() => {
    if (ownKey === reported.current) return;
    reported.current = ownKey;
    onActiveAxisChange?.(ownKey);
  }, [ownKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // The tooltip glides between axes once it is showing; it appears in place.
  const [wasActive, setWasActive] = useState<number | null>(null);
  if (active !== wasActive) setWasActive(active);
  const glide = active !== null && wasActive !== null;
  const [tipAxis, setTipAxis] = useState<number | null>(null);
  if (active !== null && active !== tipAxis) setTipAxis(active);
  const shownTip = tipAxis !== null && tipAxis < n ? tipAxis : null;

  useLayoutEffect(() => {
    const el = root.current;
    const t = tipRef.current;
    if (active === null || !geometry || !el || !t) return;
    const a = geometry.angle(active);
    const ax = geometry.cx + Math.cos(a) * geometry.r;
    const ay = geometry.cy + Math.sin(a) * geometry.r;
    const w = t.offsetWidth;
    const h = t.offsetHeight;
    // Off the axis tip, away from the centre, kept inside the chart.
    const x = Math.max(0, Math.min(el.clientWidth - w, Math.cos(a) > 0.3 ? ax + 12 : Math.cos(a) < -0.3 ? ax - 12 - w : ax - w / 2));
    const y = Math.max(0, Math.min(geometry.h - h, Math.sin(a) > 0.3 ? ay + 12 : Math.sin(a) < -0.3 ? ay - 12 - h : ay - h / 2));
    setPos((p) => (p && p.x === x && p.y === y ? p : { x, y }));
  }, [active, geometry, shownTip]);

  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const el = root.current;
    if (!geometry || !el) return;
    const R = e.currentTarget.getBoundingClientRect();
    const s = layoutScale(el);
    const dx = (e.clientX - R.left) / s.x - geometry.cx;
    const dy = (e.clientY - R.top) / s.y - geometry.cy;
    const d = Math.hypot(dx, dy);
    if (d > geometry.r + 48) {
      if (e.pointerType !== "touch") setHover(null);
      return;
    }
    // The nearest axis by angle.
    const turn = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
    setHidden(false);
    setHover(Math.round((turn / (Math.PI * 2)) * n) % n);
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "Escape") {
      if (active !== null) {
        e.preventDefault();
        setHidden(true);
      }
      return;
    }
    const cur = keyed ?? -1;
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? (cur + 1) % n : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (cur - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (next === null) return;
    e.preventDefault();
    setHover(null);
    setHidden(false);
    setKeyed(next);
  };

  if (!n || !series.length) {
    return (
      <div role="img" aria-label={`${label}: no data`} className={cn("grid place-items-center rounded-xl border border-dashed border-border text-[13px] text-muted-foreground", className)} style={{ height: Math.min(height, 200) }}>
        {empty}
      </div>
    );
  }

  const valueText = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) ? format(v) : "no value");
  const live = keyedAxis !== null && !hidden ? `${axes[keyedAxis]!.label}: ${shown.map((s) => `${s.label} ${valueText(s.values[keyedAxis])}`).join(", ")}` : "";
  const strongest = (s: RadarSeries) => {
    let best = -1;
    s.values.slice(0, n).forEach((v, i) => {
      if (typeof v === "number" && (best < 0 || v > (s.values[best] ?? -Infinity))) best = i;
    });
    return best >= 0 ? axes[best]!.label : null;
  };
  const summary = series.map((s) => (strongest(s) ? `${s.label} is strongest in ${strongest(s)}` : `${s.label} has no values`)).join("; ");

  return (
    <figure ref={root} data-slot="radar-chart" className={cn("relative m-0 flex w-full flex-col gap-3", className)}>
      <div className="relative" style={{ height: geometry?.h ?? height }}>
        {geometry && (
          <svg
            width={width}
            height={geometry.h}
            viewBox={`0 0 ${width} ${geometry.h}`}
            role="img"
            tabIndex={0}
            aria-label={`${label}. Radar chart, ${n} axes, ${series.length} series, ${format(lo)} at the centre to ${format(hi)} at the edge. ${summary}. Arrow keys read each axis; the data table follows.`}
            aria-describedby={`${uid}-live`}
            className={cn("block touch-pan-y overflow-visible rounded-md text-muted-foreground select-none", focusRing)}
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={(e) => e.pointerType !== "touch" && setHover(null)}
            onKeyDown={onKey}
            onFocus={(e) => {
              if (!e.currentTarget.matches(":focus-visible")) return;
              setHidden(false);
              setKeyed((k) => k ?? 0);
            }}
            onBlur={() => {
              setKeyed(null);
              setHover(null);
            }}
          >
            {ticks.slice(1).map((t, i) => (
              <path key={t} d={ring((t - lo) / (hi - lo || 1))} fill="none" stroke="currentColor" strokeOpacity={i === ticks.length - 2 ? 0.35 : 0.16} />
            ))}
            {axes.map((a, i) => {
              const p = point(i, hi);
              const on = active === i;
              return <line key={a.key} x1={geometry.cx} y1={geometry.cy} x2={p.x} y2={p.y} stroke="currentColor" strokeOpacity={on ? 0.6 : 0.16} strokeWidth={on ? 1.5 : 1} className="transition-[stroke-opacity] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none" />;
            })}
            {series.map((s, si) => {
              if (off.has(s.key)) return null;
              const c = colorOf(s, si);
              const dim = emph !== null && emph !== s.key;
              return (
                <g key={s.key} opacity={!seen ? 0 : dim ? 0.25 : 1} className="transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none">
                  <path d={shape(si)} fill={fill && !s.dashed ? c : "none"} fillOpacity={shown.length > 1 ? 0.08 : 0.16} stroke={c} strokeWidth={2} strokeLinejoin="round" strokeDasharray={s.dashed ? "5 4" : undefined} />
                  {axes.map((a, i) => {
                    const v = s.values[i];
                    if (typeof v !== "number" || !Number.isFinite(v)) return null;
                    const p = at(i, shareAt(si, i));
                    const on = active === i;
                    return <circle key={a.key} cx={p.x} cy={p.y} r={on ? 4.5 : 3} fill={on ? c : "var(--su-chart-bg, var(--card))"} stroke={c} strokeWidth={2} className="transition-[r,fill] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none" />;
                  })}
                </g>
              );
            })}
            {/* Ring values on top of the series, with a halo, so a polygon never hides them. */}
            {ticks.slice(1, -1).map((t) => {
              const y = geometry.cy - ((t - lo) / (hi - lo || 1)) * geometry.r;
              return (
                <text key={`t${t}`} x={geometry.cx + 4} y={y} dy="-0.3em" fontSize={10.5} fill="currentColor" className="tabular-nums" stroke="var(--su-chart-bg, var(--card))" strokeWidth={3} paintOrder="stroke">
                  {format(t)}
                </text>
              );
            })}
            {axes.map((a, i) => {
              const ang = geometry.angle(i);
              const cos = Math.cos(ang);
              const sin = Math.sin(ang);
              const lx = geometry.cx + cos * (geometry.r + GAP);
              const ly = geometry.cy + sin * (geometry.r + GAP);
              const lines = geometry.lines[i]!;
              const anchor = Math.abs(cos) < 0.25 ? "middle" : cos > 0 ? "start" : "end";
              // Top labels sit above the tip, bottom ones below it, side ones centred on it.
              const firstY = sin < -0.25 ? ly - (lines.length - 1) * LINE : sin > 0.25 ? ly + LINE * 0.7 : ly - ((lines.length - 1) * LINE) / 2 + LINE * 0.35;
              const on = active === i;
              return (
                <text key={a.key} x={lx} y={sin < -0.25 ? firstY - 2 : firstY} textAnchor={anchor} fontSize={FONT} fill={on ? "var(--foreground)" : "currentColor"} fontWeight={on ? 500 : 400}>
                  {lines.map((l, j) => (
                    <tspan key={j} x={lx} dy={j ? LINE : 0}>
                      {l}
                    </tspan>
                  ))}
                </text>
              );
            })}
          </svg>
        )}

        <div ref={tipRef} aria-hidden="true" className={cn(TIP, active !== null && pos ? "opacity-100" : "opacity-0", glide && "transition-[opacity,transform] duration-(--su-dur) ease-(--su-ease-out)")} style={{ transform: pos ? `translate(${pos.x}px, ${pos.y}px)` : undefined }}>
          {shownTip !== null && (
            <>
              <div className="mb-1 font-medium">{axes[shownTip]!.label}</div>
              <ul className="grid gap-0.5">
                {series.map((s, si) =>
                  off.has(s.key) ? null : (
                    <li key={s.key} className="flex items-center gap-2">
                      <span className="size-2 flex-none rounded-[3px]" style={{ background: colorOf(s, si) }} />
                      <span className="min-w-0 truncate text-muted-foreground">{s.label}</span>
                      <span className="ml-auto pl-3 font-medium tabular-nums">{typeof s.values[shownTip] === "number" ? format(s.values[shownTip]!) : "-"}</span>
                    </li>
                  ),
                )}
              </ul>
            </>
          )}
        </div>
      </div>

      <div id={`${uid}-live`} className="sr-only" aria-live="polite">
        {live}
      </div>

      {showLegend && (
        <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-[12.5px]" aria-label="Series" onPointerLeave={() => setEmph(null)}>
          {series.map((s, si) => {
            const on = !off.has(s.key);
            return (
              <li key={s.key}>
                <button
                  type="button"
                  aria-pressed={on}
                  disabled={on && shown.length === 1}
                  onPointerEnter={() => on && setEmph(s.key)}
                  onFocus={() => on && setEmph(s.key)}
                  onBlur={() => setEmph(null)}
                  onClick={() => {
                    setEmph(null);
                    setHiddenKeys(() => {
                      const nx = new Set(off);
                      if (on) nx.add(s.key);
                      else nx.delete(s.key);
                      return nx;
                    });
                  }}
                  className={cn("inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", on ? "text-foreground" : "text-muted-foreground line-through", "enabled:hover:bg-muted", focusRing)}
                >
                  {s.dashed ? (
                    <span className="h-0 w-3.5 flex-none border-t-2 border-dashed" style={{ borderColor: colorOf(s, si), opacity: on ? 1 : 0.35 }} />
                  ) : (
                    <span className="size-2 flex-none rounded-[3px]" style={{ background: colorOf(s, si), opacity: on ? 1 : 0.35 }} />
                  )}
                  {s.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="sr-only">
        {/* A table ignores width: 1px, so sr-only on the table itself still widens the page; the wrapper collapses. */}
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Axis</th>
              {series.map((s) => (
                <th key={s.key} scope="col">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {axes.map((a, i) => (
              <tr key={a.key}>
                <th scope="row">{a.label}</th>
                {series.map((s) => (
                  <td key={s.key}>{valueText(s.values[i])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export default RadarChart;
