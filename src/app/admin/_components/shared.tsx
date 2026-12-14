"use client";

import type { ReactNode } from "react";
import { Alert } from "@/components/ui/some-uiux/alert";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Skeleton } from "@/components/ui/some-uiux/skeleton";
import { cn } from "@/lib/some-uiux/utils";
import { numberFmt, percentFmt, RANGES, type Range } from "./types";

export const CARD = "rounded-2xl border bg-card p-4 text-card-foreground";

const shortDay = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
/** "2026-12-14" → "Dec 14". */
export const formatDay = (d: string) => shortDay.format(new Date(`${d}T00:00:00Z`));
/** Axis ticks: whole numbers only. */
export const whole = (v: number) => (Number.isInteger(v) ? String(v) : "");

/** A titled card section; the title names the region. */
export function Panel({ title, action, children, className }: { title: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn(CARD, "min-w-0", className)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[14px] font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** One number with a label and a muted note under it. */
export function Stat({ label, value, note }: { label: ReactNode; value: ReactNode; note?: ReactNode }) {
  return (
    <div className={cn(CARD, "min-w-0")}>
      <p className="text-[12.5px] text-muted-foreground">{label}</p>
      <p className="mt-1.5 truncate text-[26px] leading-none font-semibold tracking-[-0.03em] tabular-nums">{value}</p>
      {note && <div className="mt-2 text-[12px] text-muted-foreground">{note}</div>}
    </div>
  );
}

/**
 * The change against the previous window: an arrow and a percent, with the whole comparison in words for screen
 * readers ("up 25% from 40 in the previous 30 days").
 */
export function Delta({ current, previous, days }: { current: number; previous: number; days: number }) {
  const prior = `the previous ${days} days`;
  if (current === previous) {
    return (
      <span>
        <span aria-hidden="true">– same as before</span>
        <span className="sr-only">Same as {prior}</span>
      </span>
    );
  }
  const up = current > previous;
  const share = previous === 0 ? null : Math.abs(current - previous) / previous;
  const shown = share === null ? "new" : percentFmt.format(share);
  return (
    <span className={cn("font-medium", up ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300")}>
      <span aria-hidden="true">
        {up ? "↑" : "↓"} {shown}
      </span>
      <span className="font-normal text-muted-foreground" aria-hidden="true">
        {" "}
        vs {numberFmt.format(previous)}
      </span>
      <span className="sr-only">
        {up ? "Up" : "Down"}
        {share === null ? "" : ` ${shown}`} from {numberFmt.format(previous)} in {prior}
      </span>
    </span>
  );
}

/** The 7 / 30 / 90 day switch. */
export function RangeControl({ value, onChange }: { value: Range; onChange: (range: Range) => void }) {
  return (
    <SegmentedControl
      size="sm"
      aria-label="Date range"
      value={String(value)}
      onValueChange={(v) => onChange(Number(v) as Range)}
      options={RANGES.map((r) => ({ value: String(r), label: `${r} days` }))}
    />
  );
}

/** A failed load, with a Retry that fetches again. */
export function LoadError({ what, error, retry }: { what: string; error: string; retry: () => void }) {
  return (
    <Alert tone="danger" title={`Couldn't load ${what}`} action={{ label: "Retry", onClick: retry }}>
      {error}
    </Alert>
  );
}

/** Placeholder blocks while a tab loads: a row of cards, then larger panels. */
export function LoadingBlocks({ label, cards = 4, panels = 2 }: { label: string; cards?: number; panels?: number }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-3">
      {cards > 0 && (
        <div className={cn("grid grid-cols-2 gap-3", cards >= 5 ? "lg:grid-cols-5" : "lg:grid-cols-4")}>
          {Array.from({ length: cards }, (_, i) => (
            <Skeleton key={i} className="h-[104px] rounded-2xl" />
          ))}
        </div>
      )}
      {panels > 0 && (
        <div className="grid gap-3 lg:grid-cols-2">
          {Array.from({ length: panels }, (_, i) => (
            <Skeleton key={i} className="h-[280px] rounded-2xl" />
          ))}
        </div>
      )}
    </div>
  );
}

/** Quiet text for a panel with nothing to show. */
export function Nothing({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-[13px] text-muted-foreground">{children}</p>;
}

/**
 * Horizontal bars, one per row, scaled to the largest value. `note` sits after the count (a conversion, a share).
 */
export function BarList({ rows, label }: { rows: { key: string; label: ReactNode; value: number; note?: ReactNode; href?: string }[]; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ol className="flex flex-col gap-1.5" aria-label={label}>
      {rows.map((r) => (
        <li key={r.key} className="relative flex items-center gap-3 overflow-hidden rounded-lg px-2.5 py-1.5 text-[13px]">
          <span aria-hidden="true" className="absolute inset-y-0 left-0 rounded-lg bg-muted" style={{ width: `${(r.value / max) * 100}%` }} />
          {r.href ? (
            <a href={r.href} className="relative min-w-0 flex-1 truncate font-medium hover:underline">
              {r.label}
            </a>
          ) : (
            <span className="relative min-w-0 flex-1 truncate font-medium">{r.label}</span>
          )}
          <span className="relative shrink-0 text-muted-foreground tabular-nums">
            {numberFmt.format(r.value)}
            {r.note}
          </span>
        </li>
      ))}
    </ol>
  );
}
