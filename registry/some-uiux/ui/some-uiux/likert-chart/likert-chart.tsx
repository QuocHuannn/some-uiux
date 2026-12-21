"use client";
/** @registry name="likert-chart" type="ui" title="Likert Chart" description="Survey answers as diverging bars around a neutral line: negative answers to one side, positive to the other, the neutral share split across the line, each question above its bar and both totals beside it. Any odd or even scale, mirrored in right-to-left layouts; bars open out from the line on first view and glide on new data. Arrow keys walk questions and answers with a live region and a screen-reader table." */
// Diverging layout (neutral share split across the centre line, side totals) adapted from chartory/charts (MIT, © 2026 BEY AGENCY LTD) registry/chartory/charts/plots/likert.ts @d164438.

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { CHART_SURFACE, ChartDataTable, ChartEmpty, ChartTooltip, PLOT_FOCUS, playSpring, useHeld, useSeen, useWidth } from "../chart/chart-parts";

export interface LikertQuestion {
  /** Stable identity: a question keeps its bar across datasets, so switching glides it. */
  key: string;
  /** The statement or question, shown above its bar (up to two lines). */
  label: string;
  /** Answer counts in `scale` order, most negative first. */
  counts: number[];
}

export interface LikertChartProps {
  /** Answer names from most negative to most positive, such as five agreement levels. An odd length has a neutral middle. */
  scale: string[];
  data: LikertQuestion[];
  /** What was asked, such as "Onboarding survey". Names the chart and captions the table. */
  label: string;
  /** "positive": questions with the most positive answers first. Default "none" (as given). */
  sort?: "none" | "positive";
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  empty?: ReactNode;
  className?: string;
}

const NEG = "var(--chart-5, oklch(0.62 0.19 20))";
const POS = "var(--chart-3, oklch(0.66 0.14 160))";
const NEUTRAL = `color-mix(in oklab, var(--foreground) 16%, ${CHART_SURFACE})`;
const SIDE = 44;
const BAR_H = 16;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const pct = (v: number) => `${Math.round(v)}%`;

/** Slides every number from what is drawn to the target on a spring; keys new to the chart land in place. */
function useMorph(target: Map<string, number[]>, width: number): Map<string, number[]> {
  const drawnRef = useRef(new Map<string, number[]>());
  const [drawn, setDrawn] = useState(target);
  const sig = JSON.stringify([...target]);
  useEffect(() => {
    const from = new Map(drawnRef.current);
    const commit = (t: number) => {
      const next = new Map<string, number[]>();
      for (const [k, b] of target) {
        const a = from.get(k);
        next.set(k, a && a.length === b.length ? b.map((v, j) => a[j]! + (v - a[j]!) * t) : b);
      }
      drawnRef.current = next;
      setDrawn(next);
    };
    if (![...target.keys()].some((k) => from.has(k)) || !width) return commit(1);
    return playSpring(commit);
  }, [sig, width]); // eslint-disable-line react-hooks/exhaustive-deps
  return drawn;
}

