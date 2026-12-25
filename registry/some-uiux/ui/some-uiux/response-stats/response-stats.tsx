"use client";
/* Response Stats: a stats strip under one assistant message for one model call. Status in words, first token, speed with a
   sparkline, output tokens and cost on odometers, and Details: a phase ribbon and a token table with prices. With no props
   it plays three sample calls once it is on screen. */

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Sparkline } from "@/components/ui/some-uiux/chart/sparkline";
import { modelIcon } from "@/lib/some-uiux/icons/model-icons";
import { Fold, MotionStyle, Odometer, usePlay } from "@/lib/some-uiux/motion";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export type ResponseStatus = "waiting" | "streaming" | "done" | "stopped" | "failed";

export interface ResponseUsage {
  input: number;
  output: number;
  cached?: number;
  reasoning?: number;
}
export interface ResponsePricing {
  input: number;
  output: number;
  cached?: number;
  reasoning?: number;
}
export interface ResponseTimings {
  queue?: number;
  firstToken?: number;
  reasoning?: number;
  total?: number;
  rates?: number[];
}

export interface ResponseStatsProps {
  status?: ResponseStatus;
  model?: string;
  usage?: ResponseUsage;
  pricing?: ResponsePricing;
  timings?: ResponseTimings;
  error?: string;
  defaultExpanded?: boolean;
  expanded?: boolean;
  onExpandedChange?: (open: boolean) => void;
  onRetry?: () => void;
  icon?: ReactNode;
  className?: string;
}

/* ── Maths ── */

/** Cost in US dollars per kind of token; cached falls back to the input price, reasoning to the output price. */
export function responseCosts(usage: ResponseUsage, pricing: ResponsePricing) {
  const input = (usage.input * pricing.input) / 1e6;
  const cached = ((usage.cached ?? 0) * (pricing.cached ?? pricing.input)) / 1e6;
  const output = (usage.output * pricing.output) / 1e6;
  const reasoning = ((usage.reasoning ?? 0) * (pricing.reasoning ?? pricing.output)) / 1e6;
  return { input, cached, output, reasoning, total: input + cached + output + reasoning };
}

/** Tokens per second from first token to `end` ms, counting reasoning tokens with output. */
export function responseSpeed(usage: ResponseUsage, firstToken: number | undefined, end: number | undefined): number | undefined {
  if (firstToken === undefined || end === undefined || end <= firstToken) return undefined;
  return (usage.output + (usage.reasoning ?? 0)) / ((end - firstToken) / 1000);
}

const usd = (n: number) => `$${n.toFixed(4)}`;
const secs = (ms: number) => `${(ms / 1000).toFixed(1)}s`;
const dur = (ms: number) => (ms < 1000 ? `${Math.round(ms)}ms` : secs(ms));
const int = (n: number) => Math.round(n).toLocaleString("en-US");

/* ── Sample runs ── */

export interface ResponseSample {
  model: string;
  outcome: "done" | "stopped" | "failed";
  usage: ResponseUsage;
  pricing: ResponsePricing;
  timings: Required<Omit<ResponseTimings, "rates">>;
  /** When it stops or fails, in ms from send. */
  cutAt?: number;
  error?: string;
}

export const RESPONSE_SAMPLE: ResponseSample = {
  model: "Atlas 5",
  outcome: "done",
  usage: { input: 1840, cached: 12600, output: 412, reasoning: 236 },
  pricing: { input: 3, cached: 0.3, output: 15 },
  timings: { queue: 140, firstToken: 420, reasoning: 1100, total: 3600 },
};

