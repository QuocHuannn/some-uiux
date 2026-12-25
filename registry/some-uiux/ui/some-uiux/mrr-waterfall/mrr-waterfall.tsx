"use client";
/** @registry name="mrr-waterfall" type="block" title="MRR Waterfall" description="Recurring revenue walked from the opening figure to the closing one: new customers, upgrades and win-backs step it up, downgrades and cancellations step it down, on an axis fitted to the levels with break marks on the totals. Switching month or quarter springs every bar and the axis; an indexed view sets the opening to 100; choosing a bar fills a side list with its biggest customers. Closing MRR, net retention, quick ratio and accounts lost sit above the chart." */

/*
 * MRR Waterfall. Bars are computed from each period's starting MRR and movements (contraction and churn count down), so
 * the bridge always closes. Every period gets the same bars, in bridge order, so a period switch is one critically damped
 * spring from what is drawn to the new levels and axis; a second switch mid-flight starts from where the bars are. The
 * bars are a radio group: arrows move the selection (wrapping), Home and End jump, and the panel beside or under the
 * chart shows the biggest customers in the chosen bar, or a list of the movements for the opening and closing bars. Mouse hover
 * only tints a column; touch taps select. Reduced motion: values land at once.
 */

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { MotionStyle, SwapText, TickNumber } from "@/lib/some-uiux/motion";
import { SegmentedControl } from "../segmented-control";
import { CHART_SURFACE, ChartDataTable, playSpring, useWidth } from "../chart/chart-parts";
import { SERIES_COLORS } from "../chart/chart-utils";
import {
  accountRows,
  axisOf,
  barsOf,
  countNoun,
  fullMoney,
  isLoss,
  kindsOf,
  movementOf,
  moveName,
  moveShort,
  moveText,
  pctText,
  ratiosOf,
  unitText,
  type MrrBar,
  type MrrBarKey,
  type MrrPeriod,
  type MrrUnit,
} from "./mrr-waterfall-utils";

export type { MrrAccount, MrrBarKey, MrrMoveKind, MrrMovement, MrrPeriod, MrrUnit } from "./mrr-waterfall-utils";
export { endMrr, ratiosOf } from "./mrr-waterfall-utils";

export interface MrrWaterfallProps {
  periods: MrrPeriod[];
  /** Controlled period id. */
  period?: string;
  /** Default: the last period. */
  defaultPeriod?: string;
  onPeriodChange?: (id: string) => void;
  /** Controlled selected bar: "start", "end" or a movement kind. */
  selected?: MrrBarKey;
  /** Default: the first movement. */
  defaultSelected?: MrrBarKey;
  onSelectedChange?: (key: MrrBarKey) => void;
  /** Money, or every value as a share of the starting MRR. Controlled. */
  unit?: MrrUnit;
  defaultUnit?: MrrUnit;
  onUnitChange?: (unit: MrrUnit) => void;
  /** Symbol before every amount. Default "$". */
  currency?: string;
  /** Accounts listed per movement before the rest fold into one row. Default 5. */
  accountLimit?: number;
  title?: ReactNode;
  /** Under the title. Default: the period's caption. */
  description?: ReactNode;
  className?: string;
}

