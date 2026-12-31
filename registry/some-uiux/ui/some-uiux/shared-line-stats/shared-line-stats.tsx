"use client";
/** @registry name="shared-line-stats" type="ui" title="Shared Line Stats" description="Two to four figures that take turns with one line. Point at a figure or pick it and the line bends into its chart, starting under that figure; the scale beside it changes too. Move along the line and every figure rolls to that day." */
/* Adapted from olioDuan/delulu-ui (MIT, Copyright (c) 2026 delulu-ui) components/line-loan.tsx at 6b1967e.
   Rewritten for some-uiux: real radio buttons, a bend that travels out from the chosen figure and can be turned midway, a
   scale you can read, every figure following the day under the pointer, keyboard reading, live data and any width. */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { MOTION, MotionStyle, Odometer, SwapText, createSpring, isSettled, prefersReducedMotion, stepSpring, type SpringHandle, type SpringState } from "@/lib/some-uiux/motion";
import { ChartDataTable, ChartEmpty, PLOT_FOCUS, useWidth } from "../chart/chart-parts";
import { curve, curveAt, heights } from "./shared-line-stats-utils";

export interface LineStat {
  id: string;
  label: string;
  /** Oldest first, one for each entry of `points`. */
  values: readonly number[];
  /** Number format: currency, percent, one decimal. Default whole numbers. */
  format?: Intl.NumberFormatOptions;
  /** What the figure says when nobody is reading the line, such as the total. Default the last value. */
  value?: number;
  /** Change against the time before, as a share: 0.12 is up 12%. */
  change?: number;
  /** Which way is good news. "down" for refunds or waiting time. Default "up". */
  good?: "up" | "down";
  /** Colour of the line while it belongs to this figure. Default the accent colour. */
  color?: string;
}

export interface SharedLineStatsProps {
  stats: readonly LineStat[];
  /** The name of every point along the line, oldest first: "Mon 4 Jan". */
  points: readonly string[];
  /** Id of the figure that has the line. Default the first. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** "hover": resting the mouse on a figure is enough. "press": click it. Default "hover". */
  pickOn?: "hover" | "press";
  title?: ReactNode;
  /** The time the figures cover, beside the title: "Last 14 days". While the line is read it shows the day. */
  period?: string;
  /** Height of the plot in px. Default 148. */
  height?: number;
  /** Language of the numbers, the same on the server and in the browser. Default "en-US". */
  locale?: string;
  /** Shown when there is nothing to draw. Default "No figures yet." */
  emptyText?: ReactNode;
  className?: string;
}

const BEND = { stiffness: 190, damping: 19, rest: 0.05 };
/** The bend spreads at this many ms for the whole width of the plot. */
const SPREAD = 170;
const PAD = { x: 7, top: 12, bottom: 12 };
/** A mouse that only passes over a figure on its way to the line should not change it. */
const REST_MS = 90;
const FIRST_WIDTH = 420;

