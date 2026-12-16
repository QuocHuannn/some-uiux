"use client";
/** @registry name="retention-explorer" type="block" title="Retention Explorer" description="Signup cohorts by months since joining, readable two ways from one dataset: a shaded grid with a row per cohort, or a line per cohort with a bold size-weighted mean. Switching views is a single motion in which every cell slides to its point on its cohort's line as the lines appear. Choosing another segment repaints the grid in a diagonal wave (or moves the points), two headline months set the newest cohorts against the oldest, and one keyboard cursor reads any cohort and month." */

/*
 * Retention Explorer. Heatmap and curves share one coordinate system: each period sits in the same column in both
 * views, so a cell only changes its height and its y (from its cohort's row to its rate on a 0 to 100% scale) and
 * shrinks to a dot. One spring drives that progress; cohort lines draw in with it and the row labels hand over to the
 * percentage axis. A segment switch moves rates on a second spring, and cell colours change by CSS transition with a
 * delay that grows along the diagonal. Colours use seven steps on one scale for every segment, so a switch compares
 * like with like. The chart is one focusable group: arrows move the cursor between cohorts and periods (the average is
 * the last row), Home and End jump within a row, Escape clears it anywhere inside. Reduced motion: values land at once.
 */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, TickNumber } from "@/lib/some-uiux/motion";
import { SegmentedControl } from "../segmented-control";
import { ChartDataTable, ChartTooltip, PLOT_FOCUS, playSpring, useWidth } from "../chart/chart-parts";
import { INK_FLIP, STEP_MIX, averageOf, pct, periodCount, rateRange, ratesOf, signedPts, stepOf, trendAt, type Rates, type RetentionSegment } from "./retention-explorer-utils";

export type { RetentionCohort, RetentionSegment } from "./retention-explorer-utils";

export type RetentionView = "heatmap" | "curves";

export interface RetentionExplorerProps {
  segments: RetentionSegment[];
  segment?: string;
  defaultSegment?: string;
  onSegmentChange?: (id: string) => void;
  view?: RetentionView;
  defaultView?: RetentionView;
  onViewChange?: (view: RetentionView) => void;
  /** The period word in labels and sentences. Default "Month". */
  periodLabel?: string;
  /** The two periods (1-based) shown as headline figures. Default [1, 6]. */
  highlights?: [number, number];
  /** What a cohort member is, for the third figure and sentences: "workspaces". Default "accounts". */
  unit?: string;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
}

const TONE = { good: "text-emerald-700 dark:text-emerald-400", bad: "text-red-700 dark:text-red-400", flat: "text-muted-foreground" };
const VIEWS = [
  { value: "heatmap", label: "Grid" },
  { value: "curves", label: "Lines" },
];
const fillOf = (step: number) => `color-mix(in oklab, var(--foreground) ${STEP_MIX[step]}%, var(--card))`;
const DOT = "color-mix(in oklab, var(--foreground) 38%, var(--card))";