const GAIN = SERIES_COLORS[2]!;
const LOSS = SERIES_COLORS[4]!;
const TOTAL = "color-mix(in oklab, var(--foreground) 78%, var(--card))";
const TONE = { up: "text-emerald-700 dark:text-emerald-400", down: "text-red-700 dark:text-red-400", flat: "text-muted-foreground" };
const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70";
const UNITS = [
  { value: "currency", label: "Amount" },
  { value: "percent", label: "Indexed" },
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

interface Drawn {
  bars: MrrBar[];
  lo: number;
  hi: number;
  /** Taken from the target as is; they glide with the drawn domain. */
  ticks: number[];
  broken: boolean;
  unit: MrrUnit;
}

function Arrow({ dir }: { dir: "up" | "down" | "flat" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 flex-none" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      {dir === "flat" ? <path d="M3 8h10m-3-3 3 3-3 3" /> : dir === "up" ? <path d="M4.5 11.5 11.5 4.5M6 4.5h5.5V10" /> : <path d="m4.5 4.5 7 7M6 11.5h5.5V6" />}
    </svg>
  );
}

/** Opening to closing MRR as floating bars per movement, with a period switch and a customer list for the chosen bar. */
export function MrrWaterfall({
  periods,
  period: periodProp,
  defaultPeriod,
  onPeriodChange,
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  unit: unitProp,
  defaultUnit = "currency",
  onUnitChange,
  currency = "$",
  accountLimit = 5,
  title = "Recurring revenue bridge",
  description,
  className,
}: MrrWaterfallProps) {
  const uid = useId();
  const kinds = useMemo(() => kindsOf(periods), [periods]);
  const keys = useMemo<MrrBarKey[]>(() => ["start", ...kinds, "end"], [kinds]);

  const [ownPeriod, setOwnPeriod] = useState(defaultPeriod ?? "");
  const current = periods.find((p) => p.id === (periodProp ?? ownPeriod)) ?? periods[periods.length - 1];
  const [ownUnit, setOwnUnit] = useState<MrrUnit>(defaultUnit);
  const unit = unitProp ?? ownUnit;
  // Until somebody picks, the newest period and its first change are open: the periods can come after mount.
  const [ownSelected, setOwnSelected] = useState(defaultSelected);
  const wanted = selectedProp ?? ownSelected ?? kinds[0] ?? "start";
  // A key that is not in the bridge (a kind no period has) falls back to the first bar.
  const selected: MrrBarKey = keys.includes(wanted) ? wanted : (keys[0] ?? "start");
  const selIdx = Math.max(0, keys.indexOf(selected));

  const target = useMemo<Drawn | null>(() => {
    if (!current) return null;
    const bars = barsOf(current, kinds, unit);
    return { bars, ...axisOf(bars), unit };
  }, [current, kinds, unit]);

  // Bars and axis glide on one spring from what is drawn to the new figures; nothing plays on first render.
  const [drawn, setDrawn] = useState<Drawn | null>(target);
  const drawnRef = useRef<Drawn | null>(target);
  useEffect(() => {
    const from = drawnRef.current;
    if (!target || from === target) return;
    if (!from || from.bars.length !== target.bars.length) {
      drawnRef.current = target;
      setDrawn(target);
      return;
    }
    // A unit switch has no common value scale: bars glide as shares of the axis onto the new one, labels show the new values.
    const sameUnit = from.unit === target.unit;
    const across = (v: number, a: Drawn) => (v - a.lo) / (a.hi - a.lo || 1);
    const back = (f: number) => target.lo + f * (target.hi - target.lo);
    return playSpring((t) => {
      const next: Drawn =
        t >= 1
          ? target
          : sameUnit
            ? {
                ...target,
                lo: lerp(from.lo, target.lo, t),
                hi: lerp(from.hi, target.hi, t),
                bars: target.bars.map((b, i) => ({ ...b, from: lerp(from.bars[i]!.from, b.from, t), to: lerp(from.bars[i]!.to, b.to, t), value: lerp(from.bars[i]!.value, b.value, t) })),
              }
            : {
                ...target,
                bars: target.bars.map((b, i) => ({ ...b, from: back(lerp(across(from.bars[i]!.from, from), across(b.from, target), t)), to: back(lerp(across(from.bars[i]!.to, from), across(b.to, target), t)) })),
              };
      drawnRef.current = next;
      setDrawn(next);
    });
  }, [target]);
  const shown = drawn && target && drawn.bars.length === target.bars.length ? drawn : target;

  const [announce, setAnnounce] = useState("");
  const ratios = current ? ratiosOf(current) : null;

  const describeBar = (key: MrrBarKey, p: MrrPeriod, u: MrrUnit): string => {
    const r = ratiosOf(p);
    if (key === "start") return `Opening MRR, ${p.startLabel}: ${fullMoney(p.startMrr, currency)}${p.startAccounts ? `, ${p.startAccounts.toLocaleString("en-US")} paying customers` : ""}.`;
    if (key === "end") return `MRR at close, ${p.endLabel}: ${fullMoney(r.end, currency)}, ${r.change < 0 ? "down" : "up"} ${fullMoney(Math.abs(r.change), currency)} or ${Math.abs(r.growth * 100).toFixed(1)} percent.`;
    const m = movementOf(p, key);
    const amount = (isLoss(key) ? -1 : 1) * m.amount;
    return `${moveName(m)}: ${moveText(amount, p.startMrr, u, currency).replace("\u2212", "minus ").replace("+", "plus ")}${u === "percent" ? " of starting MRR" : ""}, ${m.count.toLocaleString("en-US")} ${countNoun(key, m.count)}.`;
  };

  const pickPeriod = (id: string) => {
    if (periodProp === undefined) setOwnPeriod(id);
    onPeriodChange?.(id);
    const p = periods.find((x) => x.id === id);
    if (!p) return;
    const r = ratiosOf(p);
    setAnnounce(`${p.label}, ${p.caption}. MRR went from ${fullMoney(p.startMrr, currency)} to ${fullMoney(r.end, currency)}, ${r.change < 0 ? "down" : "up"} ${Math.abs(r.growth * 100).toFixed(1)} percent.`);
  };
  const pickUnit = (v: string) => {
    const u = v as MrrUnit;
    if (unitProp === undefined) setOwnUnit(u);
    onUnitChange?.(u);
    setAnnounce(u === "percent" ? "Showing every move as a share of starting MRR." : "Showing amounts.");
  };
  const select = (key: MrrBarKey) => {
    if (selectedProp === undefined) setOwnSelected(key);
    if (key !== selected) onSelectedChange?.(key);
    if (current) setAnnounce(describeBar(key, current, unit));
  };

  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const onBarsKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = keys.length;
    const moves: Record<string, number> = { ArrowRight: selIdx + 1, ArrowDown: selIdx + 1, ArrowLeft: selIdx - 1, ArrowUp: selIdx - 1, Home: 0, End: n - 1 };
    if (!(e.key in moves) || n === 0) return;
    e.preventDefault();
    const i = (moves[e.key]! + n) % n;
    select(keys[i]!);
    buttons.current[i]?.focus();
  };

  const [chartRef, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  if (!current || !shown || !ratios) {
    return (
      <section aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-2xl border border-border bg-card p-4 text-card-foreground @md:p-5", className)}>
        <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
          {title}
        </h3>
        <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground">No revenue movements to show yet.</p>
      </section>
    );
  }

  // Chart geometry.
  const narrow = width > 0 && width < 480;
  const padL = unit === "percent" ? 40 : 48;
  const top = 22;
  const plotH = narrow ? 184 : 224;
  const bottom = 28;
  const H = top + plotH + bottom;
  const n = shown.bars.length;
  const slot = width > 0 ? (width - padL) / n : 0;
  const barW = Math.max(6, Math.min(44, slot * 0.6));
  const span = shown.hi - shown.lo || 1;
  const y = (v: number) => top + ((shown.hi - Math.max(shown.lo, Math.min(shown.hi, v))) / span) * plotH;
  const cx = (i: number) => padL + slot * (i + 0.5);
  const colorOf = (b: MrrBar) => (b.key === "start" || b.key === "end" ? TOTAL : b.value < 0 || isLoss(b.key) ? LOSS : GAIN);
  const tickFade = (v: number) => Math.min(1, Math.max(0, Math.min(y(v) - top + 6, top + plotH - y(v) + 6) / 6));

  const dir = ratios.change > 0.5 ? "up" : ratios.change < -0.5 ? "down" : "flat";
  const kpis = [
    { label: "Net retention", value: ratios.nrr, text: (v: number) => `${(v * 100).toFixed(1)}%` },
    { label: "Quick ratio", value: ratios.quick, text: (v: number) => v.toFixed(2), empty: "No losses" },
    ...(ratios.logoChurn !== null ? [{ label: "Accounts lost", value: ratios.logoChurn, text: (v: number) => `${(v * 100).toFixed(1)}%` }] : []),
  ];

  // The panel's content for the selected bar.
  const sel = selected;
  const selMove = sel === "start" || sel === "end" ? null : movementOf(current, sel);
  const selSigned = selMove ? (isLoss(selMove.kind) ? -1 : 1) * selMove.amount : 0;
  const list = selMove ? accountRows(selMove, accountLimit) : null;
  const panelKey = `${current.id}:${sel}:${unit}`;

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("@container w-full rounded-2xl border border-border bg-card text-card-foreground", className)}>
      <MotionStyle />
      <div className="flex flex-col gap-3 px-4 pt-4 @md:px-5 @md:pt-5">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="text-[15px] leading-6 font-medium tracking-[-0.01em]">
            {title}
          </h3>
          <p className="text-[13px] text-muted-foreground">{description ?? current.caption}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {periods.length > 1 && <SegmentedControl aria-label="Period" size="sm" value={current.id} onValueChange={pickPeriod} options={periods.map((p) => ({ value: p.id, label: <span className="block max-w-[8rem] truncate">{p.label}</span> }))} className="[&_button]:pointer-coarse:min-h-10" />}
          <SegmentedControl aria-label="Unit" size="sm" value={unit} onValueChange={pickUnit} options={UNITS} className="[&_button]:pointer-coarse:min-h-10" />
        </div>
      </div>

      <div className="grid grid-cols-1 @min-[800px]:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div className="min-w-0 px-4 pb-4 @md:px-5 @md:pb-5">
          {/* Headline and ratios */}
          <div className="pt-4">
            <p className="text-[13px] text-muted-foreground">MRR at close, {current.endLabel}</p>
            <p className="sr-only">
              {fullMoney(ratios.end, currency)}, {ratios.change < 0 ? "down" : "up"} {fullMoney(Math.abs(ratios.change), currency)} or {Math.abs(ratios.growth * 100).toFixed(1)} percent from {current.startLabel}.
            </p>
            <p aria-hidden="true" className="text-[26px] leading-8 font-medium tracking-[-0.02em]">
              <TickNumber value={ratios.end} format={(v) => fullMoney(v, currency)} />
            </p>
            <p aria-hidden="true" className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[13px]">
              <span className={cn("inline-flex items-center gap-1 font-medium tabular-nums", TONE[dir])}>
                <Arrow dir={dir} />
                {ratios.change >= 0 ? "+" : "\u2212"}
                {fullMoney(Math.abs(ratios.change), currency)}
                <span className="ml-1">{pctText(ratios.growth)}</span>
              </span>
              <span className="text-muted-foreground">from {current.startLabel}</span>
            </p>
          </div>
          <dl className={cn("mt-4 grid divide-x divide-border border-y border-border py-3", kpis.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
            {kpis.map((k, i) => (
              <div key={k.label} className={cn("min-w-0", i === 0 ? "pr-3" : "px-3")}>
                <dt className="text-[12px] leading-4 text-muted-foreground @min-[440px]:text-[12.5px]">{k.label}</dt>
                <dd className="mt-1 text-[15px] leading-5 font-medium tabular-nums @min-[440px]:text-[17px] @min-[440px]:leading-6">
                  {k.value === null ? <span className="text-[13px] font-normal text-muted-foreground">{k.empty ?? "None"}</span> : <SwapText value={k.text(k.value)}>{k.text(k.value)}</SwapText>}
                </dd>
              </div>
            ))}
          </dl>

          {/* Bridge */}
          <div ref={chartRef} className="relative mt-4 touch-pan-y" style={{ height: H }} onPointerLeave={() => setHover(null)}>
            {width > 0 && (
              <>
                <svg aria-hidden="true" width={width} height={H} className="absolute inset-0 block overflow-visible">
                  {shown.ticks.map((t) => (
                    <g key={t} style={{ opacity: tickFade(t) }}>
                      <line x1={padL} x2={width} y1={y(t)} y2={y(t)} stroke="currentColor" strokeOpacity={0.08} />
                      <text x={padL - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                        {unitText(t, unit, { currency, axis: true })}
                      </text>
                    </g>
                  ))}
                  <line x1={padL} x2={width} y1={top + plotH} y2={top + plotH} stroke="currentColor" strokeOpacity={0.2} />
                  {shown.bars.map((b, i) => {
                    const active = i === selIdx || i === hover;
                    return active ? <rect key={`c${b.key}`} x={cx(i) - slot / 2 + 2} y={top - 18} width={slot - 4} height={plotH + 18} rx={8} fill="currentColor" fillOpacity={i === selIdx ? 0.05 : 0.03} /> : null;
                  })}
                  {shown.bars.map((b, i) => {
                    const next = shown.bars[i + 1];
                    if (!next || b.key === "end") return null;
                    return <line key={`k${b.key}`} x1={cx(i) + barW / 2} x2={cx(i + 1) - barW / 2} y1={y(b.to)} y2={y(b.to)} stroke="var(--muted-foreground)" strokeOpacity={0.6} strokeDasharray="2 3" />;
                  })}
                  {shown.bars.map((b, i) => {
                    const total = b.key === "start" || b.key === "end";
                    const y0 = y(Math.max(b.from, b.to));
                    const y1 = y(Math.min(b.from, b.to));
                    const h = Math.max(1.5, y1 - y0);
                    const loss = !total && b.value < 0;
                    const label = total ? unitText(b.value, unit, { currency }) : unitText(b.value, unit, { currency, signed: true });
                    return (
                      <g key={b.key}>
                        <rect x={cx(i) - barW / 2} y={y0} width={barW} height={h} rx={2} fill={colorOf(b)} />
                        {total && shown.broken && h > 26 && <path d={`M${cx(i) - barW / 2 - 2},${top + plotH - 7}l${barW + 4},-7`} stroke={CHART_SURFACE} strokeWidth={3.5} />}
                        {(slot >= (narrow ? 33 : 38) || i === selIdx) && (
                          <text
                            x={cx(i)}
                            y={loss ? y0 + h + 13 : y0 - 6}
                            textAnchor="middle"
                            stroke={CHART_SURFACE}
                            strokeWidth={3}
                            paintOrder="stroke"
                            className={cn("font-medium tabular-nums", narrow ? "text-[10.5px]" : "text-[11.5px]", total ? "fill-foreground" : loss ? "fill-red-700 dark:fill-red-400" : "fill-emerald-700 dark:fill-emerald-400")}
                          >
                            {label}
                          </text>
                        )}
                        <text x={cx(i)} y={top + plotH + 18} textAnchor="middle" className={cn(narrow ? "text-[10.5px]" : "text-[11.5px]", i === selIdx ? "fill-foreground font-medium" : "fill-muted-foreground")}>
                          {b.key === "start" ? "Open" : b.key === "end" ? "Close" : moveShort(movementOf(current, b.key))}
                        </text>
                      </g>
                    );
                  })}
                  <rect x={cx(selIdx) - 10} y={top + plotH + 24} width={20} height={2} rx={1} className="fill-foreground transition-[x] duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none" />
                </svg>
                <div role="radiogroup" aria-label="MRR movements" className="absolute inset-y-0 right-0" style={{ left: padL }} onKeyDown={onBarsKey}>
                  {keys.map((key, i) => (
                    <button
                      key={key}
                      ref={(el) => {
                        buttons.current[i] = el;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={i === selIdx}
                      tabIndex={i === selIdx ? 0 : -1}
                      aria-label={describeBar(key, current, unit)}
                      onClick={() => select(key)}
                      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
                      className={cn("absolute inset-y-0 cursor-pointer rounded-lg", FOCUS)}
                      style={{ left: slot * i, width: slot }}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Accounts panel */}
        <aside aria-labelledby={`${uid}-panel`} className="min-w-0 border-t border-border px-4 py-4 @md:px-5 @min-[800px]:border-t-0 @min-[800px]:border-l @min-[800px]:pt-5">
          <div key={panelKey} className="motion-safe:animate-[su-m-arrive_var(--su-dur)_var(--su-ease-out)_backwards]">
            {selMove && list ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 id={`${uid}-panel`} className="flex items-center gap-2 text-[14px] leading-5 font-medium">
                      <span aria-hidden="true" className="size-2.5 flex-none rounded-[3px]" style={{ background: isLoss(selMove.kind) ? LOSS : GAIN }} />
                      {moveName(selMove)}
                    </h4>
                    <p className="text-[12.5px] text-muted-foreground tabular-nums">
                      {selMove.count.toLocaleString("en-US")} {countNoun(selMove.kind, selMove.count)}
                    </p>
                  </div>
                  <p className="text-[14px] leading-5 font-medium whitespace-nowrap tabular-nums">{moveText(selSigned, current.startMrr, unit, currency)}</p>
                </div>
                {list.rows.length === 0 && !list.rest ? (
                  <p className="mt-4 text-[13px] text-muted-foreground">No accounts moved this way in {current.label}.</p>
                ) : (
                  <ul aria-label={`Accounts behind ${moveName(selMove).toLowerCase()}`} className="mt-3">
                    {[...list.rows.map((a) => ({ id: a.id, name: a.name, detail: a.detail, amount: a.amount })), ...(list.rest ? [{ id: "rest", name: list.rows.length ? "Everyone else" : "Not listed by customer", detail: `${list.rest.count.toLocaleString("en-US")} more`, amount: list.rest.amount }] : [])].map((a, i) => (
                      <li key={a.id} className="border-b border-border py-2.5 last:border-b-0 motion-safe:animate-[su-m-arrive_var(--su-dur)_var(--su-ease-out)_backwards]" style={{ animationDelay: `${Math.min(i, 6) * 30}ms` }}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className={cn("text-[13.5px] leading-5 [overflow-wrap:anywhere]", a.id === "rest" && "text-muted-foreground")}>{a.name}</p>
                            {a.detail && <p className="text-[12px] leading-4 text-muted-foreground [overflow-wrap:anywhere]">{a.detail}</p>}
                          </div>
                          <p className="text-[13px] leading-5 whitespace-nowrap tabular-nums">{moveText((isLoss(selMove.kind) ? -1 : 1) * a.amount, current.startMrr, unit, currency)}</p>
                        </div>
                        <span aria-hidden="true" className="mt-2 block h-0.5 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)]">
                          <span className="block h-full origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none" style={{ background: isLoss(selMove.kind) ? LOSS : GAIN, transform: `scaleX(${selMove.amount > 0 ? Math.min(1, a.amount / selMove.amount) : 0})` }} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 id={`${uid}-panel`} className="flex items-center gap-2 text-[14px] leading-5 font-medium">
                      <span aria-hidden="true" className="size-2.5 flex-none rounded-[3px]" style={{ background: TOTAL }} />
                      {sel === "start" ? `MRR on ${current.startLabel}` : `MRR on ${current.endLabel}`}
                    </h4>
                    <p className="text-[12.5px] text-muted-foreground tabular-nums">
                      {sel === "start" ? (current.startAccounts ? `${current.startAccounts.toLocaleString("en-US")} paying customers` : "Where the period began") : `${pctText(ratios.growth)} on the start`}
                    </p>
                  </div>
                  <p className="text-[14px] leading-5 font-medium whitespace-nowrap tabular-nums">{fullMoney(sel === "start" ? current.startMrr : ratios.end, currency)}</p>
                </div>
                <p className="mt-3 text-[12px] text-muted-foreground">What moved in {current.label}</p>
                <ul aria-label="Movements" className="mt-1">
                  {kinds.map((k) => {
                    const m = movementOf(current, k);
                    const signed = (isLoss(k) ? -1 : 1) * m.amount;
                    return (
                      <li key={k}>
                        <button
                          type="button"
                          onClick={() => {
                            select(k);
                            // This list goes away with the selection: focus moves to the bar it picked.
                            buttons.current[keys.indexOf(k)]?.focus();
                          }}
                          className={cn("-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-2 text-left [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted", FOCUS)}>
                          <span className="flex min-w-0 items-center gap-2 text-[13.5px]">
                            <span aria-hidden="true" className="size-2 flex-none rounded-[3px]" style={{ background: isLoss(k) ? LOSS : GAIN }} />
                            <span className="truncate">{moveName(m)}</span>
                          </span>
                          <span className={cn("text-[13px] whitespace-nowrap tabular-nums", signed < 0 ? TONE.down : signed > 0 ? TONE.up : TONE.flat)}>{moveText(signed, current.startMrr, unit, currency)}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
          <p className="mt-4 text-[12px] text-muted-foreground">Choose a bar, by click or with the arrow keys, for the customers inside it.</p>
        </aside>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </p>
      <ChartDataTable
        caption={`${typeof title === "string" ? title : "MRR movement"}, ${current.caption}`}
        head={["Bar", "Change", "Accounts"]}
        rows={keys.map((key) => {
          if (key === "start" || key === "end") return { key, cells: [key === "start" ? `Opening, ${current.startLabel}` : `Closing, ${current.endLabel}`, fullMoney(key === "start" ? current.startMrr : ratios.end, currency), key === "start" && current.startAccounts ? current.startAccounts.toLocaleString("en-US") : ""] };
          const m = movementOf(current, key);
          return { key, cells: [moveName(m), moveText((isLoss(key) ? -1 : 1) * m.amount, current.startMrr, "currency", currency), m.count.toLocaleString("en-US")] };
        })}
      />
    </section>
  );
}

export default MrrWaterfall;