/** The props a sample call has at `t` ms from send. */
export function sampleAt(s: ResponseSample, t: number): Required<Pick<ResponseStatsProps, "status" | "usage" | "timings">> & { error?: string } {
  const { firstToken, reasoning, total, queue } = s.timings;
  const end = s.outcome === "done" ? total : (s.cutAt ?? total);
  const at = Math.min(t, end);
  const thinkEnd = firstToken + reasoning;
  const rTok = (s.usage.reasoning ?? 0) * Math.min(1, Math.max(0, (at - firstToken) / reasoning));
  const oTok = s.usage.output * Math.min(1, Math.max(0, (at - thinkEnd) / (total - thinkEnd)));
  const usage = { ...s.usage, reasoning: Math.round(rTok), output: Math.round(oTok) };
  const settled = t >= end;
  const status: ResponseStatus = settled ? s.outcome : at < firstToken ? "waiting" : "streaming";
  // A rising speed series, sampled every 150ms of streaming.
  const rates: number[] = [];
  for (let x = firstToken + 150; x <= at; x += 150) {
    const sp = responseSpeed({ input: 0, output: Math.round(s.usage.output * Math.min(1, Math.max(0, (x - thinkEnd) / (total - thinkEnd)))), reasoning: Math.round((s.usage.reasoning ?? 0) * Math.min(1, (x - firstToken) / reasoning)) }, firstToken, x);
    if (sp) rates.push(Math.round(sp * (0.9 + 0.1 * Math.min(1, (x - firstToken) / 1200))));
  }
  return {
    status,
    usage,
    timings: { queue, firstToken: at >= firstToken ? firstToken : undefined, reasoning: at > firstToken ? Math.min(reasoning, at - firstToken) : undefined, total: settled || status === "streaming" ? at : undefined, rates },
    error: settled && s.outcome === "failed" ? s.error : undefined,
  };
}

const SAMPLES: ResponseSample[] = [
  RESPONSE_SAMPLE,
  { ...RESPONSE_SAMPLE, outcome: "stopped", cutAt: 3000 },
  { ...RESPONSE_SAMPLE, outcome: "failed", cutAt: 1600, error: "Connection reset by the provider" },
];

/** The first sample call, finished. */
const SETTLED = sampleAt(RESPONSE_SAMPLE, 1e9);

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeReduced(on: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener("change", on);
  return () => mq.removeEventListener("change", on);
}

/** Plays the three sample calls in turn, once, after the strip comes on screen. Reduced motion: the first, settled. */
function useSampleRuns(on: boolean, el: React.RefObject<HTMLElement | null>) {
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCED_QUERY).matches, () => false);
  const [frame, setFrame] = useState(() => sampleAt(SAMPLES[0], 0));
  useEffect(() => {
    const node = el.current;
    if (!on || !node || reduced) return;
    let timer = 0;
    let started = false;
    const run = (i: number) => {
      const s = SAMPLES[i];
      const t0 = performance.now();
      const end = s.outcome === "done" ? s.timings.total : (s.cutAt ?? s.timings.total);
      const tick = () => {
        const t = performance.now() - t0;
        setFrame(sampleAt(s, t));
        if (t < end) timer = window.setTimeout(tick, 100);
        else if (i + 1 < SAMPLES.length) timer = window.setTimeout(() => run(i + 1), 2600);
      };
      tick();
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started) {
        started = true;
        run(0);
      }
    });
    io.observe(node);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [on, el, reduced]);
  return on && reduced ? SETTLED : frame;
}

/* ── Glyphs ── */

const S = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const Spark = () => (
  <svg viewBox="0 0 16 16" aria-hidden fill="currentColor" className="text-[#d9714a]">
    {Array.from({ length: 12 }, (_, i) => (
      <rect key={i} x="7.4" y="1" width="1.2" height="6" rx=".6" transform={`rotate(${i * 30} 8 8)`} />
    ))}
  </svg>
);

function StatusGlyph({ status }: { status: ResponseStatus }) {
  const play = usePlay(status, (_, n) => (n === "done" ? "draw" : n === "failed" ? "shake" : undefined));
  return (
    <span key={status} data-su-m={play} aria-hidden className="grid size-3.5 place-items-center">
      {status === "waiting" ? (
        <span className="size-1.5 rounded-full bg-muted-foreground/70" />
      ) : status === "streaming" ? (
        <span className="size-2.5 animate-spin rounded-full border-[1.5px] border-current border-t-transparent text-[var(--su-accent,var(--primary))] motion-reduce:animate-none" />
      ) : status === "done" ? (
        <svg {...S} className="size-3.5 text-[var(--su-success,#16a34a)]">
          <path className="su-m-stroke" pathLength={1} strokeDasharray={1} d="m3.5 8.5 3 3 6-7" />
        </svg>
      ) : status === "stopped" ? (
        <svg viewBox="0 0 16 16" className="size-3 text-muted-foreground">
          <rect x="3.5" y="3.5" width="9" height="9" rx="2" fill="currentColor" />
        </svg>
      ) : (
        <svg {...S} className="size-3.5 text-[var(--su-danger,#dc2626)]">
          <path className="su-m-stroke" pathLength={1} strokeDasharray={1} d="m4.5 4.5 7 7m0-7-7 7" />
        </svg>
      )}
    </span>
  );
}