/** Survey answers as diverging bars: negative answers one side of a neutral line, positive the other. */
export function LikertChart({ scale, data, label, sort = "none", activeKey, onActiveChange, empty: emptyText = "No answers", className }: LikertChartProps) {
  const figure = useRef<HTMLElement>(null);
  const seen = useSeen(figure);
  const [stage, width] = useWidth<HTMLDivElement>();
  const m = scale.length;
  const half = Math.floor(m / 2);
  const odd = m % 2 === 1;
  // Colour per answer: the extremes strongest, fading toward the middle.
  const colorOf = (j: number) => {
    if (odd && j === half) return NEUTRAL;
    const neg = j < half;
    const depth = neg ? j : m - 1 - j;
    const share = half <= 1 ? 100 : Math.round(100 - (depth / (half - 1)) * 55);
    return share >= 100 ? (neg ? NEG : POS) : `color-mix(in oklab, ${neg ? NEG : POS} ${share}%, ${CHART_SURFACE})`;
  };

  const rows = data
    .map((q) => {
      const counts = scale.map((_, j) => Math.max(0, Number.isFinite(q.counts[j]) ? q.counts[j]! : 0));
      const total = counts.reduce((s, v) => s + v, 0);
      const shares = counts.map((v) => (total ? (v / total) * 100 : 0));
      const neg = shares.slice(0, half).reduce((s, v) => s + v, 0);
      const pos = shares.slice(odd ? half + 1 : half).reduce((s, v) => s + v, 0);
      const mid = odd ? shares[half]! : 0;
      return { q, counts, total, shares, neg, pos, mid, left: neg + mid / 2, right: pos + mid / 2 };
    })
    .filter((r) => r.total > 0);
  if (sort === "positive") rows.sort((a, b) => b.pos - a.pos || a.neg - b.neg);
  const empty = rows.length === 0 || m < 2;

  const trackW = Math.max(40, width - SIDE * 2 - 16);
  const reach = Math.max(1, ...rows.flatMap((r) => [r.left, r.right]));
  const unit = (trackW / 2 - 2) / reach;
  const [rtl, setRtl] = useState(false);
  // Re-read whenever the data or size changes: a parent's `dir` usually flips with new content, not with a new width.
  useLayoutEffect(() => {
    if (figure.current) setRtl(getComputedStyle(figure.current).direction === "rtl");
  }, [width, scale, data]);
  // Segment starts and widths in px from the inline start of the track.
  const target = new Map<string, number[]>(
    rows.map((r) => {
      let x = trackW / 2 - r.left * unit;
      const out: number[] = [];
      for (const s of r.shares) {
        out.push(x, s * unit);
        x += s * unit;
      }
      return [r.q.key, out];
    }),
  );
  const drawn = useMorph(target, width);
  const geo = (key: string) => {
    const g = drawn.get(key);
    const t = target.get(key)!;
    return g && g.length === t.length ? g : t;
  };
  const physX = (x: number, w: number) => (rtl ? trackW - x - w : x);

  const [ownKey, setOwnKey] = useState<string | null>(null);
  const [ownAnswer, setOwnAnswer] = useState(odd ? half : half - 1);
  const wantedKey = activeKey !== undefined ? activeKey : ownKey;
  const rowIndex = rows.findIndex((r) => r.q.key === wantedKey);
  const activeRow = rowIndex >= 0 ? rows[rowIndex]! : null;
  const active = activeRow ? activeRow.q.key : null;
  const answer = clamp(ownAnswer, 0, m - 1);
  const [keyed, setKeyed] = useState(false);
  const setActive = (key: string | null, j: number, byKey = false) => {
    setKeyed(byKey);
    setOwnAnswer(j);
    if (activeKey === undefined) setOwnKey(key);
    if (key !== active) onActiveChange?.(key);
  };
  const held = useHeld(active);
  const tipRow = activeRow ?? rows.find((r) => r.q.key === held) ?? null;

  // The tooltip sits over the active segment; rows wrap, so their offsets are read after layout.
  const rowEls = useRef(new Map<string, HTMLDivElement>());
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const [stageH, setStageH] = useState(0);
  const g = activeRow ? geo(activeRow.q.key) : null;
  const segX = g ? physX(g[answer * 2]!, g[answer * 2 + 1]!) + g[answer * 2 + 1]! / 2 : 0;
  useLayoutEffect(() => {
    const el = active ? rowEls.current.get(active) : null;
    if (!el || !g) return setAnchor(null);
    const bar = el.querySelector("svg");
    if (!bar) return setAnchor(null);
    setStageH(stage.current?.offsetHeight ?? 0);
    const box = bar.getBoundingClientRect();
    const origin = stage.current?.getBoundingClientRect() ?? box;
    setAnchor({ x: box.left - origin.left + segX, y: box.top - origin.top + BAR_H / 2 });
  }, [active, segX, width]); // eslint-disable-line react-hooks/exhaustive-deps

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (empty) return;
    if (e.key === "Escape") {
      if (active) {
        e.preventDefault();
        setActive(null, answer, true);
      }
      return;
    }
    const at = rowIndex;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      setActive(rows[clamp(at < 0 ? 0 : at + (e.key === "ArrowDown" ? 1 : -1), 0, rows.length - 1)]!.q.key, answer, true);
      return;
    }
    // Left and Right follow the screen: in a right-to-left layout the negative answers are on the right.
    const step: Record<string, number> = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 };
    if (e.key in step || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const j = e.key === "Home" ? 0 : e.key === "End" ? m - 1 : clamp(answer + step[e.key]!, 0, m - 1);
      setActive(activeRow ? activeRow.q.key : rows[0]!.q.key, j, true);
    }
  };

  const describe = (r: (typeof rows)[number]) => `${r.q.label}: ${pct(r.neg)} negative, ${odd ? `${pct(r.mid)} neutral, ` : ""}${pct(r.pos)} positive, ${r.total} answers`;
  const announce = activeRow ? `${activeRow.q.label}. ${scale[answer]}: ${pct(activeRow.shares[answer]!)}, ${activeRow.counts[answer]} of ${activeRow.total}` : "";
  const summary = empty ? `${label}. No answers.` : `${label}, ${rows.length} ${rows.length === 1 ? "question" : "questions"} on a ${m}-point scale. ${rows.map(describe).join(". ")}.`;

  return (
    <figure ref={figure} className={cn("relative m-0 min-w-0", className)} aria-label={label}>
      {!empty && (
        <ul className="mb-3 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted-foreground" aria-hidden="true">
          {scale.map((s, j) => (
            <li key={j} className={cn("inline-flex min-w-0 items-center gap-1.5", activeRow && j === answer && "text-foreground")}>
              <span className="size-2 flex-none rounded-[3px]" style={{ background: colorOf(j) }} />
              <span className="truncate">{s}</span>
            </li>
          ))}
        </ul>
      )}
      {empty ? (
        <ChartEmpty label={label}>{emptyText}</ChartEmpty>
      ) : (
        <div
          ref={stage}
          role="group"
          tabIndex={0}
          aria-roledescription="diverging bar chart"
          aria-label={`${label}. Up and down arrows move between questions, left and right arrows between answers.`}
          className={cn("relative flex min-w-0 touch-pan-y select-none flex-col gap-3 rounded-md py-1", PLOT_FOCUS)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null, answer)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null, answer)}
          onPointerMove={(e) => {
            // A touch stays captured by the segment it started on, so a slide is read from the point under the finger.
            if (e.pointerType === "mouse" || !e.buttons) return;
            const el = document.elementFromPoint(e.clientX, e.clientY);
            const q = el?.getAttribute("data-q");
            if (q) setActive(q, Number(el!.getAttribute("data-a")));
          }}
          onPointerUp={(e) => e.pointerType !== "mouse" && setActive(null, answer)}
          onPointerCancel={() => setActive(null, answer)}
          onFocus={(e) => {
            if (e.currentTarget.matches(":focus-visible") && !active) setActive(rows[0]!.q.key, answer, true);
          }}
        >
          {width > 0 &&
            rows.map((r, i) => {
              const key = r.q.key;
              const gg = geo(key);
              const on = active === key;
              const dim = active !== null && !on;
              return (
                <div
                  key={key}
                  ref={(el) => {
                    if (el) rowEls.current.set(key, el);
                    else rowEls.current.delete(key);
                  }}
                  className="transition-opacity duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none"
                  style={{ opacity: dim ? 0.45 : 1 }}
                >
                  <div className={cn("mb-1.5 line-clamp-2 text-[13px] leading-[18px] [overflow-wrap:anywhere]", on ? "text-foreground" : "text-foreground/85")}>{r.q.label}</div>
                  <div className="grid items-center gap-2" style={{ gridTemplateColumns: `${SIDE}px minmax(0,1fr) ${SIDE}px` }}>
                    <span className="text-end text-[12px] font-medium tabular-nums text-red-700 dark:text-red-400" aria-hidden="true">
                      {pct(r.neg)}
                    </span>
                    <svg width={trackW} height={BAR_H} className="block overflow-visible" aria-hidden="true" focusable="false">
                      <line x1={trackW / 2} x2={trackW / 2} y1={-4} y2={BAR_H + 4} stroke="currentColor" strokeOpacity={0.25} className="text-foreground" />
                      <g
                        className="[transform-box:view-box] [transition:scale_560ms_var(--su-ease-out)] motion-reduce:[transition:none]"
                        style={{ transformOrigin: `${trackW / 2}px 0`, scale: seen ? "1" : "0 1", transitionDelay: `${i * 70}ms` }}
                      >
                        {r.shares.map((s, j) => {
                          const x = physX(gg[j * 2]!, gg[j * 2 + 1]!);
                          const w = gg[j * 2 + 1]!;
                          const lit = on && j === answer;
                          return (
                            <g key={j}>
                              <rect
                                x={x}
                                y={0}
                                width={Math.max(0, w - (w > 3 ? 1 : 0))}
                                height={BAR_H}
                                fill={colorOf(j)}
                                stroke={lit ? "var(--foreground)" : "none"}
                                strokeWidth={1.5}
                                data-q={key}
                                data-a={j}
                                onPointerMove={(e) => e.pointerType === "mouse" && setActive(key, j)}
                                onPointerDown={(e) => e.pointerType !== "mouse" && setActive(key, j)}
                              />
                              {w >= 32 && s >= 1 && (
                                <text x={x + w / 2} y={BAR_H / 2} textAnchor="middle" dominantBaseline="central" className="pointer-events-none text-[10.5px] font-medium tabular-nums" fill={colorOf(j) === NEG || colorOf(j) === POS ? "#0a0a0a" : "var(--foreground)"}>
                                  {pct(s)}
                                </text>
                              )}
                            </g>
                          );
                        })}
                      </g>
                    </svg>
                    <span className="text-start text-[12px] font-medium tabular-nums text-emerald-700 dark:text-emerald-400" aria-hidden="true">
                      {pct(r.pos)}
                    </span>
                  </div>
                </div>
              );
            })}
          <ChartTooltip anchor={anchor} bounds={{ width, height: stageH }} placement="above" gap={BAR_H / 2 + 8} instant={keyed} className="min-w-40">
            <div className="mb-1 line-clamp-2 font-medium">{tipRow?.q.label ?? ""}</div>
            <div className="flex items-center gap-2">
              <span className="size-2 flex-none rounded-[3px]" style={{ background: colorOf(answer) }} />
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{scale[answer]}</span>
              <span className="flex-none ps-3 font-medium tabular-nums">{tipRow ? pct(tipRow.shares[answer]!) : ""}</span>
            </div>
            <div dir="auto" className="mt-1 text-[11.5px] text-muted-foreground">{tipRow ? `${tipRow.counts[answer]} of ${tipRow.total} answers` : ""}</div>
          </ChartTooltip>
        </div>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <p className="sr-only">{summary}</p>
      {!empty && (
        <ChartDataTable
          caption={label}
          head={["Question", ...scale, "Answers"]}
          rows={rows.map((r) => ({ key: r.q.key, cells: [r.q.label, ...r.shares.map((s, j) => `${pct(s)} (${r.counts[j]})`), String(r.total)] }))}
        />
      )}
    </figure>
  );
}

export default LikertChart;
