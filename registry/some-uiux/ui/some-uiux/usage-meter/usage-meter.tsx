"use client";
/** @registry name="usage-meter" type="ui" title="Usage meter" description="Credits, tokens or spend against a plan: a stacked bar by category, agent or model, plan limits that open in place, a daily sparkline, when it resets and an upgrade call to action. Point it at a run and it follows the spend live." */

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Fold } from "@/lib/some-uiux/motion";
import { useAgentSnapshot, type AgentRun } from "@/lib/some-uiux/run";
import { ActionButton } from "@/components/ui/some-uiux/action-button/action-button";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Chart } from "@/components/ui/some-uiux/chart/chart";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Tooltip } from "@/components/ui/some-uiux/tooltip";
import {
  dailyCaption,
  dayLabel,
  exactDate,
  formatNumber,
  limitState,
  percentText,
  periodDays,
  rampColor,
  resetsText,
  segmentsFromRun,
  unitFormat,
  usageState,
  type LimitState,
  type UsageDay,
  type UsageGroupBy,
  type UsageLimit,
  type UsagePeriod,
  type UsageSegment,
  type UsageState,
} from "./usage-utils";

export type { UsageDay, UsageGroupBy, UsageLimit, UsageLimitAction, UsagePeriod, UsageSegment, UsageState } from "./usage-utils";

export interface UsageMeterProps {
  /** Heading: names the region and the meter. Default "Usage". */
  title?: ReactNode;
  /** A badge next to the heading, e.g. "Pro". */
  plan?: ReactNode;
  /** The cycle's budget. Leave out (or null) for unlimited: the bar shows the breakdown only. */
  total?: number | null;
  /** Used so far, if it differs from the sum of the segments. */
  used?: number;
  /** The used amount split up. Colours default to a ramp of the accent colour. */
  segments?: UsageSegment[];
  /** Derive the segments live from a run: spend per agent or per model. */
  run?: AgentRun;
  groupBy?: UsageGroupBy;
  /** "credits", "tokens", "usd" or any plural noun ("runs", "GB"). Default "credits". */
  unit?: string;
  /** Formats a number; the unit word is still added. */
  formatValue?: (n: number) => string;
  /** Share that switches to warn. Default 0.8. */
  warnAt?: number;
  resetsAt?: Date | string | number;
  /** Fixes the clock (tests). */
  now?: number;
  /** Thin meters for other quotas. */
  limits?: UsageLimit[];
  daily?: UsageDay[];
  period?: UsagePeriod;
  defaultPeriod?: UsagePeriod;
  onPeriodChange?: (period: UsagePeriod) => void;
  /** Shows the call to action: a quiet Upgrade while ok, a primary Add credits at warn or limit. */
  onUpgrade?: (state: UsageState) => void;
  upgradeLabel?: string;
  topUpLabel?: string;
  className?: string;
}

const TRACK = "bg-[color-mix(in_srgb,var(--foreground)_7%,transparent)]";

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const WarnGlyph = () => (
  <svg viewBox="0 0 16 16" {...stroke} aria-hidden="true" className="size-3.5 flex-none">
    <path d="M8 2.2 14.2 13H1.8z" />
    <path d="M8 6.5v3M8 11.4v.01" />
  </svg>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 16 16" {...stroke} aria-hidden="true" className={cn("size-3 flex-none self-center text-muted-foreground transition-transform duration-(--su-dur) ease-(--su-ease-out) motion-reduce:transition-none", open && "rotate-90")}>
    <path d="m6 3.5 4.5 4.5L6 12.5" />
  </svg>
);

const LIMIT_TEXT: Record<LimitState, string> = { ok: "text-muted-foreground", almost: "text-amber-700 dark:text-amber-400", full: "text-red-600 dark:text-red-400" };
const LIMIT_FILL: Record<LimitState, string> = { ok: "bg-foreground/70", almost: "bg-amber-500", full: "bg-red-500" };
const STATUS_TEXT: Record<UsageState, string> = { ok: "text-muted-foreground", warn: "text-amber-700 dark:text-amber-400", limit: "text-red-600 dark:text-red-400" };
const RING: Record<UsageState, string> = { ok: "", warn: "shadow-[0_0_0_1px_rgb(245_158_11/0.35)]", limit: "shadow-[0_0_0_1px_rgb(239_68_68/0.4)]" };
const FOOTER_TEXT: Record<UsageState, string> = { ok: "Need more room? Plans scale with your team.", warn: "Running low for this cycle.", limit: "You have used this cycle's limit." };
const STRIPES = "repeating-linear-gradient(-45deg, color-mix(in srgb, var(--foreground) 10%, transparent) 0 4px, transparent 4px 8px)";