type Cursor = { row: number; col: number } | null;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Cohorts by months since signup, shown as a shaded grid or as one line per cohort, with segments and a keyboard cursor. */
export function RetentionExplorer({ segments, segment: segmentProp, defaultSegment, onSegmentChange, view: viewProp, defaultView = "heatmap", onViewChange, periodLabel = "Month", highlights = [1, 6], unit = "accounts", title = "Retention by cohort", description, className }: RetentionExplorerProps) {
  const uid = useId();
  const [ownSegment, setOwnSegment] = useState(defaultSegment ?? segments[0]?.id ?? "");
  const seg = segments.find((s) => s.id === (segmentProp ?? ownSegment)) ?? segments[0];
  const [ownView, setOwnView] = useState<RetentionView>(defaultView);
  const view = viewProp ?? ownView;
  const P = useMemo(() => periodCount(segments), [segments]);
  const allRates = useMemo(() => segments.map((s) => ratesOf(s.cohorts, P)), [segments, P]);
  const [lo, hi] = useMemo(() => rateRange(allRates), [allRates]);
  const targetRates = useMemo<Rates>(() => (seg ? [...ratesOf(seg.cohorts, P), averageOf(seg.cohorts, P)] : []), [seg, P]);

  // Rates glide on a spring after a segment switch (points move on the curves); colours rewash by CSS.
  const [rates, setRates] = useState(targetRates);
  const ratesRef = useRef(targetRates);
  useEffect(() => {
    const from = ratesRef.current;
    if (from === targetRates) return;
    const fits = from.length === targetRates.length;
    return playSpring((t) => {
      const next = t >= 1 || !fits ? targetRates : targetRates.map((row, r) => row.map((v, c) => (v === null ? null : lerp(from[r]?.[c] ?? v, v, t))));
      ratesRef.current = next;
      setRates(next);
    });
  }, [targetRates]);
  const shown = rates.length === targetRates.length ? rates : targetRates;

  // View progress: 0 heatmap, 1 curves.
  const goal = view === "curves" ? 1 : 0;
  const [prog, setProg] = useState(goal);
  const progRef = useRef(goal);
  useEffect(() => {
    const from = progRef.current;
    if (from === goal) return;
    return playSpring((t) => {
      progRef.current = lerp(from, goal, t);
      setProg(progRef.current);
    });
  }, [goal]);

  const [cursor, setCursorState] = useState<Cursor>(null);
  const [instant, setInstant] = useState(true);
  const [announce, setAnnounce] = useState("");
  const [boxRef, width] = useWidth<HTMLDivElement>();

  if (!seg || P === 0 || seg.cohorts.length === 0) {
    return (
      <section aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-2xl border border-border bg-card p-4 text-card-foreground @md:p-5", className)}>
        <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
          {title}
        </h3>
        <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground">No cohorts to compare yet.</p>
      </section>
    );
  }

  const cohorts = seg.cohorts;
  const C = cohorts.length;
  const rows = C + 1;
  // Clamped, so a cursor left on a longer grid stays inside this one.
  const cur: Cursor = cursor === null ? null : { row: Math.min(rows - 1, cursor.row), col: Math.min(P - 1, cursor.col) };
  const valueAt = (row: number, col: number) => targetRates[row]?.[col] ?? null;
  const rowLabel = (row: number) => (row === C ? "Mean" : (cohorts[row]?.label ?? ""));
  const describe = (row: number, col: number) => {
    const v = valueAt(row, col);
    if (v === null) return `${rowLabel(row)}, ${periodLabel.toLowerCase()} ${col + 1}: no data.`;
    if (row === C) return `Mean, weighted by cohort size, ${periodLabel.toLowerCase()} ${col + 1}: ${pct(v, 1)} still active.`;
    const c = cohorts[row]!;
    return `${c.label} cohort, ${periodLabel.toLowerCase()} ${col + 1}: ${pct(v, 1)} still active, ${(c.retained[col] ?? 0).toLocaleString("en-US")} of ${c.size.toLocaleString("en-US")} ${unit}.`;
  };
  const lastCol = (row: number) => {
    for (let c = P - 1; c >= 0; c--) if (valueAt(row, c) !== null) return c;
    return 0;
  };
  const setCursor = (next: Cursor, spoken = false) => {
    if (next && valueAt(next.row, next.col) === null) next = { row: next.row, col: Math.min(next.col, lastCol(next.row)) };
    if (next?.row === cur?.row && next?.col === cur?.col) return;
    setInstant(cur === null || next === null);
    setCursorState(next);
    if (spoken && next) setAnnounce(describe(next.row, next.col));
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = cur ?? { row: 0, col: 0 };
    const moves: Record<string, Cursor> = {
      ArrowUp: { row: Math.max(0, at.row - 1), col: at.col },
      ArrowDown: { row: Math.min(rows - 1, at.row + 1), col: at.col },
      ArrowLeft: { row: at.row, col: Math.max(0, at.col - 1) },
      ArrowRight: { row: at.row, col: Math.min(lastCol(at.row), at.col + 1) },
      Home: { row: at.row, col: 0 },
      End: { row: at.row, col: lastCol(at.row) },
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setCursor(cur === null ? at : moves[e.key]!, true);
  };

  const pickSegment = (id: string) => {
    if (segmentProp === undefined) setOwnSegment(id);
    onSegmentChange?.(id);
    const s = segments.find((x) => x.id === id);
    if (!s) return;
    const a = trendAt(s.cohorts, highlights[0] - 1);
    const b = trendAt(s.cohorts, highlights[1] - 1);
    setAnnounce(`${s.label}. ${periodLabel} ${highlights[0]} retention ${a.rate === null ? "not reached" : pct(a.rate, 1)}, ${periodLabel.toLowerCase()} ${highlights[1]} ${b.rate === null ? "not reached" : pct(b.rate, 1)}.`);
  };
  const pickView = (v: string) => {
    const next = v as RetentionView;
    if (viewProp === undefined) setOwnView(next);
    onViewChange?.(next);
    setAnnounce(next === "curves" ? "Lines: one per cohort and the weighted mean." : "Grid: one row per cohort.");
  };

  // Geometry shared by both views.
  const narrow = width > 0 && width < 480;
  const labelW = narrow ? 50 : 64;
  const gap = narrow ? 2 : 3;
  const rowH = narrow ? 21 : 25;
  const colW = width > 0 ? (width - labelW) / P : 0;
  const cellW = Math.max(2, colW - gap);
  const cellH = rowH - gap;
  const top = 4;
  const avgY = top + C * rowH + 10;
  const bottom = avgY + rowH;
  const H = bottom + 26;
  const plotTop = top + 6;
  const plotBottom = bottom - 4;
  const cx = (c: number) => labelW + colW * (c + 0.5);
  const heatY = (r: number) => (r === C ? avgY : top + r * rowH) + rowH / 2;
  const curveY = (v: number) => plotBottom - v * (plotBottom - plotTop);
  const t = prog;
  const pointY = (r: number, v: number) => lerp(heatY(r), curveY(v), t);
  const showText = cellW >= 18 && t < 0.4;

  const fromPointer = (e: PointerEvent<HTMLDivElement>): Cursor => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    const col = Math.floor((x - labelW) / (colW || 1));
    if (col < 0 || col >= P) return null;
    if (t < 0.5) {
      const row = y >= avgY && y < avgY + rowH ? C : y >= top && y < top + C * rowH ? Math.floor((y - top) / rowH) : -1;
      return row >= 0 && valueAt(row, col) !== null ? { row, col } : null;
    }
    let best: Cursor = null;
    let dist = Infinity;
    for (let r = 0; r < rows; r++) {
      const v = shown[r]?.[col];
      if (v === null || v === undefined) continue;
      const d = Math.abs(curveY(v) - y);
      if (d < dist) {
        dist = d;
        best = { row: r, col };
      }
    }
    return best;
  };

  const k1 = trendAt(cohorts, highlights[0] - 1);
  const k2 = trendAt(cohorts, highlights[1] - 1);
  const total = cohorts.reduce((s, c) => s + c.size, 0);
  const kpis = [
    { label: `Kept at ${periodLabel.toLowerCase()} ${highlights[0]}`, k: k1 },
    { label: `Kept at ${periodLabel.toLowerCase()} ${highlights[1]}`, k: k2 },
  ];
  const curV = cur ? (shown[cur.row]?.[cur.col] ?? null) : null;
  const anchor = cur && curV !== null ? { x: cx(cur.col), y: pointY(cur.row, curV) } : null;
  const legendSteps = STEP_MIX.map((_, i) => lo + ((hi - lo) * i) / STEP_MIX.length);

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground", className)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && cursor !== null) {
          e.preventDefault();
          setCursor(null);
        }
      }}
    >
      <MotionStyle />
      <div className="flex flex-col gap-3 px-4 pt-4 @md:px-5 @md:pt-5">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
            {title}
          </h3>
          {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
        </div>
        {segments.length > 1 && (
          <div className="-m-1 max-w-[calc(100%+0.5rem)] self-start overflow-x-auto p-1">
            <SegmentedControl aria-label="Segment" size="sm" value={seg.id} onValueChange={pickSegment} options={segments.map((s) => ({ value: s.id, label: <span className="block max-w-[10rem] truncate">{s.label}</span> }))} className="[&_button]:pointer-coarse:min-h-10" />
          </div>
        )}
      </div>

      <dl className="mx-4 mt-4 grid grid-cols-3 divide-x divide-border @md:mx-5">
        {kpis.map(({ label, k }, i) => (
          <div key={label} className={cn("min-w-0", i === 0 ? "pr-3" : "px-3")}>
            <dt className="text-[12px] leading-4 text-muted-foreground @min-[480px]:text-[12.5px]">{label}</dt>
            <dd className="mt-1">
              <span className="sr-only">
                {k.rate === null ? "Not reached yet" : pct(k.rate, 1)}
                {k.change !== null ? `, ${k.change < 0 ? "down" : "up"} ${Math.abs(k.change * 100).toFixed(1)} points for the newest three cohorts against the oldest three` : ""}.
              </span>
              <span aria-hidden="true" className="block text-[16px] leading-6 font-medium tabular-nums @min-[480px]:text-[20px] @min-[480px]:leading-7">
                {k.rate === null ? <span className="text-[13px] font-normal text-muted-foreground">Not reached</span> : <TickNumber value={k.rate * 100} format={(v) => `${v.toFixed(1)}%`} />}
              </span>
              {k.change !== null && (
                <span aria-hidden="true" className={cn("block text-[12.5px] leading-5 font-medium tabular-nums", Math.abs(k.change) < 0.0005 ? TONE.flat : k.change > 0 ? TONE.good : TONE.bad)}>
                  {signedPts(k.change)}
                </span>
              )}
              <span aria-hidden="true" className="block text-[12px] leading-4 text-muted-foreground">
                {k.change !== null ? "recent vs early cohorts" : "too few cohorts to compare"}
              </span>
            </dd>
          </div>
        ))}
        <div className="min-w-0 px-3">
          <dt className="text-[12px] leading-4 text-muted-foreground @min-[480px]:text-[12.5px]">{unit[0]!.toUpperCase() + unit.slice(1)} signed up</dt>
          <dd className="mt-1">
            <span className="sr-only">
              {total.toLocaleString("en-US")} across {C} {C === 1 ? "cohort" : "cohorts"}.
            </span>
            <span aria-hidden="true" className="block text-[16px] leading-6 font-medium tabular-nums @min-[480px]:text-[20px] @min-[480px]:leading-7">
              <TickNumber value={total} format={(v) => Math.round(v).toLocaleString("en-US")} />
            </span>
            <span aria-hidden="true" className="block text-[12px] leading-4 text-muted-foreground">
              across {C} {C === 1 ? "cohort" : "cohorts"}
            </span>
          </dd>
        </div>
      </dl>

      <div className="mx-4 mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 @md:mx-5">
        <div aria-hidden="true" className="grid min-h-8 text-[12px] text-muted-foreground">
          <div className={cn("col-start-1 row-start-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 @min-[480px]:gap-x-2 transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", view === "curves" && "pointer-events-none opacity-0")}>
            <span className="mr-1">Share still active</span>
            {legendSteps.map((v, i) => (
              <span key={i} className="flex flex-col items-center gap-0.5">
                <span className="h-2 w-4 rounded-[2px] @min-[480px]:w-6" style={{ background: fillOf(i) }} />
                <span className="text-[10.5px] tabular-nums">{i % 2 === 0 ? Math.round(v * 100) : "\u00a0"}</span>
              </span>
            ))}
          </div>
          <div className={cn("col-start-1 row-start-1 flex flex-wrap items-center gap-x-4 gap-y-1 transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", view === "heatmap" && "pointer-events-none opacity-0")}>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-[2.5px] w-4 rounded-full bg-foreground" />
              Mean, weighted by cohort size
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-px w-4 bg-foreground/40" />
              One cohort
            </span>
          </div>
        </div>
        <SegmentedControl aria-label="View" size="sm" value={view} onValueChange={pickView} options={VIEWS} className="[&_button]:pointer-coarse:min-h-10" />
      </div>

      <div ref={boxRef} className="relative mx-4 mt-3 mb-4 @md:mx-5 @md:mb-5" style={{ height: H }}>
        {width > 0 && (
          <>
            <svg aria-hidden="true" width={width} height={H} className="absolute inset-0 block overflow-visible">
              {/* Percentage axis (curves) */}
              <g style={{ opacity: Math.max(0, t * 2 - 1) }}>
                {[0, 0.25, 0.5, 0.75, 1].map((v) => (
                  <g key={v}>
                    <line x1={labelW} x2={width} y1={curveY(v)} y2={curveY(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.2 : 0.08} />
                    <text x={labelW - 10} y={curveY(v)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                      {v * 100}%
                    </text>
                  </g>
                ))}
              </g>
              {/* Row labels (heatmap) */}
              <g style={{ opacity: Math.max(0, 1 - t * 2) }}>
                {Array.from({ length: rows }, (_, r) => (
                  <text key={r} x={0} y={heatY(r)} dy="0.32em" className={cn("text-[11.5px]", r === C ? "fill-foreground font-medium" : cur?.row === r ? "fill-foreground" : "fill-muted-foreground")}>
                    {rowLabel(r)}
                  </text>
                ))}
              </g>
              {/* Cohort lines draw in with the curves */}
              <g style={{ opacity: t }}>
                {Array.from({ length: rows }, (_, r) => {
                  const pts = (shown[r] ?? []).flatMap((v, c) => (v === null ? [] : [`${cx(c).toFixed(1)},${pointY(r, v).toFixed(1)}`]));
                  if (pts.length < 2) return null;
                  const avg = r === C;
                  const on = cur?.row === r;
                  return <polyline key={r} points={pts.join(" ")} fill="none" stroke="var(--foreground)" strokeOpacity={avg ? 1 : on ? 0.9 : cur ? 0.14 : 0.3} strokeWidth={avg ? 2.25 : on ? 1.75 : 1} strokeLinejoin="round" strokeLinecap="round" />;
                })}
              </g>
              {/* Cells, which become the points */}
              {shown.map((row, r) =>
                row.map((v, c) => {
                  if (v === null) return null;
                  const step = stepOf(v, lo, hi);
                  const avg = r === C;
                  const dot = avg ? 8 : 6;
                  const w = lerp(cellW, dot, t);
                  const h = lerp(cellH, dot, t);
                  const y = pointY(r, v);
                  const dim = t > 0.5 && cur && cur.row !== r && !avg;
                  return (
                    <g key={`${r}:${c}`}>
                      <rect
                        x={cx(c) - w / 2}
                        y={y - h / 2}
                        width={w}
                        height={h}
                        rx={lerp(3, dot / 2, t)}
                        style={{
                          fill: view === "curves" ? (avg ? "var(--foreground)" : DOT) : fillOf(step),
                          fillOpacity: dim ? 0.35 : 1,
                          transition: "fill var(--su-dur-slow) var(--su-ease-out), fill-opacity var(--su-dur-fast) var(--su-ease-out)",
                          transitionDelay: `${Math.min(300, (r + c) * 14)}ms, 0ms`,
                        }}
                        className="motion-reduce:[transition:none!important]"
                      />
                      {showText && (
                        <text x={cx(c)} y={y} dy="0.34em" textAnchor="middle" style={{ opacity: 1 - t * 2.5, transition: "fill var(--su-dur-slow) var(--su-ease-out)", transitionDelay: `${Math.min(300, (r + c) * 14)}ms` }} className={cn("text-[10.5px] tabular-nums motion-reduce:[transition:none!important]", avg && "font-medium", step >= INK_FLIP ? "fill-card" : "fill-foreground")}>
                          {Math.round(v * 100)}
                        </text>
                      )}
                    </g>
                  );
                }),
              )}
              {/* The cursor */}
              {cur && curV !== null && (
                <rect
                  x={cx(cur.col) - lerp(cellW, 12, t) / 2 - 1.5}
                  y={pointY(cur.row, curV) - lerp(cellH, 12, t) / 2 - 1.5}
                  width={lerp(cellW, 12, t) + 3}
                  height={lerp(cellH, 12, t) + 3}
                  rx={lerp(4, 7.5, t)}
                  fill="none"
                  stroke="var(--foreground)"
                  strokeWidth={1.5}
                  className={instant ? "" : "transition-[x,y] duration-(--su-dur-fast) ease-(--su-ease-out) motion-reduce:transition-none"}
                />
              )}
              <line x1={labelW} x2={width} y1={avgY - 5} y2={avgY - 5} stroke="currentColor" strokeOpacity={0.12 * (1 - t)} />
              <text x={0} y={bottom + 18} className="fill-muted-foreground text-[11px]">
                {periodLabel}
              </text>
              {Array.from({ length: P }, (_, c) => (narrow && P > 8 && c % 2 === 1 ? null : (
                <text key={c} x={cx(c)} y={bottom + 18} textAnchor="middle" className={cn("text-[11px] tabular-nums", cur?.col === c ? "fill-foreground" : "fill-muted-foreground")}>
                  {c + 1}
                </text>
              )))}
            </svg>
            <div
              role="group"
              tabIndex={0}
              aria-roledescription="cohort chart"
              aria-label={`${typeof title === "string" ? title : "Retention by cohort"}, ${seg.label}, ${view}. Arrow keys move between cohorts and ${periodLabel.toLowerCase()}s; Escape clears.`}
              aria-describedby={`${uid}-cursor`}
              onKeyDown={onKey}
              onFocus={(e) => e.target === e.currentTarget && e.currentTarget.matches(":focus-visible") && cursor === null && setCursor({ row: 0, col: 0 }, true)}
              onBlur={() => setCursor(null)}
              onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons) && setCursor(fromPointer(e))}
              onPointerDown={(e) => e.pointerType !== "mouse" && setCursor(fromPointer(e))}
              onPointerLeave={(e) => e.pointerType === "mouse" && setCursor(null)}
              className={cn("absolute inset-0 touch-pan-y rounded-md", PLOT_FOCUS)}
            />
            <ChartTooltip anchor={anchor} bounds={{ width, height: H }} instant={instant}>
              {cur && curV !== null && (
                <>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-medium">{cur.row === C ? "Weighted mean" : `${rowLabel(cur.row)} cohort`}</span>
                    <span className="text-muted-foreground">
                      {periodLabel} {cur.col + 1}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[15px] font-medium">{pct(valueAt(cur.row, cur.col) ?? 0, 1)}</div>
                  <div className="text-muted-foreground">{cur.row === C ? "weighted by cohort size" : `${(cohorts[cur.row]!.retained[cur.col] ?? 0).toLocaleString("en-US")} of ${cohorts[cur.row]!.size.toLocaleString("en-US")} still active`}</div>
                </>
              )}
            </ChartTooltip>
          </>
        )}
      </div>

      <p id={`${uid}-cursor`} className="sr-only">
        {cur ? describe(cur.row, cur.col) : ""}
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <ChartDataTable
        caption={`${typeof title === "string" ? title : "Retention by cohort"}, ${seg.label}: share still active by ${periodLabel.toLowerCase()}`}
        head={["Cohort", "Size", ...Array.from({ length: P }, (_, c) => `${periodLabel} ${c + 1}`)]}
        rows={[
          ...cohorts.map((c, r) => ({ key: `${r}`, cells: [c.label, c.size.toLocaleString("en-US"), ...Array.from({ length: P }, (_, p) => (valueAt(r, p) === null ? "" : pct(valueAt(r, p)!, 1)))] })),
          { key: "avg", cells: ["Mean", total.toLocaleString("en-US"), ...Array.from({ length: P }, (_, p) => (valueAt(C, p) === null ? "" : pct(valueAt(C, p)!, 1)))] },
        ]}
      />
    </section>
  );
}

export default RetentionExplorer;
