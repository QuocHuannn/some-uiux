"use client";
/** @registry name="points-boost" type="ui" title="Points Boost" description="A callout for a time-limited points multiplier that informs without rushing: the multiplier as a tile, what it applies to, and when it runs in the reader's own time zone (Starts Saturday at 9:00 AM, Until 9:00 PM tonight, about 3 hours left, Ended yesterday). No ticking seconds, no red and no pulsing; the words update each minute and at midnight, a start or end while the page is open is read once, and it can be dismissed in one press." */
/* Adapted from trophyso/ui (MIT, © 2026 Trophy) apps/www/registry/trophy/ui/points-boost.tsx @bf4d489. */

import { useEffect, useState, type ReactNode } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { MotionStyle } from "@/lib/some-uiux/motion";
import { Button } from "../button";

export type PointsBoostStatus = "scheduled" | "active" | "finished";

export interface PointsBoostProps {
  /** 2 reads "×2". */
  multiplier: number;
  title: string;
  /** What it applies to: "Every lesson you finish this weekend." */
  description?: ReactNode;
  /** When it starts and ends: a Date or an ISO time. Without them the boost is simply active. */
  start?: string | Date;
  end?: string | Date;
  /** Overrides the status the times give. */
  status?: PointsBoostStatus;
  /** A button or link: { label, href } or { label, onClick }. */
  action?: { label: string; href?: string; onClick?: () => void };
  /** Shows a close button; one press calls it. Move focus somewhere stable when you unmount the boost. */
  onDismiss?: () => void;
  /** The time zone for times and day words. Default: the reader's own. */
  timeZone?: string;
  /** A fixed clock, for previews and tests. Default: the real time, read after mount and each minute. */
  now?: Date | number;
  /** Read a start or an end that happens while the page is open. Never on load. Default true. */
  announce?: boolean;
  className?: string;
}

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** The real time, null on the server and the first render; then once a minute on the minute, and when the tab returns. */
export function useMinuteClock(enabled = true): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      const n = Date.now();
      setNow(n);
      clearTimeout(t);
      t = setTimeout(tick, MIN - (n % MIN) + 50);
    };
    const onVisible = () => {
      if (!document.hidden) tick();
    };
    tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled]);
  return enabled ? now : null;
}

const toTime = (v: string | Date | undefined) => {
  if (v === undefined) return null;
  const t = (v instanceof Date ? v : new Date(v)).getTime();
  return Number.isNaN(t) ? null : t;
};

/** "today", "tonight", "tomorrow", "yesterday", a weekday within the week, or a date; in `timeZone`. */
function dayWord(t: number, now: number, timeZone?: string) {
  const key = (x: number) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(x);
  const diff = Math.round((Date.parse(key(t)) - Date.parse(key(now))) / DAY);
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hourCycle: "h23" }).format(t));
  if (diff === 0) return hour >= 18 ? "tonight" : "today";
  if (diff === 1) return "tomorrow";
  if (diff === -1) return "yesterday";
  if (Math.abs(diff) < 7) return new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long" }).format(t);
  return new Intl.DateTimeFormat("en-US", { timeZone, month: "short", day: "numeric" }).format(t);
}

/** A span of time in rounded words ("about 3 hours"), never finer than an hour and never a ticking count. */
function roughly(ms: number) {
  if (ms < HOUR) return "less than an hour";
  if (ms < DAY) {
    const h = Math.round(ms / HOUR);
    return `about ${h} ${h === 1 ? "hour" : "hours"}`;
  }
  const d = Math.round(ms / DAY);
  return `about ${d} ${d === 1 ? "day" : "days"}`;
}

const Clock = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden="true" className="size-3.5 flex-none">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M8 4.75V8l2 1.5" />
  </svg>
);
const Close = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" aria-hidden="true" className="size-3.5">
    <path d="m4.5 4.5 7 7m0-7-7 7" />
  </svg>
);

/**
 * The status comes from the times and the clock unless you pass one. Times are written in the reader's own zone with
 * a day word that rolls over at their midnight; the clock moves once a minute, so nothing on the card ticks.
 */
