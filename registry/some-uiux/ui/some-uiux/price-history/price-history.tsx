"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cn, dateText, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ChartDataTable, ChartTooltip, PLOT_FOCUS, TipRow, playSpring, useHeld, useWidth } from "@/components/ui/some-uiux/chart/chart-parts";
import { SERIES_COLORS, linear, niceTicks } from "@/components/ui/some-uiux/chart/chart-utils";
import { currencyInfo } from "@/components/ui/some-uiux/money-input/money-input-utils";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DAY_MS, bestSpans, cutSpans, dateTicks, judgePrice, priceAt, priceStep, spansOf, stepPath, timeOf, type PriceJudgement, type PriceShop, type PriceSpan } from "./price-history-utils";

export * from "./price-history-utils";

export interface PriceRange {
  /** Any id, such as "90d". */
  id: string;
  /** On the switch: "90 days". */
  label: string;
  /** Days back from now. Null: from the first price. */
  days: number | null;
  /** In a sentence: "the last 90 days". */
  words: string;
}

export interface PriceHistoryProps {
  /** One or more shops with their price changes. None, or none with a price, says that there is nothing to show yet. */
  shops: readonly PriceShop[];
  /** What it is, over the price. */
  title: ReactNode;
  /** Names the chart for screen readers, such as "Price of the kettle". */
  label: string;
  /** The moment the prices were last looked at, ms since epoch or an ISO date. Default the latest change. */
  now?: number | string;
  /** ISO 4217 code. Default "EUR". Prices are in its minor units: cents, or yen. */
  currency?: string;
  locale?: string;
  /** Ranges to switch between. One that would show no more than the one before it is left out. */
  ranges?: readonly PriceRange[];
  defaultRange?: string;
  onRangeChange?: (id: string) => void;
  /** Saves the price somebody wants to be told about, or null when they no longer do. A promise shows a spinner; a rejection says that it did not work. Without it there is no target line. */
  onWatch?: (price: number | null) => void | Promise<void>;
  /** The saved target, in minor units. */
  watching?: number | null;
  defaultWatching?: number | null;
  /** Height of the plot in px. Default 240. */
  height?: number;
  className?: string;
}

export const PRICE_RANGES: readonly PriceRange[] = [
  { id: "30d", label: "30 days", days: 30, words: "the last 30 days" },
  { id: "90d", label: "90 days", days: 90, words: "the last 90 days" },
  { id: "1y", label: "1 year", days: 365, words: "the last year" },
  { id: "all", label: "All", days: null, words: "all this time" },
];

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
// The palette without its grey, which would read as a shop that is switched off.
const COLORS = [SERIES_COLORS[0]!, SERIES_COLORS[3]!, SERIES_COLORS[2]!, SERIES_COLORS[4]!, SERIES_COLORS[1]!];
const TOP = 26;
const BOTTOM = 28;
const TAG: Partial<Record<PriceJudgement["verdict"], { text: string; className: string }>> = {
  lowest: { text: "Lowest", className: "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300" },
  low: { text: "Low", className: "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300" },
  usual: { text: "Usual", className: "bg-muted text-foreground" },
  steady: { text: "Unchanged", className: "bg-muted text-foreground" },
  high: { text: "High", className: "bg-amber-500/14 text-amber-800 dark:text-amber-300" },
  highest: { text: "Highest", className: "bg-amber-500/14 text-amber-800 dark:text-amber-300" },
};

interface Frame {
  from: number;
  to: number;
  lo: number;
  hi: number;
}