/* ---------- Plan limits ---------- */

function LimitRow({ limit, open, onToggle }: { limit: UsageLimit; open: boolean; onToggle: () => void }) {
  const id = useId();
  const labelId = `${id}-label`;
  const detailId = `${id}-detail`;
  const fmt = limit.formatValue ?? formatNumber;
  const word = limit.unit ? ` ${limit.unit}` : "";
  const unlimited = limit.total === undefined || limit.total === null;
  const state: LimitState = unlimited ? "ok" : limitState(limit.used, limit.total as number);
  const body = unlimited ? `${fmt(limit.used)}${word} · Unlimited` : `${fmt(limit.used)} of ${fmt(limit.total as number)}${word}`;
  const value =
    state === "ok" ? (
      <span>{body}</span>
    ) : (
      <>
        {state === "full" ? "Full" : "Almost full"} · <span className="whitespace-nowrap">{body}</span>
      </>
    );
  const expandable = !!(limit.detail || limit.action);
  const text = cn("min-w-0 flex-1 text-right tabular-nums", LIMIT_TEXT[state]);

  const track = unlimited ? (
    <div role="img" aria-label={`${typeof limit.label === "string" ? limit.label : "Limit"}: ${fmt(limit.used)}${word}, unlimited`} className={cn("h-1 w-full overflow-hidden rounded-full", TRACK)} style={{ backgroundImage: STRIPES }} />
  ) : (
    <div role="meter" aria-labelledby={labelId} aria-valuemin={0} aria-valuemax={limit.total as number} aria-valuenow={limit.used} aria-valuetext={`${fmt(limit.used)} of ${fmt(limit.total as number)}${word}`} className={cn("h-1 w-full overflow-hidden rounded-full", TRACK)}>
      <span className={cn("block h-full w-full origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", LIMIT_FILL[state])} style={{ transform: `scaleX(${Math.min(1, Math.max(0, limit.used / (limit.total as number)))})` }} />
    </div>
  );

  if (!expandable)
    return (
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
          <span id={labelId} className="flex-none text-foreground">
            {limit.label}
          </span>
          <span className={text}>{value}</span>
        </div>
        {track}
      </div>
    );

  return (
    <div data-open={open || undefined} className={cn("-mx-2 flex min-w-0 flex-col gap-1.5 rounded-[10px] px-2 pb-1.5 transition-colors duration-(--su-dur-fast) ease-(--su-ease-out)", open && "bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]")}>
      <button type="button" aria-expanded={open} aria-controls={detailId} onClick={onToggle} className={cn("-mx-2 flex items-baseline justify-between gap-2 rounded-[8px] px-2 pt-1.5 text-left text-[12.5px] outline-none", focusRing)}>
        <span id={labelId} className="flex-none text-foreground">
          {limit.label}
        </span>
        <span className={text}>{value}</span>
        <Chevron open={open} />
      </button>
      {track}
      <Fold open={open} ms={180}>
        <div id={detailId} className="flex flex-col items-start gap-2 pt-2">
          {limit.detail && <p className="text-[12.5px] leading-snug text-muted-foreground">{limit.detail}</p>}
          {limit.action && (
            <ActionButton variant="secondary" size="sm" className="w-full" workingLabel={limit.action.workingLabel} doneLabel={limit.action.doneLabel} onAction={limit.action.onAction}>
              {limit.action.label}
            </ActionButton>
          )}
        </div>
      </Fold>
    </div>
  );
}

/* ---------- The card ---------- */

const noSubscribe = () => () => {};
const readerZone = () => undefined;
const serverZone = () => "UTC" as const;

/**
 * Credits, tokens or spend against a plan: a stacked bar split by category, agent or model, the plan's other limits
 * (they open in place, one at a time), a daily sparkline with a range switch, when it resets, and a call to action
 * that turns primary at the warn level. Point `run` at an agent run and the bar follows the spend live.
 */
