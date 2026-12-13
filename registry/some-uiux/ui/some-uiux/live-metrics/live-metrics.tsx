"use client";
/** @registry name="live-metrics" type="block" title="Live metrics" description="Five live cards for an AI product: runs and latency on two axes with a deploy marker, daily active runs, tools in use with line-end icons, eval pass rate and token spend. New data rolls the numbers, extends the lines and glides the end dots." */

import { useMemo, useState, type ReactNode } from "react";
import { Select } from "@/components/ui/some-uiux/select";
import { Chart, type ChartDatum, type ChartSeries } from "@/components/ui/some-uiux/chart/chart";
import { SERIES_COLORS, compact } from "@/components/ui/some-uiux/chart/chart-utils";
import { cn } from "@/lib/some-uiux/utils";
import { DeltaPill, MetricCard } from "./metric-card";
import { RollingNumber } from "./rolling-number";

export { DeltaPill, MetricCard, type DeltaPillProps, type MetricCardProps } from "./metric-card";
export { KpiCard, StatStrip, type KpiCardProps, type Stat, type StatStripProps, type StatTone } from "./stat-strip";

export interface ThroughputRow {
  /** The time on the x axis: "10:00". */
  t: string;
  runs: number;
  /** p95 latency in ms. */
  p95: number;
}

export interface LiveMetricsData {
  throughput: {
    rows: ThroughputRow[];
    /** x slots: rows fill from the left, so a new row extends the line instead of re-spacing it. */
    slots: number;
    /** A deploy or incident: the `t` it sits on, a short label and more detail for the tooltip. */
    marker?: { t: string; label: string; detail?: string };
  };
  daily: {
    values: number[];
    slots: number;
    /** The two captions under the chart: "5 Nov", "12 Nov". */
    labels?: [string, string];
  };
  tools: {
    /** One label per week on the x axis. */
    weeks: string[];
    series: { key: string; label: string; icon?: ReactNode; values: number[] }[];
  };
  /** Pass rate in percent: 91.5. */
  evals: { values: number[]; slots: number };
  /** Spend in dollars per day. */
  spend: { values: number[]; slots: number };
}

export type LiveMetricsCard = "throughput" | "daily" | "tools";

export interface LiveMetricsProps {
  data: LiveMetricsData;
  /** Called when a card's range select changes. Load that range and pass new data. */
  onRangeChange?: (card: LiveMetricsCard, range: string) => void;
  className?: string;
}

const RANGES: Record<LiveMetricsCard, string[]> = { throughput: ["1h", "6h", "24h"], daily: ["7d", "30d", "90d"], tools: ["8w", "12w"] };

const ICONS = {
  runs: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1.5 8h2.6l1.7-4.8 3.2 9.6L10.7 8h3.8" /></svg>,
  play: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 3.2v9.6l7.6-4.8z" /></svg>,
  tools: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10.2 2.6a3.3 3.3 0 0 0-3.1 4.4L2.8 11.3a1.4 1.4 0 0 0 2 2l4.3-4.3a3.3 3.3 0 0 0 4.4-3.1l-2 1.5-1.7-.4-.4-1.7z" /></svg>,
  evals: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2" /><path d="M5.4 8.2l1.7 1.7 3.5-3.7" /></svg>,
  spend: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><ellipse cx="6.5" cy="5" rx="4" ry="1.8" /><path d="M2.5 5v3c0 1 1.8 1.8 4 1.8M2.5 8v3c0 1 1.8 1.8 4 1.8M10.5 7.4c1.7.2 3 .9 3 1.8v3c0 1-1.8 1.8-4 1.8-1.2 0-2.3-.2-3-.6" /></svg>,
};

const GROUPED: Intl.NumberFormatOptions = { maximumFractionDigits: 0 };
const dollars = (n: number) => `$${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n)}`;
const percent1 = (n: number) => `${n.toFixed(1)}%`;

