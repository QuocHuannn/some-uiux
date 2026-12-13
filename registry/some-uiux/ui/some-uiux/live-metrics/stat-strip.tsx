"use client";
/**
 * Headline numbers for a dashboard: StatStrip puts three or four stats in one card (two by two until its container is
 * 960px wide), each with a note, an optional sparkline, a link to the list behind it and a progress bar along its
 * bottom; KpiCard puts one stat on a quiet MetricCard with a glyph and a sparkline from 220px of card width.
 */

import type { ReactNode } from "react";
import type { DropdownItem } from "@/components/ui/some-uiux/dropdown";
import { Sparkline } from "@/components/ui/some-uiux/chart/sparkline";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MetricCard } from "./metric-card";

/** How the note reads: good news in green, bad in red, neutral in the muted ink. */
export type StatTone = "positive" | "negative" | "neutral";

export interface Stat {
  label: string;
  value: ReactNode;
  /** A short line under the value: "+12% this week". */
  note?: ReactNode;
  /** The colour of the note. Default "neutral". */
  tone?: StatTone;
  /** A trend drawn beside the value. */
  spark?: number[];
  /** Names the sparkline for screen readers. Default: the label. */
  sparkLabel?: string;
  /** Makes the stat a link to the list behind it. */
  href?: string;
  /** 0 to 1: a bar along the bottom of the cell (a quota, a goal). */
  progress?: number;
}

const TONE: Record<StatTone, string> = {
  positive: "text-emerald-700 dark:text-emerald-400",
  negative: "text-red-700 dark:text-red-400",
  neutral: "text-muted-foreground",
};

export interface StatStripProps {
  stats: Stat[];
  /** Names the strip for screen readers. Default "Key numbers". */
  label?: string;
  className?: string;
}

/** Three or four stats in one card. */
export function StatStrip({ stats, label = "Key numbers", className }: StatStripProps) {
  return (
    <section aria-label={label} className={cn("@container min-w-0 overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-xs", className)}>
      <ul className={cn("grid grid-cols-1 @min-[420px]:grid-cols-2", stats.length >= 4 ? "@min-[960px]:grid-cols-4" : "@min-[960px]:grid-cols-3")}>
        {stats.map((s) => {
          const p = s.progress === undefined ? null : Math.max(0, Math.min(1, s.progress));
          const body = (
            <>
              <span className="text-[13px] text-muted-foreground">{s.label}</span>
              <span className="mt-1.5 flex items-end justify-between gap-3">
                <span className="text-[26px] font-semibold leading-none tracking-tight tabular-nums">{s.value}</span>
                {s.spark && s.spark.length > 1 && <Sparkline values={s.spark} label={s.sparkLabel ?? s.label} smooth area width={84} height={28} color="var(--su-accent, var(--primary))" className="flex-none" />}
              </span>
              {s.note && <span className={cn("mt-2 text-[12.5px]", TONE[s.tone ?? "neutral"])}>{s.note}</span>}
              {p !== null && (
                <span role="meter" aria-label={`${s.label} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)} className="absolute inset-x-0 bottom-0 h-[3px] bg-muted">
                  <span className="block h-full origin-left bg-[color:var(--su-accent,var(--primary))] transition-transform duration-(--su-dur-slow) ease-(--su-ease-out)" style={{ transform: `scaleX(${p})` }} />
                </span>
              )}
            </>
          );
          const cell = "relative flex h-full min-w-0 flex-col px-5 pt-4 pb-5";
          return (
            <li key={s.label} className="-mt-px -ml-px border-t border-l border-border">
              {s.href ? (
                <a href={s.href} className={cn(cell, "transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/50", focusRing, "focus-visible:-outline-offset-2")}>
                  {body}
                </a>
              ) : (
                <div className={cell}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export interface KpiCardProps {
  title: string;
  /** A 16px glyph before the title, in the accent. */
  icon?: ReactNode;
  value: ReactNode;
  note?: ReactNode;
  tone?: StatTone;
  spark?: number[];
  sparkLabel?: string;
  /** The rows of the ... menu. Default: MetricCard's. */
  menu?: DropdownItem[];
  onMenuSelect?: (item: DropdownItem) => void;
  className?: string;
}

/** One stat on a quiet MetricCard: glyph, value, note, and a sparkline once the card is 220px wide. */
export function KpiCard({ title, icon, value, note, tone = "neutral", spark, sparkLabel, menu, onMenuSelect, className }: KpiCardProps) {
  return (
    <MetricCard title={title} icon={icon} quiet menu={menu} onMenuSelect={onMenuSelect} className={cn("@container", className)}>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <span className="text-[28px] font-semibold leading-none tracking-tight tabular-nums">{value}</span>
          {note && <span className={cn("mt-2 text-[12.5px]", TONE[tone])}>{note}</span>}
        </div>
        {spark && spark.length > 1 && (
          <span className="hidden flex-none @min-[220px]:block">
            <Sparkline values={spark} label={sparkLabel ?? title} smooth area width={96} height={32} color="var(--su-accent, var(--primary))" />
          </span>
        )}
      </div>
    </MetricCard>
  );
}