/* ── Strip ── */

const PHASE = {
  queue: { label: "Queue", swatch: "bg-[repeating-linear-gradient(135deg,color-mix(in_srgb,var(--foreground)_22%,transparent)_0_1.5px,transparent_1.5px_4px)]" },
  prefill: { label: "Prefill", swatch: "bg-[color-mix(in_srgb,var(--foreground)_16%,var(--card))]" },
  reasoning: { label: "Reasoning", swatch: "bg-[#c9b3f5] dark:bg-[#7a5fc0]" },
  output: { label: "Output", swatch: "bg-[#a9dcf5] dark:bg-[#1d5f86]" },
} as const;

export function ResponseStats(props: ResponseStatsProps) {
  const root = useRef<HTMLElement>(null);
  // The sample calls play when nothing of a call is given. Of a call that is given, what is missing stays blank.
  const sample = [props.status, props.model, props.usage, props.pricing, props.timings, props.error].every((p) => p === undefined);
  const frame = useSampleRuns(sample, root);
  const call: ResponseStatsProps = sample ? { ...frame, model: RESPONSE_SAMPLE.model, pricing: RESPONSE_SAMPLE.pricing } : props;
  const { status, model, usage, pricing, timings = {}, error } = call;
  const { defaultExpanded = false, expanded, onExpandedChange, onRetry, icon, className } = props;

  const [ownOpen, setOwnOpen] = useState(defaultExpanded);
  const open = expanded ?? ownOpen;
  const setOpen = (v: boolean) => {
    setOwnOpen(v);
    onExpandedChange?.(v);
  };
  const panelId = useId();

  // Live speed while streaming when no series is given: the last second of counts.
  const [measured, setMeasured] = useState<number[]>([]);
  const hist = useRef<{ t: number; n: number }[]>([]);
  // Another call, or a retry, starts without the speed of the last one.
  const [was, setWas] = useState(status);
  if (was !== status) {
    setWas(status);
    if (status === "waiting" || status === "streaming") setMeasured([]);
  }
  const outSoFar = (usage?.output ?? 0) + (usage?.reasoning ?? 0);
  useEffect(() => {
    if (status !== "streaming") hist.current = [];
    if (status !== "streaming" || timings.rates) return;
    const now = performance.now();
    hist.current = [...hist.current.filter((h) => now - h.t < 1000), { t: now, n: outSoFar }];
    const first = hist.current[0];
    if (now - first.t > 200) {
      const r = ((outSoFar - first.n) / (now - first.t)) * 1000;
      setMeasured((m) => [...m.slice(-40), Math.round(r)]);
    }
  }, [outSoFar, status, timings.rates]);

  const settled = status === "done" || status === "stopped" || status === "failed";
  const rates = timings.rates ?? measured;
  const average = usage && responseSpeed(usage, timings.firstToken, timings.total);
  const speed = status === "waiting" ? undefined : status === "streaming" && rates.length ? rates[rates.length - 1] : average;
  const costs = usage && pricing && responseCosts(usage, pricing);
  const end = timings.total;

  const statusText =
    status === "waiting" ? "Waiting" : status === "streaming" ? "Streaming" : status === "done" ? `Done${end !== undefined ? ` in ${secs(end)}` : ""}` : status === "stopped" ? `Stopped${end !== undefined ? ` at ${secs(end)}` : ""}` : `Failed${end !== undefined ? ` at ${secs(end)}` : ""}`;
  const spent = [usage && `${int(usage.output)} output tokens${speed ? ` at ${Math.round(speed)} tokens per second` : ""}`, costs && usd(costs.total)].filter(Boolean).join(", ");
  const announce = settled ? `${model ? `${model}: ` : ""}${statusText}.${error ? ` ${error}.` : ""}${spent && ` ${spent}.`}` : "";

  const cell = "min-w-0 px-3 py-2.5 sm:px-3.5";
  const label = "text-[12.5px] leading-4 text-muted-foreground";
  const value = "mt-1 flex items-center gap-1.5 text-[15px] leading-5 font-medium tabular-nums text-foreground";

  return (
    <section ref={root} aria-label={model ? `${model} response stats` : "Response stats"} className={cn("w-full overflow-hidden rounded-[14px] border border-border bg-card text-foreground", className)}>
      <MotionStyle />
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
      <div className="flex min-h-11 items-center gap-2 px-3 py-2 sm:px-3.5">
        <span aria-hidden className="grid size-[18px] flex-none place-items-center [&>svg]:size-full">
          {icon ?? (model && modelIcon(model)) ?? <Spark />}
        </span>
        {model && <span className="truncate text-[14px] font-medium">{model}</span>}
        {status && (
          <span className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">
            <StatusGlyph status={status} />
            <span className="truncate">{statusText}</span>
          </span>
        )}
        <span className="flex-1" />
        {status === "failed" && onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry} className="animate-[su-pop_var(--su-dur)_var(--su-ease-out)_both] motion-reduce:animate-none">
            Retry
          </Button>
        )}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className={cn("-mr-1 flex h-7 items-center gap-1 rounded-md px-2 text-[13px] text-muted-foreground transition-colors hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] hover:text-foreground", focusRing)}
        >
          Details
          <svg {...S} className={cn("size-3.5 transition-transform duration-(--su-dur-fast) motion-reduce:transition-none", open && "rotate-180")}>
            <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
          </svg>
        </button>
      </div>
      {error && status === "failed" && <p className="-mt-1 px-3 pb-2 text-[13px] text-[#c42a2a] sm:px-3.5 dark:text-[#ff7b7b]">{error}</p>}

      <dl className="grid grid-cols-2 border-t border-border sm:grid-cols-4 [&>div]:border-border [&>div:nth-child(2n)]:border-l sm:[&>div:not(:first-child)]:border-l max-sm:[&>div:nth-child(n+3)]:border-t">
        <div className={cell}>
          <dt className={label}>First token</dt>
          <dd className={value}>{timings.firstToken !== undefined ? dur(timings.firstToken) : <span className="text-muted-foreground">-</span>}</dd>
        </div>
        <div className={cell}>
          <dt className={label}>Speed</dt>
          <dd className={value}>
            {speed !== undefined ? (
              <>
                <span className="whitespace-nowrap">
                  <Odometer value={Math.round(speed)} />
                  <span className="ml-1 text-[13px] font-normal text-muted-foreground">tok/s</span>
                </span>
                {rates.length > 1 && <Sparkline values={rates} label="Speed, tokens per second" color="#1ea1e6" smooth endDot={false} width={42} height={16} className="ml-0.5 hidden min-[380px]:block" />}
              </>
            ) : (
              <span className="text-muted-foreground">-</span>
            )}
          </dd>
        </div>
        <div className={cell}>
          <dt className={label}>Output tokens</dt>
          <dd className={value}>{status === "waiting" || !usage ? <span className="text-muted-foreground">-</span> : <Odometer value={usage.output} format={int} />}</dd>
        </div>
        <div className={cell}>
          <dt className={label}>Cost</dt>
          <dd className={value}>
            {costs ? <Odometer value={costs.total} format={usd} /> : <span className="text-muted-foreground">-</span>}
          </dd>
        </div>
      </dl>

      <Fold open={open}>
        <div id={panelId} role="region" aria-label={model ? `${model} call details` : "Call details"} className="border-t border-border px-3 pt-3 pb-3.5 sm:px-3.5">
          <PhaseRibbon timings={timings} rates={rates} status={status} />
          {usage && <table className="mt-4 w-full text-[13px] tabular-nums">
            <caption className="sr-only">Tokens, price per million and cost</caption>
            <thead>
              <tr className="text-muted-foreground [&>th]:pb-1.5 [&>th]:font-normal">
                <th scope="col" className="text-left">Tokens</th>
                <th scope="col" className="text-right">Count</th>
                <th scope="col" className="text-right">Rate</th>
                <th scope="col" className="text-right">Cost</th>
              </tr>
            </thead>
            <tbody className="[&>tr]:border-t [&>tr]:border-border [&_td]:py-1.5 [&_th]:py-1.5">
              {(
                [
                  ["Input", usage.input, pricing?.input, costs?.input],
                  ["Cached input", usage.cached, pricing?.cached ?? pricing?.input, costs?.cached],
                  ["Output", usage.output, pricing?.output, costs?.output],
                  ["Reasoning", usage.reasoning, pricing?.reasoning ?? pricing?.output, costs?.reasoning],
                ] as const
              )
                .filter(([, n]) => n !== undefined)
                .map(([name, n, rate, cost]) => (
                  <tr key={name}>
                    <th scope="row" className="text-left font-normal text-muted-foreground">{name}</th>
                    <td className="text-right">{int(n ?? 0)}</td>
                    <td className="text-right text-muted-foreground">{rate === undefined ? "-" : `$${rate.toFixed(2)} / M`}</td>
                    <td className="text-right">{cost === undefined ? "-" : usd(cost)}</td>
                  </tr>
                ))}
              <tr className="font-semibold">
                <th scope="row" className="text-left">Total</th>
                <td className="text-right">{int(usage.input + (usage.cached ?? 0) + usage.output + (usage.reasoning ?? 0))}</td>
                <td />
                <td className="text-right">{costs ? usd(costs.total) : "-"}</td>
              </tr>
            </tbody>
          </table>}
        </div>
      </Fold>
    </section>
  );
}