export function PointsBoost({ multiplier, title, description, start, end, status: statusProp, action, onDismiss, timeZone, now: nowProp, announce = true, className }: PointsBoostProps) {
  const live = useMinuteClock(nowProp === undefined);
  const now = nowProp === undefined ? live : typeof nowProp === "number" ? nowProp : nowProp.getTime();
  const from = toTime(start);
  const to = toTime(end);
  const status: PointsBoostStatus = statusProp ?? (now === null ? "active" : from !== null && now < from ? "scheduled" : to !== null && now >= to ? "finished" : "active");
  const known = statusProp !== undefined || now !== null;
  const fmt = (t: number) => new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(t);

  let when = "";
  let left = "";
  if (now !== null) {
    if (status === "scheduled" && from !== null) {
      when = `Starts ${dayWord(from, now, timeZone)} at ${fmt(from)}`;
      left = from - now < DAY ? `in ${roughly(from - now)}` : "";
    } else if (status === "active" && to !== null) {
      const d = dayWord(to, now, timeZone);
      when = d === "today" || d === "tonight" ? `Until ${fmt(to)} ${d}` : `Until ${d} at ${fmt(to)}`;
      left = `${roughly(to - now)} left`;
    } else if (status === "finished" && to !== null) {
      // "Ended tonight at 7:00 PM" reads oddly once it is over: past ends say "today".
      const d = dayWord(to, now, timeZone);
      when = `Ended ${d === "tonight" ? "today" : d} at ${fmt(to)}`;
    }
  }
  const x = `×${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(multiplier)}`;

  // A start or an end while the page is open: read once and the tile pops. The first known status says nothing.
  const [seen, setSeen] = useState<{ status: PointsBoostStatus | null; text: string; changed: number }>({ status: known ? status : null, text: "", changed: 0 });
  if (known && seen.status !== status) {
    const text = seen.status === null || !announce ? "" : status === "active" ? `${title} has started: points count ${x.slice(1)} times${to !== null && now !== null ? ` until ${fmt(to)}` : ""}.` : status === "finished" ? `${title} has ended. Points you earned during it are yours.` : "";
    setSeen({ status, text, changed: seen.status === null ? seen.changed : seen.changed + 1 });
  }

  const done = status === "finished";
  return (
    <div className={cn("relative flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-border bg-card p-3.5 pr-3 text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)]", onDismiss && "pr-10", className)}>
      <MotionStyle />
      <div className="flex min-w-0 flex-1 basis-60 items-center gap-3.5">
        <span
          key={seen.changed}
          data-su-m={seen.changed > 0 && status === "active" ? "pop" : undefined}
          aria-hidden="true"
          className={cn(
            "grid h-12 min-w-12 flex-none place-items-center rounded-xl px-2 text-[19px] font-semibold tabular-nums tracking-tight",
            done ? "bg-muted text-muted-foreground" : "bg-[color-mix(in_oklab,var(--su-accent,var(--primary))_12%,var(--card))] text-[var(--su-accent,var(--primary))] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--su-accent,var(--primary))_25%,transparent)]",
          )}
        >
          {x}
        </span>
        <div className="min-w-0">
          <p className="text-[13.5px] font-semibold leading-snug">
            <span className="sr-only">{`${x.slice(1)} times points, ${status === "scheduled" ? "coming up" : done ? "ended" : "on now"}: `}</span>
            {title}
          </p>
          {description && <p className="mt-0.5 text-[12.5px] leading-snug text-muted-foreground">{description}</p>}
          <p className="mt-1 flex min-h-[18px] flex-wrap items-center gap-x-1.5 text-[12px] tabular-nums text-muted-foreground">
            {when && <Clock />}
            {when && <span className="min-w-0 flex-1">{left ? `${when}, ${left}` : when}</span>}
            {done && <span className="basis-full">Points you earned during it are yours.</span>}
          </p>
        </div>
      </div>
      {action && (
        <div className="ml-auto flex-none">
          {action.href ? (
            <a href={action.href} onClick={action.onClick} className={cn("inline-flex h-7 items-center rounded-[8px] px-3 text-[12.5px] font-medium shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.05)] transition-colors hover:bg-muted pointer-coarse:h-9", focusRing)}>
              {action.label}
            </a>
          ) : (
            <Button size="sm" variant={done ? "secondary" : "primary"} onClick={action.onClick}>
              {action.label}
            </Button>
          )}
        </div>
      )}
      {onDismiss && (
        <button type="button" aria-label={`Dismiss ${title}`} onClick={onDismiss} className={cn("absolute right-2 top-2 grid size-7 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground pointer-coarse:size-9", focusRing)}>
          <Close />
        </button>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {seen.text}
      </p>
    </div>
  );
}

export default PointsBoost;
