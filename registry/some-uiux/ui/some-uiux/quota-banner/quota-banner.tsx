"use client";
/** @registry name="quota-banner" type="ui" title="Quota Banner" description="The chat state around a plan limit: a quiet warning line once most of the allowance is used, then, when it runs out, a panel that says what ran out and when it resets, with Upgrade and a smaller-model fallback, while the composer stays locked." */
/*
 * Adapted from assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/quota-banner.tsx @ec26e44.
 * Rewritten with a warn / out split, a fallback model action and a dismissible warning.
 */

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";

export type QuotaLevel = "ok" | "warn" | "out";

/** Where usage stands: "warn" from `warnAt` (a share of the limit), "out" when nothing is left. */
export function quotaLevel(used: number, limit: number, warnAt = 0.8): QuotaLevel {
  if (limit <= 0) return "ok";
  if (used >= limit) return "out";
  return used / limit >= warnAt ? "warn" : "ok";
}

export interface QuotaBannerProps {
  used: number;
  limit: number;
  /** Plural noun for what is counted: "messages", "credits", "images". */
  unit: string;
  /** When the allowance resets, already phrased: "in 2h 14m", "tomorrow at 9:00". */
  resetsIn: string;
  /** The plan the limit belongs to ("Free"). */
  plan?: string;
  /** Share of the limit at which the warning shows. Default 0.8. */
  warnAt?: number;
  onUpgrade?: () => void;
  /** Default "Upgrade". */
  upgradeLabel?: string;
  /** Keep chatting on a cheaper model that has allowance left. */
  onFallback?: () => void;
  /** Default "Use a smaller model". */
  fallbackLabel?: string;
  /** What the fallback costs or keeps ("Model S, 200 messages left"). */
  fallbackNote?: ReactNode;
  /** Warning only: hide it until the next level. */
  onDismiss?: () => void;
  className?: string;
}

const svg = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const I = {
  gauge: (
    <svg {...svg}>
      <path d="M2.5 11a5.5 5.5 0 1 1 11 0" />
      <path d="M8 11l2.5-3" />
    </svg>
  ),
  lock: (
    <svg {...svg}>
      <rect x="3" y="7" width="10" height="7" rx="1.5" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
    </svg>
  ),
  close: (
    <svg {...svg}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  ),
  arrow: (
    <svg {...svg}>
      <path d="M3 8h9.5M9 4.5L12.5 8 9 11.5" />
    </svg>
  ),
};

const fmt = (n: number) => n.toLocaleString("en-US");

function Meter({ used, limit, unit, tone }: { used: number; limit: number; unit: string; tone: string }) {
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  return (
    <span role="meter" aria-label={`${unit} used`} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(used, limit)} aria-valuetext={`${fmt(used)} of ${fmt(limit)} ${unit} used`} className="block h-1 w-full overflow-hidden rounded-full bg-foreground/[0.08] forced-colors:border">
      <span className={cn("block h-full rounded-full transition-[width] duration-500 ease-(--su-ease-out) forced-color-adjust-none motion-reduce:transition-none", tone)} style={{ width: `${pct}%` }} />
    </span>
  );
}

/**
 * The limit state of a chat. Renders nothing below `warnAt`; a one-line warning with a thin meter from there; and,
 * once nothing is left, a panel with what ran out, when it resets, Upgrade and an optional smaller-model fallback.
 * Lock the composer yourself with `quotaLevel(used, limit) === "out"`.
 */
export function QuotaBanner({ used, limit, unit, resetsIn, plan, warnAt = 0.8, onUpgrade, upgradeLabel = "Upgrade", onFallback, fallbackLabel = "Use a smaller model", fallbackNote, onDismiss, className }: QuotaBannerProps) {
  const titleId = useId();
  const level = quotaLevel(used, limit, warnAt);
  if (level === "ok") return null;
  const left = Math.max(0, limit - used);

  if (level === "warn") {
    return (
      <div data-slot="quota-banner" data-level="warn" role="status" className={cn("flex w-full flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl bg-amber-500/[0.07] px-3 py-2 text-[13px] text-amber-900 shadow-[0_0_0_1px_rgb(245_158_11/0.22)] animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)] dark:bg-amber-500/10 dark:text-amber-200 dark:shadow-[0_0_0_1px_rgb(251_191_36/0.2)]", className)}>
        <span className="flex min-w-0 flex-[1_1_14rem] flex-col gap-1.5">
          <span className="flex min-w-0 items-center gap-2">
            <span className="flex-none [&>svg]:size-3.5">{I.gauge}</span>
            <span className="min-w-0">
              <span className="font-medium">{`${fmt(left)} ${unit} left`}</span>
              <span className="opacity-80">{` · resets ${resetsIn}`}</span>
            </span>
          </span>
          <Meter used={used} limit={limit} unit={unit} tone="bg-amber-500" />
        </span>
        <span className="-mr-1 ml-auto flex flex-none items-center gap-0.5">
          {onUpgrade && (
            <Button size="xs" variant="ghost" onClick={onUpgrade} className="text-current not-disabled:hover:bg-amber-500/12 not-disabled:hover:text-current">
              {upgradeLabel}
            </Button>
          )}
          {onDismiss && <Button size="xs" variant="ghost" icon={I.close} aria-label="Dismiss usage warning" onClick={onDismiss} className="text-current not-disabled:hover:bg-amber-500/12 not-disabled:hover:text-current" />}
        </span>
      </div>
    );
  }

  return (
    <section data-slot="quota-banner" data-level="out" role="alert" aria-labelledby={titleId} className={cn("flex w-full flex-col gap-3 rounded-2xl border border-border bg-card p-4 text-[13px] shadow-[0_1px_2px_rgb(0_0_0/0.04)] animate-[su-fade-in_var(--su-dur)_var(--su-ease-out)]", className)}>
      <div className="flex items-start gap-3">
        <span className="grid size-8 flex-none place-items-center rounded-full bg-muted text-muted-foreground [&>svg]:size-4">{I.lock}</span>
        <div className="min-w-0 flex-1">
          <p id={titleId} className="text-[14px] font-medium text-foreground text-balance">
            {`You've used all ${fmt(limit)} ${unit}${plan ? ` on the ${plan} plan` : ""}`}
          </p>
          <p className="mt-0.5 leading-snug text-muted-foreground">{`Your allowance resets ${resetsIn}. Upgrade to keep going now.`}</p>
        </div>
      </div>
      <Meter used={used} limit={limit} unit={unit} tone="bg-red-500" />
      <div className="flex flex-wrap items-center gap-2">
        {onUpgrade && (
          <Button size="sm" iconRight={I.arrow} onClick={onUpgrade}>
            {upgradeLabel}
          </Button>
        )}
        {onFallback && (
          <Button size="sm" variant="secondary" onClick={onFallback}>
            {fallbackLabel}
          </Button>
        )}
        {fallbackNote && <span className="min-w-0 text-[12px] text-muted-foreground">{fallbackNote}</span>}
      </div>
    </section>
  );
}

export default QuotaBanner;