function PhaseRibbon({ timings, rates, status }: { timings: ResponseTimings; rates: number[]; status?: ResponseStatus }) {
  const total = timings.total ?? timings.firstToken ?? timings.queue ?? 0;
  const queue = Math.min(timings.queue ?? 0, total);
  const ft = timings.firstToken;
  const prefill = ft !== undefined ? Math.max(0, ft - queue) : Math.max(0, total - queue);
  const reasoning = ft !== undefined ? Math.min(timings.reasoning ?? 0, total - ft) : 0;
  const output = ft !== undefined ? Math.max(0, total - ft - reasoning) : 0;
  const parts = [
    { key: "queue" as const, ms: queue },
    { key: "prefill" as const, ms: prefill },
    { key: "reasoning" as const, ms: reasoning },
    { key: "output" as const, ms: output },
  ];
  const pct = (ms: number) => (total > 0 ? (ms / total) * 100 : 0);
  const seg = "h-full transition-[width] duration-(--su-dur-slow) ease-(--su-ease-in-out) motion-reduce:transition-none";
  return (
    <div>
      <div className="relative pt-5">
        {ft !== undefined && total > 0 && (
          <div className="absolute top-0 bottom-0 z-10 border-l border-foreground/80" style={{ left: `${pct(ft)}%` }}>
            <span className="absolute -top-0.5 left-1 whitespace-nowrap text-[12px] text-muted-foreground">
              First token <span className="text-foreground">{dur(ft)}</span>
            </span>
          </div>
        )}
        <div className="flex h-5 w-full overflow-hidden rounded-[5px] bg-[color-mix(in_srgb,var(--foreground)_5%,transparent)]" aria-hidden>
          {parts.map((p) =>
            p.key === "output" ? (
              <div key={p.key} className={cn(seg, "relative", PHASE.output.swatch)} style={{ width: `${pct(p.ms)}%` }}>
                {rates.length > 1 && (
                  <Sparkline values={rates} label="" color="#1ea1e6" area smooth fluid endDot={false} height={20} className="absolute inset-0 h-full" />
                )}
              </div>
            ) : (
              <div key={p.key} className={cn(seg, PHASE[p.key].swatch)} style={{ width: `${pct(p.ms)}%` }} />
            ),
          )}
        </div>
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px]" aria-label="Phases">
        {parts
          .filter((p) => p.ms > 0 || (p.key === "output" && status === "streaming"))
          .map((p) => (
            <li key={p.key} className="flex items-center gap-1.5">
              <span aria-hidden className={cn("size-2.5 flex-none", p.key === "queue" ? "rounded-[2px]" : p.key === "prefill" ? "rounded-full" : "rounded-[3px]", PHASE[p.key].swatch, p.key === "output" && "rounded-full bg-[#1ea1e6] dark:bg-[#1ea1e6]")} />
              <span className="text-muted-foreground">{PHASE[p.key].label}</span>
              <span className="tabular-nums">{dur(p.ms)}</span>
            </li>
          ))}
      </ul>
    </div>
  );
}

export default ResponseStats;