/** The change of the last point against the one before, as a fraction. */
function lastChange(values: number[]): number {
  const a = values[values.length - 2];
  const b = values[values.length - 1];
  return a === undefined || b === undefined || a === 0 ? 0 : (b - a) / Math.abs(a);
}

/** A value range a little wider than the data, so a flat-ish line still uses the card's height. */
function paddedDomain(values: number[]): [number, number] | undefined {
  if (values.length === 0) return undefined;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = (hi - lo || Math.abs(hi) * 0.02 || 1) * 0.055;
  return [lo - pad, hi + pad];
}

function RangeSelect({ card, value, onChange }: { card: LiveMetricsCard; value: string; onChange: (v: string) => void }) {
  return (
    <div className="w-[72px] flex-none">
      <Select aria-label="Range" options={RANGES[card]} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Headline({ children }: { children: ReactNode }) {
  return <div className="mt-4 flex items-end gap-2.5">{children}</div>;
}

function Big({ value, format, unit }: { value: number; format?: Intl.NumberFormatOptions | ((n: number) => string); unit?: string }) {
  return (
    <>
      <RollingNumber value={value} format={format ?? GROUPED} className="text-[32px] font-semibold tracking-tight" />
      {unit && <span className="pb-0.5 text-[13px] text-muted-foreground">{unit}</span>}
    </>
  );
}

const TIME = (x: string) => x;

export function LiveMetrics({ data, onRangeChange, className }: LiveMetricsProps) {
  const [ranges, setRanges] = useState<Record<LiveMetricsCard, string>>({ throughput: "1h", daily: "7d", tools: "8w" });
  const pick = (card: LiveMetricsCard) => (range: string) => {
    setRanges((r) => ({ ...r, [card]: range }));
    onRangeChange?.(card, range);
  };

  const { throughput, daily, tools, evals, spend } = data;
  const last = throughput.rows[throughput.rows.length - 1];
  const prev = throughput.rows[throughput.rows.length - 2];
  const runsChange = last && prev && prev.runs ? (last.runs - prev.runs) / prev.runs : 0;

  const throughputSeries: ChartSeries[] = [
    { key: "runs", label: "Runs / min" },
    { key: "p95", label: "p95 latency", axis: "right", dashed: true, color: SERIES_COLORS[3] },
  ];
  const throughputData = useMemo<ChartDatum[]>(() => throughput.rows.map((r) => ({ t: r.t, runs: r.runs, p95: r.p95 })), [throughput.rows]);
  const dailyData = useMemo<ChartDatum[]>(() => daily.values.map((v, i) => ({ i: String(i + 1), v })), [daily.values]);
  const evalData = useMemo<ChartDatum[]>(() => evals.values.map((v, i) => ({ i: String(i + 1), v })), [evals.values]);
  const spendData = useMemo<ChartDatum[]>(() => spend.values.map((v, i) => ({ i: String(i + 1), v })), [spend.values]);
  const toolsData = useMemo<ChartDatum[]>(() => tools.weeks.map((w, i) => ({ w, ...Object.fromEntries(tools.series.map((s) => [s.key, s.values[i] ?? null])) })), [tools]);
  const toolSeries = useMemo<ChartSeries[]>(() => tools.series.map((s, i) => ({ key: s.key, label: s.label, icon: s.icon, color: SERIES_COLORS[[0, 2, 3, 4][i % 4]!] })), [tools.series]);

  const dailyLast = daily.values[daily.values.length - 1] ?? 0;
  const evalLast = evals.values[evals.values.length - 1] ?? 0;
  const spendLast = spend.values[spend.values.length - 1] ?? 0;

  return (
    <div data-live-metrics="" className={cn("@container w-full", className)}>
      <div className="grid gap-4 @3xl:grid-cols-3">
        <MetricCard className="@3xl:col-span-2" title="Runs and latency" icon={ICONS.runs} info="Agent runs per minute (solid, left axis) and the p95 latency of a run in milliseconds (dashed, right axis)." controls={<RangeSelect card="throughput" value={ranges.throughput} onChange={pick("throughput")} />}>
          <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-2">
            <div className="flex items-end gap-2">
              <Big value={last?.runs ?? 0} unit="runs / min" />
            </div>
            <div className="flex items-end gap-2">
              <RollingNumber value={last?.p95 ?? 0} format={GROUPED} className="text-[20px] font-medium tracking-tight text-muted-foreground" />
              <span className="pb-px text-[13px] text-muted-foreground">ms p95</span>
            </div>
            <DeltaPill value={runsChange} className="mb-0.5 ml-auto" />
          </div>
          <div className="mt-3">
            <Chart
              type="line"
              label="Runs per minute and p95 latency"
              data={throughputData}
              x="t"
              series={throughputSeries}
              height={236}
              curve="smooth"
              slots={throughput.slots}
              endDot
              formatX={TIME}
              formatRight={(v) => `${v} ms`}
              format={(v) => String(v)}
              annotations={throughput.marker ? [{ x: throughput.marker.t, label: throughput.marker.label, tooltip: throughput.marker.detail }] : undefined}
            />
          </div>
        </MetricCard>

        <MetricCard title="Daily active agent runs" icon={ICONS.play} info="Runs that completed at least one step in the last 24 hours." controls={<RangeSelect card="daily" value={ranges.daily} onChange={pick("daily")} />}>
          <Headline>
            <Big value={dailyLast} unit="runs" />
            <DeltaPill value={lastChange(daily.values)} className="mb-0.5 ml-auto" />
          </Headline>
          <div className="-mx-1 mt-3">
            <Chart type="area" label="Daily active agent runs" data={dailyData} x="i" series={[{ key: "v", label: "Daily active agent runs" }]} bare height={220} slots={daily.slots} endDot curve="smooth" fadeArea domain={paddedDomain(daily.values)} format={compact} />
          </div>
          {daily.labels && (
            <div className="mt-1.5 flex justify-between text-[12px] text-muted-foreground">
              <span>{daily.labels[0]}</span>
              <span>{daily.labels[1]}</span>
            </div>
          )}
        </MetricCard>

        <MetricCard className="@3xl:col-span-2" title="Tools in use" icon={ICONS.tools} info="Tool calls per week by MCP server. The last point is the week so far. Hover a label to isolate its line." controls={<RangeSelect card="tools" value={ranges.tools} onChange={pick("tools")} />}>
          <div className="mt-3">
            <Chart type="line" label="Tool calls per week by server" data={toolsData} x="w" series={toolSeries} height={310} legend={false} curve="smooth" endLabels focusSeries domain={[0, 500]} />
          </div>
        </MetricCard>

        <div className="flex min-w-0 flex-col gap-4">
          <MetricCard title="Eval pass rate" icon={ICONS.evals} info="Share of eval cases that passed on the latest run of each suite.">
            <Headline>
              <Big value={evalLast} format={percent1} />
              <DeltaPill value={lastChange(evals.values)} className="mb-0.5 ml-auto" />
            </Headline>
            <div className="-mx-1 mt-3">
              <Chart type="line" label="Eval pass rate" data={evalData} x="i" series={[{ key: "v", label: "Eval pass rate" }]} bare height={56} slots={evals.slots} endDot curve="smooth" domain={paddedDomain(evals.values)} format={percent1} />
            </div>
          </MetricCard>
          <MetricCard title="Token spend" icon={ICONS.spend} info="Model spend in dollars per day, all agents.">
            <Headline>
              <Big value={spendLast} format={dollars} />
              <DeltaPill value={lastChange(spend.values)} goodWhen="down" className="mb-0.5 ml-auto" />
            </Headline>
            <div className="-mx-1 mt-3">
              <Chart type="area" label="Token spend" data={spendData} x="i" series={[{ key: "v", label: "Token spend" }]} bare height={56} slots={spend.slots} endDot curve="smooth" fadeArea domain={paddedDomain(spend.values)} format={(v) => `$${(v / 1000).toFixed(1)}k`} />
            </div>
          </MetricCard>
        </div>
      </div>
    </div>
  );
}

export default LiveMetrics;