export function PriceHistory({ shops, title, label, now: nowProp, currency = "EUR", locale = "en-US", ranges = PRICE_RANGES, defaultRange, onRangeChange, onWatch, watching: watchingProp, defaultWatching = null, height = 240, className }: PriceHistoryProps) {
  const uid = useId();
  const info = currencyInfo(currency, locale);
  const unit = 10 ** info.digits;
  const money = (minor: number) => info.full.format(minor / unit);
  /** Without .00 on round prices, for the axis and the marks. */
  const short = (minor: number) => (minor % unit ? info.full : info.whole).format(minor / unit);
  const date = (t: number, year = true) => dateText(new Intl.DateTimeFormat(locale, { timeZone: "UTC", day: "numeric", month: "short", ...(year && { year: "numeric" }) }), new Date(t));

  const now = useMemo(() => {
    const given = nowProp === undefined ? NaN : timeOf(nowProp);
    if (Number.isFinite(given)) return given;
    const all = shops.flatMap((s) => s.points.map((p) => timeOf(p.at))).filter(Number.isFinite);
    return all.length ? all.reduce((a, b) => Math.max(a, b)) : 0;
  }, [nowProp, shops]);

  const lines = useMemo(() => shops.map((shop, i) => ({ shop, color: COLORS[i % COLORS.length]!, spans: spansOf(shop, now) })), [shops, now]);
  const [off, setOff] = useState<readonly string[]>([]);
  const on = lines.filter((l) => !off.includes(l.shop.id));
  const shown = on.length ? on : lines;
  const shownKey = shown.map((l) => l.shop.id).join("\n");
  // `shown` is made anew on every render; its content only changes with the data and the shops picked.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const best = useMemo(() => bestSpans(shown.map((l) => l.spans)), [lines, shownKey]);
  const start = lines.reduce((min, l) => Math.min(min, l.spans[0]?.from ?? Infinity), Infinity);
  const any = start < Infinity;

  /* ── Range ── */
  const age = any ? (now - start) / DAY_MS : 0;
  const offered = ranges.filter((r, i) => r.days === null ? !ranges.some((o, j) => j < i && o.days !== null && o.days >= age) : i === 0 || !ranges.slice(0, i).some((o) => o.days !== null && o.days >= age));
  const [picked, setPicked] = useState(defaultRange);
  const range = offered.find((r) => r.id === picked) ?? offered.at(-1) ?? { id: "", label: "", days: null, words: "all this time" };
  const from = any ? (range.days === null ? start : Math.max(start, now - range.days * DAY_MS)) : 0;
  const cut = useMemo(() => cutSpans(best, from, now), [best, from, now]);
  const judged = useMemo(() => judgePrice(cut, now), [cut, now]);
  const words = range.days === null || from === start ? `since ${date(start)}` : `in ${range.words}`;
  const ofTime = range.days === null || from === start ? "the time" : range.words;

  /* ── Target ── */
  const [ownWatching, setOwnWatching] = useState<number | null>(defaultWatching);
  const watching = watchingProp !== undefined ? watchingProp : ownWatching;
  /** What the hand or the field has set. Until then the line waits a little under the lowest price. */
  const [draft, setDraft] = useState<number | null>(null);
  const low = judged.low?.price ?? 0;
  const high = judged.high?.price ?? 0;
  const step = priceStep(low || high || 1);
  const suggested = Math.max(step, Math.round((low * 0.97) / step) * step);
  const target = draft ?? watching ?? suggested;
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const save = async (price: number | null) => {
    setFailed(false);
    try {
      const answer = onWatch?.(price);
      if (answer) {
        setSaving(true);
        await answer;
      }
      if (watchingProp === undefined) setOwnWatching(price);
      // A target that was moved on while this one was being saved stays where it was put.
      setDraft((d) => (d !== null && d !== price ? d : price === null ? target : null));
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };
  const current = judged.now?.price ?? null;
  const reached = current !== null && current <= (watching ?? -1);

  /* ── The plot ── */
  const [plot, width] = useWidth<HTMLDivElement>();
  // The scale follows the target only when it is let go, or it would run away under the hand.
  const [held, setHeld] = useState<number | null>(null);
  const scaleTarget = onWatch ? (held ?? target) : low;
  const top = useMemo(() => shown.reduce((m, l) => cutSpans(l.spans, from, now).reduce((n, s) => Math.max(n, s.price), m), 0), [shown, from, now]);
  const goal = useMemo<Frame>(() => {
    const bottom = Math.min(low || top, scaleTarget);
    const room = Math.max((top - bottom) * 0.12, top * 0.02, 1);
    const to = now > from ? now : from + DAY_MS;
    return { from: now > from ? from : from - DAY_MS, to, lo: Math.max(0, bottom - room * 1.6), hi: top + room };
  }, [low, top, scaleTarget, from, now]);
  const [frame, setFrame] = useState<Frame | null>(null);
  const drawn = useRef<Frame | null>(null);
  useEffect(() => {
    const was = drawn.current;
    if (!any) {
      drawn.current = null;
      return;
    }
    // The first prices are simply there; after that the lines glide to a new range or scale.
    if (!was || held !== null) {
      drawn.current = goal;
      const id = requestAnimationFrame(() => setFrame(goal));
      return () => cancelAnimationFrame(id);
    }
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    return playSpring((t) => {
      const next = t >= 1 ? goal : { from: mix(was.from, goal.from, t), to: mix(was.to, goal.to, t), lo: mix(was.lo, goal.lo, t), hi: mix(was.hi, goal.hi, t) };
      drawn.current = next;
      setFrame(next);
    });
  }, [goal, any, held]);
  const f = any ? (frame ?? goal) : goal;

  const ticks = niceTicks(f.lo / unit, f.hi / unit, height < 200 ? 3 : 5).map((t) => t * unit).filter((t) => t >= f.lo && t <= f.hi);
  const left = Math.max(...ticks.map((t) => short(t).length), 3) * 6.8 + 10;
  const right = 6;
  const x = linear(f.from, f.to, left, Math.max(left + 1, width - right));
  const y = linear(f.lo, f.hi, height - BOTTOM, TOP);
  const dates = dateTicks(f.from, f.to, Math.max(1, Math.floor((width - left) / 60)));
  const tickText = (t: (typeof dates)[number]) => dateText(new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...(t.unit === "day" ? { day: "numeric", month: "short" } : t.unit === "year" ? { year: "numeric" } : { month: "short" }) }), new Date(t.at));

  /* ── Reading a day ── */
  const [read, setRead] = useState<{ t: number; keys: boolean } | null>(null);
  const heldT = useHeld(read?.t ?? null);
  const at = (e: PointerEvent) => {
    const r = plot.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / (r.width || 1)) * width;
    const t = f.from + ((px - left) / Math.max(1, width - right - left)) * (f.to - f.from);
    setRead({ t: Math.max(from, Math.min(now, t)), keys: false });
  };
  // Left and Right go from one change to the next: nothing happens in between.
  const changes = useMemo(() => [...new Set([from, ...shown.flatMap((l) => cutSpans(l.spans, from, now).flatMap((s) => [s.from, s.to])), now])].sort((a, b) => a - b), [shown, from, now]);
  const onPlotKey = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const t = read?.t ?? now;
    const to = e.key === "ArrowLeft" ? changes.findLast((c) => c < t - 1) : e.key === "ArrowRight" ? changes.find((c) => c > t + 1) : e.key === "Home" ? changes[0] : e.key === "End" ? changes.at(-1) : undefined;
    if (e.key === "Escape") return setRead(null);
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    setRead({ t: to ?? t, keys: true });
  };
  const readings = heldT === null ? [] : shown.map((l) => ({ ...l, price: priceAt(l.spans, heldT) }));
  const readBest = heldT === null ? null : priceAt(best, heldT);

  /* ── Dragging the target ── */
  const priceFrom = (clientY: number) => {
    const r = plot.current!.getBoundingClientRect();
    const py = ((clientY - r.top) / (r.height || 1)) * height;
    const raw = f.lo + ((height - BOTTOM - py) / (height - BOTTOM - TOP)) * (f.hi - f.lo);
    return Math.max(step, Math.min(Math.floor(f.hi / step) * step, Math.max(Math.ceil(f.lo / step) * step, Math.round(raw / step) * step)));
  };
  // Prices can come in during a drag: the hand is read on the scale of now.
  const latest = useRef(priceFrom);
  useEffect(() => {
    latest.current = priceFrom;
  });
  const onGrab = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const el: HTMLDivElement = e.currentTarget;
    el.focus({ preventScroll: true });
    const before = draft;
    // Where on the handle it was taken, so it does not jump to the pointer.
    const off = e.clientY - (plot.current!.getBoundingClientRect().top + y(target));
    const id = e.pointerId;
    el.setPointerCapture(id);
    setHeld(target);
    setRead(null);
    const end = new AbortController();
    const { signal } = end;
    el.addEventListener("pointermove", (m) => m.pointerId === id && setDraft(latest.current(m.clientY - off)), { signal });
    const done = (m: globalThis.PointerEvent, back: boolean) => {
      if (m.pointerId !== id) return;
      end.abort();
      if (back) setDraft(before);
      setHeld(null);
    };
    el.addEventListener("pointerup", (m) => done(m, false), { signal });
    el.addEventListener("pointercancel", (m) => done(m, true), { signal });
  };
  const onTargetKey = (e: KeyboardEvent) => {
    const by = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: step * 10, PageDown: -step * 10 }[e.key];
    if (by === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    setDraft(Math.max(step, target + by));
  };

  const sentence = (): string => {
    const { verdict, low: l, high: h, less, more } = judged;
    const it = shown.length > 1 ? "the best price" : "it";
    const It = shown.length > 1 ? "The best price" : "It";
    const percent = (v: number) => `${Math.min(99, Math.max(1, Math.round(v * 100)))}%`;
    if (verdict === "none") return best.length ? `Not for sale ${words}.` : "No prices yet.";
    if (verdict === "unsold") return `Nobody sells it right now. The last price was ${money(cut.at(-1)!.price)} on ${date(cut.at(-1)!.to)}.`;
    if (verdict === "single") return best.length > 1 ? `The same price ${words}.` : `The only price so far, since ${date(best[0]!.from)}.`;
    if (verdict === "steady") return `The same price ${words}, whenever it was for sale.`;
    if (verdict === "lowest") return more > 0.98 && judged.now!.from > now - 7 * DAY_MS ? `It has never been lower ${words}.` : `The lowest price ${words}. ${It} was higher for ${percent(more)} of ${ofTime}.`;
    if (verdict === "low") return `Lower than usual: ${it} was higher for ${percent(more)} of ${ofTime}. The lowest was ${money(l!.price)}, until ${date(l!.to)}.`;
    if (verdict === "usual") return `About what it usually costs. ${It} was ${money(l!.price)} at best, until ${date(l!.to)}.`;
    if (verdict === "highest") return `${shown.length > 1 ? "The best price was never higher" : "The highest price"} ${words}. It was lower for ${percent(less)} of ${ofTime}.`;
    return `Higher than usual: ${it} was lower for ${percent(less)} of ${ofTime}. The highest was ${money(h!.price)}.`;
  };

  const tag = TAG[judged.verdict];
  const nowShop = lines.find((l) => l.shop.id === judged.now?.shop)?.shop;
  /** A mark on the line: its label keeps inside the plot. */
  const mark = (span: PriceSpan, under: boolean) => {
    const cx = Math.max(left, Math.min(width - right, x(Math.max(span.from, Math.min(span.to, (span.from + span.to) / 2)))));
    const cy = y(span.price);
    const text = short(span.price);
    const half = (text.length + 8) * 3.1;
    const tx = Math.max(left + half, Math.min(width - right - half, cx));
    return (
      <g>
        <circle cx={cx} cy={cy} r={4} fill="var(--card)" stroke="var(--foreground)" strokeWidth={2} />
        <text x={tx} y={under ? cy + 19 : cy - 11} textAnchor="middle" className="fill-foreground text-[12px] font-medium" stroke="var(--card)" strokeWidth={4} paintOrder="stroke">
          {under ? "Low" : "High"} {text}
        </text>
      </g>
    );
  };
  const spread = high - low;

  return (
    <section data-slot="price-history" aria-label={label} className={cn("@container w-full min-w-0 rounded-2xl border border-border bg-card text-card-foreground shadow-xs", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 p-5 pb-4">
        <div className="min-w-0 flex-1 basis-72">
          <h3 className="text-[14px] font-medium text-muted-foreground">{title}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-[30px] leading-9 font-semibold tracking-tight tabular-nums">{current !== null ? money(current) : any ? "Not for sale" : "No price"}</span>
            {tag && current !== null && <span className={cn("rounded-full px-2 py-0.5 text-[12.5px] font-medium", tag.className)}>{tag.text}</span>}
          </p>
          <p role="status" className="mt-1 max-w-[62ch] text-[13.5px] leading-relaxed text-pretty text-muted-foreground">
            {nowShop && lines.length > 1 && <>At {nowShop.name}. </>}
            {sentence()}
          </p>
        </div>
        {offered.length > 1 && any && (
          <SegmentedControl
            size="sm"
            aria-label="Range"
            className="flex-none"
            options={offered.map((r) => ({ value: r.id, label: r.label }))}
            value={range.id}
            onValueChange={(id) => {
              setPicked(id);
              setRead(null);
              onRangeChange?.(id);
            }}
          />
        )}
      </div>

      {any && current !== null && spread > 0 && (
        <div aria-hidden="true" dir="ltr" className="mx-5 mb-3 flex items-center gap-3 text-[12px] text-muted-foreground tabular-nums">
          <span>{short(low)}</span>
          <span className="relative h-1.5 flex-1 rounded-full bg-[linear-gradient(to_right,color-mix(in_srgb,#10b981_55%,var(--muted)),var(--muted)_50%,color-mix(in_srgb,#f59e0b_60%,var(--muted)))]">
            <span className="absolute top-1/2 size-3.5 -translate-1/2 rounded-full border-[3px] border-card bg-foreground shadow-[0_0_0_1px_var(--border)] transition-[left] duration-(--su-dur-glide) ease-(--su-ease-glide) motion-reduce:transition-none" style={{ left: `${((current - low) / spread) * 100}%` }} />
          </span>
          <span>{short(high)}</span>
        </div>
      )}

      {any ? (
        <div className="px-5">
          <div
            ref={plot}
            role="group"
            tabIndex={0}
            aria-roledescription="price chart"
            aria-label={`${label}. Left and right arrows move between price changes.`}
            className={cn("relative touch-pan-y rounded-lg select-none", PLOT_FOCUS)}
            style={{ height }}
            onPointerMove={(e) => held === null && !(e.target as Element).closest("[role=slider]") && at(e)}
            onPointerDown={(e) => !(e.target as Element).closest("[role=slider]") && at(e)}
            onPointerLeave={() => setRead(null)}
            onPointerCancel={() => setRead(null)}
            onKeyDown={onPlotKey}
            onBlur={() => setRead((r) => (r?.keys ? null : r))}
          >
            {width > 0 && (
              <svg width={width} height={height} aria-hidden="true" className="absolute inset-0 overflow-hidden text-[12px] tabular-nums">
                <clipPath id={`${uid}-clip`}>
                  <rect x={left} y={0} width={Math.max(0, width - left)} height={height - BOTTOM + 4} />
                </clipPath>
                {ticks.map((t) => (
                  <g key={t}>
                    <line x1={left} x2={width - right} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeOpacity={0.7} />
                    {/* The target stands on the axis like one of its numbers, and takes the place of the one it covers. */}
                    {!(onWatch && Math.abs(y(t) - y(target)) < 20) && (
                      <text x={left - 8} y={y(t) + 4} textAnchor="end" className="fill-muted-foreground">
                        {short(t)}
                      </text>
                    )}
                  </g>
                ))}
                {dates.map((t) => {
                  const px = x(t.at);
                  // A date that would run over the edge is left out.
                  if (px < left + 12 || px > width - 22) return null;
                  return (
                    <text key={t.at} x={px} y={height - 8} textAnchor="middle" className={t.unit === "year" ? "fill-foreground" : "fill-muted-foreground"}>
                      {tickText(t)}
                    </text>
                  );
                })}
                <g clipPath={`url(#${uid}-clip)`} fill="none" strokeLinejoin="round" strokeLinecap="round">
                  {/* The best price at every moment is drawn full; a shop that asked more steps back. */}
                  {shown.map((l) => (
                    <path key={l.shop.id} d={stepPath(l.spans, x, y)} stroke={l.color} strokeWidth={1.5} strokeOpacity={shown.length > 1 ? 0.4 : 1} />
                  ))}
                  {shown.map((l) => (
                    <path key={l.shop.id} d={stepPath(best.filter((s) => s.shop === l.shop.id), x, y)} stroke={l.color} strokeWidth={2.25} />
                  ))}
                  {/* A price that was only just set has no length to draw. */}
                  {shown.map((l) => {
                    const last = l.spans.at(-1);
                    return last && last.to >= now ? <circle key={l.shop.id} cx={x(now)} cy={y(last.price)} r={3.5} fill={l.color} stroke="none" /> : null;
                  })}
                </g>
                {onWatch && <line x1={left} x2={width - right} y1={y(target)} y2={y(target)} stroke="var(--foreground)" strokeWidth={1.25} strokeDasharray={watching === target ? undefined : "4 4"} />}
                {spread > 0 && judged.low && judged.high && (
                  <>
                    {mark(judged.high, false)}
                    {mark(judged.low, true)}
                  </>
                )}
                {read && (
                  <>
                    <line x1={x(read.t)} x2={x(read.t)} y1={TOP - 14} y2={height - BOTTOM} stroke="var(--foreground)" strokeOpacity={0.35} />
                    {readings.map((r) => r.price !== null && <circle key={r.shop.id} cx={x(read.t)} cy={y(r.price)} r={4} fill={r.color} stroke="var(--card)" strokeWidth={2} />)}
                  </>
                )}
              </svg>
            )}
            {onWatch && width > 0 && (
              <div
                role="slider"
                tabIndex={0}
                aria-label="Target price"
                aria-orientation="vertical"
                aria-valuemin={step}
                aria-valuemax={Math.max(target, Math.floor(f.hi))}
                aria-valuenow={target}
                aria-valuetext={money(target)}
                onPointerDown={onGrab}
                onKeyDown={onTargetKey}
                className={cn("absolute left-0 z-10 flex h-7 -translate-y-1/2 cursor-ns-resize touch-none items-center gap-1 rounded-full border border-foreground bg-card ps-1.5 pe-2.5 text-[12.5px] font-semibold tabular-nums shadow-sm after:absolute after:-inset-2 after:content-['']", held !== null && "bg-foreground text-background", focusRing)}
                style={{ top: y(target) }}
              >
                <svg {...S} className="size-3.5">
                  <path d="m5 6.25 3-3 3 3M5 9.75l3 3 3-3" />
                </svg>
                {short(target)}
              </div>
            )}
            <ChartTooltip anchor={read && width > 0 ? { x: x(read.t), y: height / 2 - 10 } : null} bounds={{ width, height }} instant={read?.keys}>
              {heldT !== null && (
                <div className="grid gap-1">
                  <div className="font-medium">{date(heldT)}</div>
                  {readings.map((r) => (
                    <TipRow key={r.shop.id} color={r.color} name={r.shop.name} value={r.price === null ? "Not for sale" : money(r.price)} active={r.price !== null && r.price === readBest} dim={r.price === null} />
                  ))}
                </div>
              )}
            </ChartTooltip>
          </div>
          <p className="sr-only" aria-live="polite">
            {read?.keys && `${date(read.t)}: ${readings.map((r) => `${r.shop.name} ${r.price === null ? "not for sale" : money(r.price)}`).join(", ")}`}
          </p>
          {width > 0 && <ChartDataTable caption={label} head={["From", "Until", "Shop", "Price"]} rows={shown.flatMap((l) => cutSpans(l.spans, from, now).slice(-60).map((s) => ({ key: `${l.shop.id}-${s.from}`, cells: [date(s.from), date(s.to), l.shop.name, money(s.price)] })))} />}
        </div>
      ) : (
        <div className="mx-5 mb-5 grid place-items-center rounded-xl border border-dashed border-border px-6 text-center text-[13.5px] text-pretty text-muted-foreground" style={{ height: height - 40 }}>
          The line starts with the first price that comes in.
        </div>
      )}

      {any && (lines.length > 1 || lines[0]?.shop.href) && (
        <ul aria-label="Shops" className="mx-5 mt-3 divide-y divide-border border-t border-border text-[13.5px]">
          {[...lines].sort((a, b) => (priceAt(a.spans, now) ?? Infinity) - (priceAt(b.spans, now) ?? Infinity)).map((l) => {
            const price = priceAt(l.spans, now);
            const active = shown.includes(l);
            const name = (
              <>
                <span aria-hidden="true" className={cn("h-0.5 w-4 flex-none rounded-full transition-opacity duration-(--su-dur-fast)", !active && "opacity-30")} style={{ background: l.color }} />
                <span className={cn("min-w-0 truncate", !active && "text-muted-foreground line-through")}>{l.shop.name}</span>
              </>
            );
            return (
              <li key={l.shop.id} className="flex min-h-11 items-center gap-3">
                {lines.length > 1 ? (
                  <button type="button" aria-pressed={active} disabled={active && shown.length === 1} onClick={() => setOff((o) => (active ? [...lines.filter((x) => !shown.includes(x)).map((x) => x.shop.id), l.shop.id] : o.filter((id) => id !== l.shop.id)))} className={cn("-ms-1.5 flex min-w-0 items-center gap-2.5 rounded-md px-1.5 py-1.5 enabled:cursor-pointer enabled:hover:bg-[color-mix(in_srgb,var(--muted)_60%,transparent)]", focusRing)}>
                    {name}
                  </button>
                ) : (
                  <span className="flex min-w-0 items-center gap-2.5">{name}</span>
                )}
                <span className={cn("ms-auto flex-none tabular-nums", price === null ? "text-muted-foreground" : "font-medium")}>{price === null ? "Not for sale" : money(price)}</span>
                {lines.some((x) => x.shop.href) &&
                  (l.shop.href ? (
                    <a href={l.shop.href} target="_blank" rel="noopener noreferrer" aria-label={`${l.shop.name}, opens in a new tab`} className={cn("-me-1.5 grid size-8 flex-none place-items-center rounded-md text-muted-foreground hover:bg-[color-mix(in_srgb,var(--muted)_60%,transparent)] hover:text-foreground [&_svg]:size-4", focusRing)}>
                      <svg {...S}>
                        <path d="M5.5 10.5l5-5M6.5 5.5h4v4" />
                      </svg>
                    </a>
                  ) : (
                    <span className="-me-1.5 w-8 flex-none" />
                  ))}
              </li>
            );
          })}
        </ul>
      )}

      {onWatch && any && (
        <div className={cn("mt-1 border-t border-border px-5 py-4", !(lines.length > 1 || lines[0]?.shop.href) && "mt-4")}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 text-[13.5px]">
            <span id={`${uid}-target`} className="flex-none">
              Tell me when it costs
            </span>
            <NumberField
              aria-labelledby={`${uid}-target`}
              className="w-36 flex-none"
              stepper="split"
              value={target / unit}
              min={1 / unit}
              step={step / unit}
              locale={locale}
              formatOptions={{ style: "currency", currency, currencyDisplay: "narrowSymbol" }}
              onValueChange={(v) => v !== null && setDraft(Math.round(v * unit))}
              incrementLabel="Higher target"
              decrementLabel="Lower target"
            />
            <span>or less</span>
            <span className="ms-auto flex items-center gap-2">
              {watching !== null && (
                <Button variant="ghost" onClick={() => void save(null)} disabled={saving}>
                  Stop
                </Button>
              )}
              {watching !== target && (
                <Button loading={saving} onClick={() => void save(target)}>
                  {watching === null ? "Tell me" : "Change it"}
                </Button>
              )}
            </span>
          </div>
          <p role="status" className={cn("mt-2 min-h-5 text-[13px]", failed ? "text-red-700 dark:text-red-300" : reached ? "font-medium text-emerald-800 dark:text-emerald-300" : "text-muted-foreground")}>
            {failed
              ? "That was not saved. Try again."
              : reached
                ? `It is there: ${money(current!)}${nowShop ? ` at ${nowShop.name}` : ""}.`
                : watching !== null
                  ? `You will hear from us at ${money(watching)} or less.`
                  : current !== null && target >= current
                    ? "It already costs that. Set a lower price to wait for."
                    : current !== null
                      ? `That is ${money(current - target)} less than today.`
                      : "You hear from us when it is for sale at that price."}
          </p>
        </div>
      )}
      {!(onWatch && any) && any && <div className="h-4" />}
    </section>
  );
}

export default PriceHistory;
