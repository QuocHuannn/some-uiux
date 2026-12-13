"use client";
/** @registry name="cost-meter" type="ui" title="Cost meter" description="What a run costs while it streams: dollars and tokens roll like an odometer, a token rate, input/cached/output split and a budget line." */

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Odometer } from "./odometer";

export interface TokenCounts {
  input: number;
  output: number;
  cached?: number;
}
export interface TokenPrice {
  input: number;
  output: number;
  cached?: number;
}

export interface CostMeterProps {
  /** Tokens so far. Pass new counts as the run streams. */
  usage: TokenCounts;
  /** US dollars per million tokens. Cached input is billed at the input price when it has none. */
  price: TokenPrice;
  /** The run is live: the dot is lit and the rate shows. Turning it off announces the total once. */
  streaming?: boolean;
  /** A cap for this run in dollars. Amber from 80%, red past it. */
  budget?: number;
  /** The run's name in the header and in the region's label. */
  label?: string;
  className?: string;
}

const perMillion = (tokens: number, usd: number) => (tokens * usd) / 1_000_000;

/** Four decimals under $1, three under $10, two above, so a streaming run always shows a digit turning. */
export function formatCost(usd: number): string {
  const a = Math.abs(usd);
  return `$${usd.toFixed(a < 1 ? 4 : a < 10 ? 3 : 2)}`;
}
const num = (n: number) => Math.round(n).toLocaleString("en-US");

const SPLIT = [
  { key: "input", label: "Input", dot: "bg-sky-500/70 dark:bg-sky-400/70" },
  { key: "cached", label: "Cached", dot: "bg-sky-500/30 dark:bg-sky-400/30" },
  { key: "output", label: "Output", dot: "bg-violet-500/75 dark:bg-violet-400/75" },
] as const;

/** What a run costs while it streams: dollars and tokens on an odometer, the rate, the split and a budget line. */
export function CostMeter({ usage, price, streaming = false, budget, label = "This run", className }: CostMeterProps) {
  const cached = usage.cached ?? 0;
  const counts = { input: usage.input, cached, output: usage.output };
  const cost = {
    input: perMillion(usage.input, price.input),
    cached: perMillion(cached, price.cached ?? price.input),
    output: perMillion(usage.output, price.output),
  };
  const total = cost.input + cost.cached + cost.output;
  const tokens = usage.input + cached + usage.output;

  // Tokens per second from the last two seconds of counts.
  const samples = useRef<{ t: number; n: number }[]>([]);
  const [rate, setRate] = useState(0);
  useEffect(() => {
    if (!streaming) {
      samples.current = [];
      setRate(0);
      return;
    }
    const now = performance.now();
    const s = samples.current;
    s.push({ t: now, n: tokens });
    while (s.length > 1 && now - s[0]!.t > 2000) s.shift();
    const first = s[0]!;
    const dt = (now - first.t) / 1000;
    setRate(dt > 0.05 ? Math.max(0, (tokens - first.n) / dt) : 0);
  }, [tokens, streaming]);

  const used = budget ? total / budget : 0;
  const over = budget ? total - budget : 0;
  const tone = used > 1 ? "bg-red-500" : used >= 0.8 ? "bg-amber-500" : "bg-foreground/60";

  const wasStreaming = useRef(streaming);
  const [done, setDone] = useState("");
  useEffect(() => {
    if (wasStreaming.current && !streaming) setDone(`${label} finished: ${formatCost(total)} for ${num(tokens)} tokens.`);
    if (streaming) setDone("");
    wasStreaming.current = streaming;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streaming]);

  const status = streaming ? (rate > 0 ? `${num(rate)} tok/s` : "Starting") : tokens > 0 ? "Done" : "Not started";

  return (
    <section aria-label={`Cost of ${label}`} className={cn("flex flex-col gap-3 rounded-2xl border border-border bg-card px-5 py-4 shadow-xs", className)}>
      <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
        <span aria-hidden="true" className={cn("size-1.5 rounded-full", streaming ? "bg-sky-500" : "bg-muted-foreground/40")} />
        <span className="min-w-0 truncate">{label}</span>
        <span className="ml-auto tabular-nums">{status}</span>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <Odometer value={formatCost(total)} className="text-[28px] leading-8 font-semibold tracking-tight" />
        <span className="text-[13px] text-muted-foreground">
          <Odometer value={num(tokens)} className="font-medium text-foreground" /> tokens
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <div aria-hidden="true" className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-muted">
          {SPLIT.map((s) => (
            <span
              key={s.key}
              className={cn("h-full rounded-full transition-[flex-grow] duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none", s.dot)}
              style={{ flexGrow: tokens ? counts[s.key] / tokens : 0, flexBasis: 0 }}
            />
          ))}
        </div>
        <dl className="grid grid-cols-3 gap-2 text-[12px]">
          {SPLIT.map((s) => (
            <div key={s.key} className="flex min-w-0 flex-col">
              <dt className="flex items-center gap-1.5 text-muted-foreground">
                <span aria-hidden="true" className={cn("size-1.5 rounded-full", s.dot)} />
                {s.label}
              </dt>
              <dd className="flex flex-wrap gap-x-1 tabular-nums">
                <span>{num(counts[s.key])}</span>
                <span className="text-muted-foreground">{formatCost(cost[s.key])}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {budget !== undefined && budget > 0 && (
        <div className="flex flex-col gap-1.5 border-t pt-3">
          <div className="flex items-baseline justify-between text-[12.5px]">
            <span className="text-muted-foreground">Budget {formatCost(budget)}</span>
            <span className={cn("font-medium tabular-nums", used > 1 ? "text-red-600 dark:text-red-400" : used >= 0.8 && "text-amber-700 dark:text-amber-400")}>
              {used > 1 ? `Over by ${formatCost(over)}` : `${Math.round(used * 100)}% used`}
            </span>
          </div>
          <div aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-muted">
            <span className={cn("block h-full origin-left rounded-full transition-transform duration-(--su-dur-slow) ease-(--su-ease-inout) motion-reduce:transition-none", tone)} style={{ transform: `scaleX(${Math.min(1, used)})` }} />
          </div>
        </div>
      )}
      <span role="status" className="sr-only">
        {done}
      </span>
    </section>
  );
}