const formats = new Map<string, Intl.NumberFormat>();
function formatOf(locale: string, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options ?? null)}`;
  let made = formats.get(key);
  if (!made) formats.set(key, (made = new Intl.NumberFormat(locale, options ?? { maximumFractionDigits: 0 })));
  return made;
}

function Change({ change, good, locale }: { change: number; good: "up" | "down"; locale: string }) {
  const text = formatOf(locale, { style: "percent", maximumFractionDigits: 1 }).format(Math.abs(change));
  const dir = /[1-9]/.test(text) ? Math.sign(change) : 0;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[12px] font-medium tabular-nums", dir === 0 ? "text-muted-foreground" : dir > 0 === (good === "up") ? STATE_TEXT.finished : STATE_TEXT.failed)}>
      <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3">
        <path d={dir === 0 ? "M2.5 6h7" : dir > 0 ? "M6 9.5v-7M3 5.5l3-3 3 3" : "M6 2.5v7M3 6.5l3 3 3-3"} />
      </svg>
      <span className="sr-only">{dir === 0 ? "no change" : dir > 0 ? "up " : "down "}</span>
      {text}
    </span>
  );
}

const COLUMNS: Record<number, string> = {
  1: "grid-cols-1 [--su-stat-cols:1]",
  2: "grid-cols-2 [--su-stat-cols:2]",
  3: "grid-cols-3 [--su-stat-cols:3]",
  4: "grid-cols-2 [--su-stat-cols:2] @min-[460px]:grid-cols-4 @min-[460px]:[--su-stat-cols:4]",
};
/** About how wide a figure is, in parts of its letter size. */
const wide = (text: string) => [...text].reduce((w, c) => w + (/[.,\s\u2019']/.test(c) ? 0.32 : 0.63), 0);

/** Figures side by side, and one line between them. */
export function SharedLineStats({ stats, points, value, defaultValue, onValueChange, pickOn = "hover", title, period, height = 148, locale = "en-US", emptyText = "No figures yet.", className }: SharedLineStatsProps) {
  const uid = useId();
  const [own, setOwn] = useState(defaultValue);
  const asked = value ?? own;
  // A figure that is gone hands the line to the first one, and gets it back if it returns.
  const on = stats.find((s) => s.id === asked) ?? stats[0];
  // Only as far back as every figure and every name goes.
  const n = Math.min(points.length, ...stats.map((s) => s.values.length));
  const names = points.slice(points.length - n);
  const tails = stats.map((s) => s.values.slice(s.values.length - n));
  const mine = on ? tails[stats.indexOf(on)]! : [];
  const last = n - 1;

  const [reading, setReading] = useState<number | null>(null);
  // Nothing left to read: the plot goes without telling that the pointer left it.
  if (reading !== null && n < 1) setReading(null);
  const at = reading === null || n < 1 ? null : Math.min(reading, last);
  const [plotRef, measured] = useWidth<HTMLDivElement>();
  const width = measured || FIRST_WIDTH;
  const color = on?.color ?? "var(--su-accent, var(--chart-1))";

  const line = useRef<SVGPathElement>(null);
  const area = useRef<SVGPathElement>(null);
  const dot = useRef<SVGGElement>(null);
  const rule = useRef<SVGLineElement>(null);
  const cells = useRef(new Map<string, HTMLElement>());

  // By content, so a page that hands over a fresh array with the same values does not restart the bend.
  const key = mine.join();
  const goal = useMemo(() => heights(mine, height, PAD.top, PAD.bottom), [key, height]); // eslint-disable-line react-hooks/exhaustive-deps
  /** What React writes on the server and never again: from then on the drawing below owns the path. */
  const [first] = useState(() => ({ d: curve(goal, PAD.x, FIRST_WIDTH - PAD.x), y: goal[goal.length - 1] ?? 0 }));

  const sim = useRef<{ points: (SpringState & { to: number; wait: number })[]; raf: number; place: SpringHandle | null; width: number; height: number }>({ points: [], raf: 0, place: null, width, height });

  const draw = useCallback(() => {
    const s = sim.current;
    const ys = s.points.map((p) => p.x);
    if (!ys.length) return;
    const [x0, x1] = [PAD.x, s.width - PAD.x];
    const d = curve(ys, x0, x1);
    line.current?.setAttribute("d", d);
    area.current?.setAttribute("d", `${d}L${x1} ${s.height}L${x0} ${s.height}Z`);
    const place = s.place?.value ?? ys.length - 1;
    const x = ys.length > 1 ? x0 + (place / (ys.length - 1)) * (x1 - x0) : x1;
    dot.current?.setAttribute("transform", `translate(${x.toFixed(2)} ${curveAt(ys, place, x0, x1).toFixed(2)})`);
    rule.current?.setAttribute("transform", `translate(${x.toFixed(2)} 0)`);
  }, []);

  const run = useCallback(() => {
    const s = sim.current;
    if (s.raf) return;
    let then = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(48, now - then);
      then = now;
      let more = false;
      for (const p of s.points) {
        if (p.wait > 0) {
          p.wait -= dt;
          more = true;
          continue;
        }
        if (isSettled(p, p.to, BEND)) {
          p.x = p.to;
          p.v = 0;
          continue;
        }
        Object.assign(p, stepSpring(p, p.to, dt, BEND));
        more = true;
      }
      draw();
      s.raf = more ? requestAnimationFrame(frame) : 0;
    };
    s.raf = requestAnimationFrame(frame);
  }, [draw]);

  const shownId = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    const s = sim.current;
    const sameSize = s.width === width && s.height === height && s.points.length === goal.length;
    s.width = width;
    s.height = height;
    const turned = shownId.current !== undefined && shownId.current !== on?.id;
    shownId.current = on?.id;
    s.place ??= createSpring(Math.max(0, goal.length - 1), { config: { stiffness: 620, damping: 44, rest: 0.002 }, onUpdate: draw });
    if (!sameSize || prefersReducedMotion()) {
      s.points = goal.map((y) => ({ x: y, v: 0, to: y, wait: 0 }));
      if (!s.place.running) s.place.jump(Math.min(s.place.target, Math.max(0, goal.length - 1)));
      return draw();
    }
    // The bend starts under the figure that took the line and runs out to both sides.
    const cell = on && turned ? cells.current.get(on.id)?.getBoundingClientRect() : undefined;
    const box = line.current?.ownerSVGElement?.getBoundingClientRect();
    const from = cell && box && box.width ? Math.min(1, Math.max(0, (cell.left + cell.width / 2 - box.left) / box.width)) : null;
    s.points.forEach((p, i) => {
      if (p.to === goal[i]) return;
      p.to = goal[i]!;
      p.wait = from === null ? 0 : Math.abs(i / Math.max(1, goal.length - 1) - from) * SPREAD;
    });
    run();
  }, [goal, width, height, on, draw, run]);

  // The dot follows the reading, and goes back to the end when the reading stops.
  useEffect(() => {
    sim.current.place?.set(at ?? Math.max(0, last));
  }, [at, last]);
  useEffect(() => {
    const s = sim.current;
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.place?.stop();
    };
  }, []);

  const pick = (id: string) => {
    if (id === on?.id) return;
    if (value === undefined) setOwn(id);
    onValueChange?.(id);
  };
  const resting = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(resting.current), []);

  const read = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const share = (e.clientX - r.left - (PAD.x * r.width) / width) / (r.width * (1 - (2 * PAD.x) / width));
    setReading(Math.round(Math.min(1, Math.max(0, share)) * last));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const now = at ?? last;
    const to = { ArrowLeft: now - 1, ArrowDown: now - 1, ArrowRight: now + 1, ArrowUp: now + 1, PageDown: now - 7, PageUp: now + 7, Home: 0, End: last }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      setReading(Math.min(last, Math.max(0, to)));
    } else if (e.key === "Escape" && reading !== null) {
      e.stopPropagation();
      setReading(null);
    }
  };

  const ends = tails.map((v) => [Math.min(...v), Math.max(...v)] as const);
  const [lo, hi] = on ? ends[stats.indexOf(on)]! : [0, 0];
  const say = (s: LineStat, v: number) => formatOf(locale, s.format).format(v);
  // Long figures get smaller together, so none runs into the next one.
  const longest = Math.max(1, ...stats.flatMap((s, k) => (n < 1 ? [] : [s.value ?? tails[k]![last]!, ...ends[k]!].map((v) => wide(say(s, v))))));
  const head = title !== undefined || period !== undefined;

  return (
    <section data-slot="shared-line-stats" aria-labelledby={title !== undefined ? `${uid}-title` : undefined} className={cn("@container w-full rounded-2xl border bg-card p-4 text-card-foreground shadow-xs sm:p-5", className)}>
      <MotionStyle />
      {head && (
        <div className="mb-3 flex min-h-5 items-baseline justify-between gap-3">
          {title !== undefined && (
            <h3 id={`${uid}-title`} className="min-w-0 truncate text-[14px] font-semibold tracking-[-0.01em]">
              {title}
            </h3>
          )}
          <p className="flex-none text-[12.5px] text-muted-foreground tabular-nums">{at === null ? period : names[at]}</p>
        </div>
      )}
      {!on || n < 1 ? (
        <ChartEmpty label={typeof title === "string" ? title : "Figures"} height={height + 72}>
          {emptyText}
        </ChartEmpty>
      ) : (
        <>
          <div role="radiogroup" aria-label={typeof title === "string" ? `${title}: which figure the line shows` : "Which figure the line shows"} className={cn("-mx-2 grid gap-y-1", COLUMNS[Math.min(4, stats.length)])}>
            {stats.map((s, k) => {
              const picked = s === on;
              const v = at === null ? (s.value ?? tails[k]![last]!) : tails[k]![at]!;
              return (
                <label
                  key={s.id}
                  ref={(el) => {
                    if (el) cells.current.set(s.id, el);
                    else cells.current.delete(s.id);
                  }}
                  onPointerEnter={(e) => {
                    if (pickOn !== "hover" || e.pointerType !== "mouse" || e.buttons) return;
                    clearTimeout(resting.current);
                    resting.current = setTimeout(() => pick(s.id), REST_MS);
                  }}
                  onPointerLeave={() => clearTimeout(resting.current)}
                  className="relative block min-w-0 cursor-pointer rounded-xl px-2 py-1.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-0 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-solid"
                >
                  <input type="radio" name={`${uid}-stat`} value={s.id} checked={picked} onChange={() => pick(s.id)} aria-label={`${s.label}, ${say(s, v)}`} className="absolute inset-0 m-0 size-full cursor-pointer appearance-none opacity-0" />
                  <span className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
                    <span className="min-w-0 truncate">{s.label}</span>
                    {/* A bit of the line, beside the figure that has it. */}
                    <span aria-hidden="true" style={{ background: s.color ?? "var(--su-accent, var(--chart-1))" }} className={cn("h-[3px] w-3 flex-none origin-left forced-color-adjust-none rounded-full transition-[scale,opacity] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none rtl:origin-right", !picked && "scale-x-0 opacity-0")} />
                  </span>
                  <span aria-hidden="true" style={{ fontSize: `clamp(11px, calc(((100cqw + 16px) / var(--su-stat-cols) - 16px) / ${longest.toFixed(2)}), clamp(20px, 7.2cqw, 30px))` }} className={cn("mt-0.5 block leading-[1.25] font-semibold tracking-[-0.03em] whitespace-nowrap transition-colors duration-(--su-dur) motion-reduce:transition-none", picked ? "text-foreground" : "text-muted-foreground")}>
                    <Odometer value={v} format={(x) => say(s, x)} ms={at === null ? MOTION.travel : MOTION.base} />
                  </span>
                  {s.change !== undefined && (
                    <span className={cn("mt-0.5 block h-4 transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none", at !== null && "opacity-0")}>
                      <Change change={s.change} good={s.good ?? "up"} locale={locale} />
                    </span>
                  )}
                </label>
              );
            })}
          </div>

          <div dir="ltr" className="mt-3 flex gap-2">
            <div className="min-w-0 flex-1">
              <div
                ref={plotRef}
                role="slider"
                tabIndex={0}
                aria-label={`${on.label} along the line`}
                aria-valuemin={0}
                aria-valuemax={last}
                aria-valuenow={at ?? last}
                aria-valuetext={`${names[at ?? last]}, ${say(on, mine[at ?? last]!)}`}
                onPointerDown={read}
                onPointerMove={read}
                onPointerLeave={() => setReading(null)}
                onPointerCancel={() => setReading(null)}
                onPointerUp={(e) => e.pointerType !== "mouse" && setReading(null)}
                onKeyDown={onKeyDown}
                onBlur={() => setReading(null)}
                className={cn("relative cursor-crosshair touch-pan-y rounded-lg select-none", PLOT_FOCUS)}
                style={{ height }}
              >
                <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible transition-[color] duration-(--su-dur-slow) motion-reduce:transition-none" style={{ color }}>
                  <defs>
                    <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="currentColor" stopOpacity="0.16" />
                      <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {(hi > lo ? [PAD.top, height - PAD.bottom] : []).map((y) => (
                    <line key={y} x1="0" x2={width} y1={y} y2={y} stroke="var(--border)" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />
                  ))}
                  <path ref={area} d={first.d && `${first.d}L${FIRST_WIDTH - PAD.x} ${height}L${PAD.x} ${height}Z`} fill={`url(#${uid}-fill)`} />
                  <line ref={rule} y1={PAD.top - 6} y2={height} stroke="var(--foreground)" strokeOpacity="0.28" className={cn("transition-opacity duration-(--su-dur-fast) motion-reduce:transition-none", at === null && "opacity-0")} />
                  <path ref={line} d={first.d} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <g ref={dot} transform={`translate(${FIRST_WIDTH - PAD.x} ${first.y})`}>
                    <circle r="5.5" fill="currentColor" stroke="var(--card)" strokeWidth="2.5" />
                  </g>
                </svg>
              </div>
              {n > 1 && (
                <div aria-hidden="true" className="mt-1.5 flex justify-between gap-4 text-[11.5px] text-muted-foreground tabular-nums">
                  <span className="truncate">{names[0]}</span>
                  <span className="truncate text-right">{names[last]}</span>
                </div>
              )}
            </div>
            {/* The two ends of the scale, level with their lines. It is another one for every figure, so it is always named. */}
            {ends.some(([low, high]) => high > low) && (
              <div aria-hidden="true" className="relative flex-none text-right text-[11px] leading-none text-muted-foreground tabular-nums" style={{ height }}>
                {/* As wide as the widest of all figures, so the plot keeps its size when the line changes hands. */}
                {stats.map((s, k) => (
                  <span key={s.id} className="invisible block h-0 overflow-hidden whitespace-nowrap">
                    {say(s, ends[k]![0])}
                    <br />
                    {say(s, ends[k]![1])}
                  </span>
                ))}
                {hi > lo &&
                  [
                    { v: hi, y: PAD.top },
                    { v: lo, y: height - PAD.bottom },
                  ].map(({ v, y }) => (
                    <span key={y} className="absolute right-0 -translate-y-1/2" style={{ top: y }}>
                      <SwapText value={`${on.id} ${v}`} className="inline-block whitespace-nowrap">
                        {say(on, v)}
                      </SwapText>
                    </span>
                  ))}
              </div>
            )}
          </div>
          <ChartDataTable caption={typeof title === "string" ? title : "Figures"} head={["", ...stats.map((s) => s.label)]} rows={names.map((name, i) => ({ key: `${i}`, cells: [name, ...stats.map((s, k) => say(s, tails[k]![i]!))] }))} />
        </>
      )}
    </section>
  );
}

export default SharedLineStats;
