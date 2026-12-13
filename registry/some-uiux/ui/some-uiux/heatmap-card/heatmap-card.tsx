"use client";
/** @registry name="heatmap-card" type="block" title="Heatmap card" description="A card around the heatmap: a headline total with its change, a period switch where each range has its own data, and a headline that follows the cell you point at." */

import { useId, useMemo, useState, type ReactNode } from "react";
import { Heatmap, type HeatActive } from "@/components/ui/some-uiux/heatmap/heatmap";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { cn } from "@/lib/some-uiux/utils";
import { DeltaPill } from "../live-metrics/metric-card";
import { RollingNumber } from "../live-metrics/rolling-number";

export interface HeatmapPeriod {
  id: string;
  label: string;
  /** values[row][column] for this range. */
  values: (number | null)[][];
  /** The change against the range before, as a fraction: 0.082 is +8.2%. */
  delta: number;
  /** The line under the headline: "runs in the last 7 days". Default: the unit. */
  caption?: string;
}

export interface HeatmapCardProps {
  title: string;
  /** A 16px mark before the title. */
  icon?: ReactNode;
  /** The two axes, shared by every period. */
  rows: string[];
  columns: string[];
  periods: HeatmapPeriod[];
  period?: string;
  defaultPeriod?: string;
  onPeriodChange?: (id: string) => void;
  /** The thing counted, after the headline: "runs". */
  unit?: string;
  /** A value as text for the headline, the legend and screen readers. Default: grouped integers. */
  format?: (n: number) => string;
  /** The line under the headline while a cell is active. columnEnd is the last column of a merged cell. Default: row, column. */
  cellLabel?: (row: string, column: string, columnEnd: string) => string;
  /** Merge columns on a narrow card so the whole range shows without scrolling. false keeps every column. Default: pairs under 480 px. */
  narrow?: { bucket: number; below?: number; columnLabelEvery?: number } | false;
  /** "down" when a fall is good news: cost, errors. Default "up". */
  goodWhen?: "up" | "down";
  /** Show only every nth column label. Default 1. */
  columnLabelEvery?: number;
  /** Names the grid for assistive tech. Default: the title. */
  gridLabel?: string;
  className?: string;
}

const defaultFormat = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n);
const FADE = `@keyframes su-hc-in{from{opacity:.2}}.su-hc-in{animation:su-hc-in 180ms var(--su-ease-out,cubic-bezier(.22,1,.36,1)) both}@media (prefers-reduced-motion:reduce){.su-hc-in{animation:none}}`;

export function HeatmapCard({ title, icon, rows, columns, periods, period: periodProp, defaultPeriod, onPeriodChange, unit, format = defaultFormat, cellLabel, narrow, goodWhen = "up", columnLabelEvery = 1, gridLabel, className }: HeatmapCardProps) {
  const uid = useId();
  const [kept, setKept] = useState(defaultPeriod ?? periods[0]?.id ?? "");
  const id = periodProp ?? kept;
  const current = periods.find((p) => p.id === id) ?? periods[0];
  const [active, setActive] = useState<HeatActive | null>(null);
  // The cells fade in once when the period changes, never on first render.
  const [changes, setChanges] = useState(0);
  const total = useMemo(() => (current ? current.values.flat().reduce<number>((a, v) => a + (typeof v === "number" ? v : 0), 0) : 0), [current]);
  if (!current) return null;

  const activeValue = active && typeof active.value === "number" ? active.value : null;
  const headline = activeValue ?? total;
  const colName = (c: number) => columns[c] ?? "";
  const line = active
    ? (cellLabel ?? ((r: string, c: string, end: string) => (c === end ? `${r}, ${c}` : `${r}, ${c} to ${end}`)))(rows[active.row] ?? "", colName(active.from), colName(active.to))
    : (current.caption ?? unit ?? "");
  const text = `${format(headline)}${unit ? ` ${unit}` : ""}`;

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("w-full rounded-2xl border bg-card p-5 text-card-foreground shadow-xs", className)}>
      <style>{FADE}</style>
      <div className="flex items-center gap-2.5">
        {icon && (
          <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-[9px] bg-muted text-foreground/80 [&_svg]:size-4">
            {icon}
          </span>
        )}
        <h3 id={`${uid}-title`} className="min-w-0 flex-1 text-[14px] leading-tight font-medium">
          {title}
        </h3>
        {periods.length > 1 && (
          <SegmentedControl
            aria-label="Period"
            size="sm"
            value={current.id}
            options={periods.map((p) => ({ value: p.id, label: p.label }))}
            onValueChange={(v) => {
              if (v === current.id) return;
              setActive(null);
              setChanges((n) => n + 1);
              if (periodProp === undefined) setKept(v);
              onPeriodChange?.(v);
            }}
          />
        )}
      </div>

      <div className="mt-5 flex items-end gap-2.5">
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {text}
        </span>
        <span aria-hidden="true" className="inline-flex h-[37px] items-baseline gap-2">
          <RollingNumber value={headline} format={format} className="text-[36px] leading-none font-semibold tracking-tight" />
          {unit && <span className="text-[13px] text-muted-foreground">{unit}</span>}
        </span>
        <DeltaPill value={current.delta} goodWhen={goodWhen} className={cn("mb-1 ml-auto transition-opacity duration-(--su-dur-fast) ease-(--su-ease-out)", active && "opacity-0")} />
      </div>
      <p className="mt-1.5 min-h-[18px] text-[12.5px] leading-snug text-muted-foreground">{line}</p>

      <div className="mt-4 [--hm-bg:var(--hm-card-bg,var(--card))]">
        <div key={changes} className={changes > 0 ? "su-hc-in" : undefined}>
          <Heatmap
            label={gridLabel ?? title}
            rows={rows}
            columns={columns}
            values={current.values}
            format={format}
            columnLabelEvery={columnLabelEvery}
            narrow={narrow === false ? undefined : (narrow ?? { bucket: 2 })}
            onActiveChange={setActive}
          />
        </div>
      </div>
    </section>
  );
}

export default HeatmapCard;