export function UsageMeter({
  title = "Usage",
  plan,
  total,
  used: usedProp,
  segments: segmentsProp,
  run,
  groupBy = "agent",
  unit = "credits",
  formatValue,
  warnAt = 0.8,
  resetsAt,
  now: nowProp,
  limits,
  daily,
  period: periodProp,
  defaultPeriod = "7d",
  onPeriodChange,
  onUpgrade,
  upgradeLabel = "Upgrade",
  topUpLabel = "Add credits",
  className,
}: UsageMeterProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const snap = useAgentSnapshot(run);
  const segments = useMemo(() => (run && snap && !segmentsProp ? segmentsFromRun(snap, groupBy) : (segmentsProp ?? [])), [run, snap, segmentsProp, groupBy]);
  const sum = segments.reduce((n, s) => n + Math.max(0, s.value), 0);
  const used = usedProp ?? sum;
  const hasTotal = typeof total === "number" && total > 0;
  const state = usageState(used, hasTotal ? total : null, warnAt);
  const { fmt, word } = unitFormat(unit, formatValue);

  /* Clock for "Resets in" and the period range: fixed with `now`, else read after mount (the server and the first paint agree). */
  const [clock, setClock] = useState<number | null>(nowProp ?? null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setClock(nowProp ?? Date.now());
  }, [nowProp]);
  const now = clock ?? 0;

  /* Legend: which segment is lit (hover, focus, ← →). */
  const [lit, setLit] = useState<number | null>(null);
  const [rove, setRove] = useState(0);
  const legend = useRef<HTMLDivElement>(null);
  const litSeg = lit !== null ? segments[lit] : undefined;
  const announce = litSeg ? `${typeof litSeg.label === "string" ? litSeg.label : "Segment"}: ${fmt(litSeg.value)}${word}, ${percentText(litSeg.value, sum)}% of used` : "";
  const moveLit = (e: KeyboardEvent<HTMLElement>) => {
    const n = segments.length;
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? (rove + 1) % n : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (rove - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : null;
    if (to === null) return;
    e.preventDefault();
    setRove(to);
    legend.current?.querySelectorAll<HTMLElement>("button")[to]?.focus();
  };

  /* Limits open one at a time. */
  const [openLimit, setOpenLimit] = useState<string | null>(null);

  /* Daily range. */
  const [ownPeriod, setOwnPeriod] = useState<UsagePeriod>(defaultPeriod);
  const period = periodProp ?? ownPeriod;
  // With `now` the days are on the server too, where the reader's zone is unknown: UTC there and while hydrating.
  const zone = useSyncExternalStore(noSubscribe, readerZone, serverZone);
  const days = useMemo(() => (daily && now ? periodDays(daily, period, now, zone) : []), [daily, period, now, zone]);
  const chartData = days.map((d) => ({ day: dayLabel(d.date, zone), value: d.value }));

  const pct = hasTotal ? Math.min(100, (used / (total as number)) * 100) : 100;
  const left = hasTotal ? Math.max(0, (total as number) - used) : 0;
  const valueText = hasTotal ? `${fmt(used)} of ${fmt(total as number)}${word}` : `${fmt(used)}${word}, unlimited`;
  const status =
    !hasTotal ? "Unlimited" : state === "limit" ? "Limit reached" : `${percentText(used, total as number)}% used · ${fmt(left)}${word} left`;
  const showFooter = !!onUpgrade;

  return (
    <div role="region" aria-labelledby={titleId} className={cn("flex flex-col rounded-2xl border border-border bg-card text-[13px] text-card-foreground shadow-xs", className)}>
      {/* Heading, plan and reset */}
      <div className="flex items-start gap-3 px-5 pt-4.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <h3 id={titleId} className="text-[15px] leading-snug font-semibold tracking-tight">
            {title}
          </h3>
          {plan && (
            <Badge variant="outline" size="sm">
              {plan}
            </Badge>
          )}
        </div>
        {resetsAt !== undefined && now > 0 && (
          <Tooltip content={exactDate(resetsAt)}>
            <span tabIndex={0} className={cn("cursor-default rounded-[5px] text-[12.5px] text-muted-foreground outline-none", focusRing)}>
              {resetsText(resetsAt, now)}
            </span>
          </Tooltip>
        )}
      </div>

      {/* Headline */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 pt-3">
        <div className="flex items-baseline gap-1.5 tabular-nums">
          <span className="text-[26px] leading-none font-semibold tracking-tight">
            <AnimatedNumber value={used} format={fmt} />
          </span>
          {hasTotal && <span className="text-[13px] text-muted-foreground">{`of ${fmt(total as number)}${word}`}</span>}
          {!hasTotal && word && <span className="text-[13px] text-muted-foreground">{word.trim()}</span>}
        </div>
        <span className={cn("inline-flex items-center gap-1.5 text-[12.5px] font-medium tabular-nums", STATUS_TEXT[state])}>
          {state !== "ok" && <WarnGlyph />}
          {status}
        </span>
      </div>

      {/* Bar */}
      <div className="px-5 pt-3">
        <div role="meter" aria-labelledby={titleId} aria-valuemin={0} aria-valuemax={hasTotal ? (total as number) : Math.max(used, 1)} aria-valuenow={used} aria-valuetext={valueText} className={cn("relative h-2.5 w-full overflow-hidden rounded-full", TRACK, RING[state])}>
          <span className="flex h-full gap-[2px] overflow-hidden rounded-full transition-[width] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none" style={{ width: `${pct}%` }}>
            {(segments.length ? segments : [{ id: "used", label: "Used", value: used } as UsageSegment]).map((s, i, all) => (
              <span
                key={s.id}
                onPointerEnter={() => segments.length && setLit(i)}
                onPointerLeave={() => setLit(null)}
                className={cn("h-full min-w-0 transition-[flex-grow,opacity] duration-(--su-dur-slow) ease-(--su-ease-out) motion-reduce:transition-none", lit !== null && lit !== i && "opacity-55")}
                style={{ flexGrow: Math.max(0, s.value), flexBasis: 0, backgroundColor: s.color ?? rampColor(i, all.length) }}
              />
            ))}
          </span>
          {hasTotal && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-px bg-background/90" style={{ left: `${warnAt * 100}%` }} />}
        </div>
      </div>

      {/* Legend */}
      {segments.length > 0 && (
        <div
          ref={legend}
          role="group"
          aria-label="Breakdown"
          className="flex flex-wrap gap-x-1 gap-y-1 px-4 pt-2.5"
          onKeyDown={moveLit}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setLit(null);
          }}
        >
          {segments.map((s, i) => (
            <button
              key={s.id}
              type="button"
              tabIndex={i === rove ? 0 : -1}
              aria-label={`${typeof s.label === "string" ? s.label : s.id}: ${fmt(s.value)}${word}, ${percentText(s.value, sum)}% of used`}
              onPointerEnter={() => setLit(i)}
              onPointerLeave={() => setLit(null)}
              onFocus={() => {
                setRove(i);
                setLit(i);
              }}
              className={cn(
                "inline-flex h-7 cursor-default items-center gap-1.5 rounded-[7px] px-1.5 text-[12.5px] tabular-nums transition-[background-color,opacity] duration-(--su-dur-fast) ease-(--su-ease-out)",
                lit !== null && lit !== i && "opacity-55",
                lit === i && "bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)]",
                focusRing,
              )}
            >
              <span aria-hidden="true" className="size-2 flex-none rounded-[3px]" style={{ backgroundColor: s.color ?? rampColor(i, segments.length) }} />
              {s.icon && (
                <span aria-hidden="true" className="grid size-3.5 flex-none place-items-center [&>*]:size-full [&_svg]:size-full">
                  {s.icon}
                </span>
              )}
              <span className="text-foreground">{s.label}</span>
              <span className="text-muted-foreground">{fmt(s.value)}</span>
              <span className="text-muted-foreground">{percentText(s.value, sum)}%</span>
            </button>
          ))}
          <span aria-live="polite" className="sr-only">
            {announce}
          </span>
        </div>
      )}

      {/* Other limits */}
      {limits && limits.length > 0 && (
        <div className="grid gap-x-6 gap-y-3 px-5 pt-4 sm:grid-cols-2">
          {limits.map((l) => (
            <LimitRow key={l.id} limit={l} open={openLimit === l.id} onToggle={() => setOpenLimit(openLimit === l.id ? null : l.id)} />
          ))}
        </div>
      )}

      {/* Daily sparkline */}
      {daily && daily.length > 0 && (
        <div className="px-5 pt-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[12.5px] text-muted-foreground">Daily</span>
            <SegmentedControl
              aria-label="Range"
              size="sm"
              value={period}
              onValueChange={(v) => {
                if (periodProp === undefined) setOwnPeriod(v as UsagePeriod);
                onPeriodChange?.(v as UsagePeriod);
              }}
              options={[
                { value: "7d", label: "7d" },
                { value: "30d", label: "30d" },
                { value: "cycle", label: "Cycle" },
              ]}
            />
          </div>
          <Chart
            type="bar"
            bare
            height={48}
            data={chartData}
            x="day"
            series={[{ key: "value", label: "Usage", color: "color-mix(in srgb, var(--foreground) 28%, transparent)" }]}
            label={dailyCaption(days, fmt, word, zone)}
            format={(v) => `${fmt(v)}${word}`}
            className="mt-2.5"
          />
        </div>
      )}

      {/* Call to action */}
      {showFooter ? (
        <div className="mt-4.5 flex items-center gap-3 rounded-b-2xl border-t bg-muted/30 px-5 py-3">
          <span className="min-w-0 flex-1 text-[12.5px] text-muted-foreground">{FOOTER_TEXT[state]}</span>
          <Button size="sm" variant={state === "ok" ? "secondary" : "primary"} className="flex-none" onClick={() => onUpgrade?.(state)}>
            {state === "ok" ? upgradeLabel : topUpLabel}
          </Button>
        </div>
      ) : (
        <div className="h-4.5" />
      )}
    </div>
  );
}

export default UsageMeter;
