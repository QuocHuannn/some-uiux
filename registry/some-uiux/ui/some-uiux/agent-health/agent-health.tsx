"use client";
/** @registry name="agent-health" type="block" title="Agent health" description="One card that answers whether an agent is OK and what to do next: a 0-100 gauge with its change and a milestone countdown, signals with sparklines, a model-written summary and one recommended action." */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Badge } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { Sparkline } from "@/components/ui/some-uiux/chart/sparkline";
import { Progress } from "@/components/ui/some-uiux/progress";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ThinkingState } from "@/components/ui/some-uiux/thinking-state/thinking-state";
import { cn } from "@/lib/some-uiux/utils";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { MOTION } from "@/lib/some-uiux/motion-utils";
import { prefersReducedMotion } from "@/lib/some-uiux/motion";
import {
  BAND_LABEL,
  DEFAULT_CUTS,
  STATUS_LABEL,
  bandOf,
  bandStatus,
  changeText,
  countdownText,
  daysUntil,
  periodLabel,
  signalStatus,
  stretchPercent,
  type HealthBand,
  type HealthCuts,
  type HealthMilestone,
  type HealthSignalKind,
  type HealthStatus,
} from "./agent-health-utils";

export type { HealthBand, HealthCuts, HealthMilestone, HealthSignalKind, HealthStatus } from "./agent-health-utils";

export interface HealthSignal {
  id: string;
  label: string;
  description: string;
  /** The current value as text: "93.1%", "$412 of $600". */
  value: string;
  /** The sparkline. Give every period the same number of points so the lines can animate. */
  values: number[];
  /** Picks a default icon. */
  kind?: HealthSignalKind;
  /** Your own 16px icon. */
  icon?: ReactNode;
  /** Makes the label a link. */
  href?: string;
  /** The status, or leave it out and give `current` and `thresholds`. */
  status?: HealthStatus;
  current?: number;
  /** good above risk: higher is better. good below risk: lower is better. */
  thresholds?: { good: number; risk: number };
}

export interface HealthAction {
  /** The recommendation: "Errors are up 2.4x since prompt v14 went live." */
  text: string;
  /** The primary button. Without it only the text shows. */
  label?: string;
  /** The quieter button: "Open failing runs". */
  secondaryLabel?: string;
  id?: string;
}

export interface HealthPeriod {
  score: number;
  /** The score of the period before: the change is score minus this. */
  previousScore?: number;
  signals: HealthSignal[];
  milestone?: HealthMilestone;
  /** A summary you already have: shown until `summarize` writes another. */
  summary?: string;
  action?: HealthAction;
}

export interface HealthAgent {
  name: string;
  environment?: string;
  owner?: string;
  /** A small logo or glyph before the name (decorative, about 16px), such as a customer's mark on an account card. */
  mark?: ReactNode;
}

/** What `summarize` and `onAction` get: plain data. */
export interface HealthInput {
  agent: HealthAgent;
  period: string;
  score: number;
  band: HealthBand;
  signals: { id: string; label: string; description: string; value: string; status: HealthStatus }[];
  milestone?: { label: string; date: string };
}

export interface AgentHealthProps {
  agent: HealthAgent;
  periods: Record<string, HealthPeriod>;
  period?: string;
  defaultPeriod?: string;
  onPeriodChange?: (key: string) => void;
  /** Your model call: return the text, or yield chunks to stream it. Honour `signal`: Stop aborts it. */
  summarize?: (input: HealthInput, signal: AbortSignal) => Promise<string> | AsyncIterable<string>;
  /** Named in "Written by <model> from the signals above." */
  model?: string;
  /** Runs the recommended action: resolve (optionally with the done line) or throw to show the message and Try again. */
  onAction?: (action: HealthAction, input: HealthInput, signal: AbortSignal) => Promise<string | void>;
  /** The quieter button. */
  onSecondary?: (action: HealthAction) => void;
  /** The moment the countdown counts from. Default now. */
  asOf?: Date | string | number;
  /** Score at or above `healthy` is Healthy; at or above `watch` is Watch. Default 80, 60. */
  cuts?: HealthCuts;
  className?: string;
}

/* ── Glyphs ── */

const g = { viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

const KIND_ICON: Record<HealthSignalKind, ReactNode> = {
  rate: (
    <svg {...g}>
      <circle cx="8" cy="8" r="5.75" />
      <path d="m5.5 8.2 1.7 1.7 3.3-3.6" />
    </svg>
  ),
  cost: (
    <svg {...g}>
      <path d="M8 2.5v11M10.5 5c-.4-.9-1.3-1.5-2.5-1.5-1.6 0-2.8.9-2.8 2.1s1.1 1.7 2.8 2.1 2.8.9 2.8 2.2-1.2 2.1-2.8 2.1c-1.3 0-2.2-.6-2.7-1.5" />
    </svg>
  ),
  latency: (
    <svg {...g}>
      <circle cx="8" cy="8.5" r="5.25" />
      <path d="M8 5.5v3l2 1.25M6.5 1.75h3" />
    </svg>
  ),
  eval: (
    <svg {...g}>
      <path d="M3 3.25h10v9.5H3zM5.5 6.5h5M5.5 9.5h3" />
    </svg>
  ),
  override: (
    <svg {...g}>
      <path d="M5.5 8.5V4a1 1 0 0 1 2 0v3.5M7.5 6.5V3.5a1 1 0 0 1 2 0V7M9.5 7V5a1 1 0 0 1 2 0v4.25c0 2.4-1.5 4-3.75 4C5.6 13.25 4 12 3.25 10.5L2.5 9a1 1 0 0 1 1.7-1l1.3 1.5" />
    </svg>
  ),
};

const STATUS_ICON: Record<HealthStatus, ReactNode> = {
  good: (
    <svg {...g} width={14} height={14}>
      <path d="M8 2.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5ZM5.75 8.1l1.6 1.6 2.9-3.2" />
    </svg>
  ),
  watch: (
    <svg {...g} width={14} height={14}>
      <path d="M8 2.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5ZM8 5.25V8.5M8 10.75v.01" />
    </svg>
  ),
  risk: (
    <svg {...g} width={14} height={14}>
      <path d="M8 2.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5ZM6.25 6.25l3.5 3.5M9.75 6.25l-3.5 3.5" />
    </svg>
  ),
};

const TONE: Record<HealthStatus, string> = {
  good: "text-emerald-600 dark:text-emerald-400",
  watch: "text-amber-600 dark:text-amber-400",
  risk: "text-red-600 dark:text-red-400",
};

function StatusMark({ status, children, className }: { status: HealthStatus; children: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap text-muted-foreground", className)}>
      <span className={cn("flex-none", TONE[status])}>{STATUS_ICON[status]}</span>
      {children}
    </span>
  );
}

/* ── Motion: the gauge, the score and the sparklines move to the new values in 280 ms ── */

/** Eases a vector of numbers to its new values. A different length snaps; reduced motion and the first render do too. */
function useMorph(target: number[]): number[] {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  const raf = useRef(0);
  const key = target.join(",");
  useLayoutEffect(() => {
    const from = current.current;
    cancelAnimationFrame(raf.current);
    if (from.join(",") === key) return;
    if (from.length !== target.length || prefersReducedMotion()) {
      current.current = target;
      setShown(target);
      return;
    }
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / MOTION.slow);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const next = target.map((v, i) => from[i]! + (v - from[i]!) * e);
      current.current = p === 1 ? target : next;
      setShown(current.current);
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return shown;
}

/* ── Summary and action state ── */

type Run = { state: "idle" } | { state: "thinking" } | { state: "streaming"; text: string } | { state: "done"; text: string } | { state: "error"; text: string; message: string };
type Act = { state: "idle" } | { state: "pending" } | { state: "done"; text: string } | { state: "error"; message: string };

const isIterable = (v: unknown): v is AsyncIterable<string> => typeof v === "object" && v !== null && Symbol.asyncIterator in v;
const failure = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

export function AgentHealth({ agent, periods, period: periodProp, defaultPeriod, onPeriodChange, summarize, model, onAction, onSecondary, asOf, cuts = DEFAULT_CUTS, className }: AgentHealthProps) {
  const uid = useId();
  const keys = Object.keys(periods);
  const [kept, setKept] = useState(defaultPeriod ?? keys[0]!);
  const key = periodProp !== undefined && periods[periodProp] ? periodProp : periods[kept] ? kept : keys[0]!;
  const data = periods[key]!;
  const band = bandOf(data.score, cuts);
  const bandSt = bandStatus(band);
  const change = data.previousScore === undefined ? null : data.score - data.previousScore;

  const signals = useMemo(() => data.signals.map((s) => ({ ...s, st: signalStatus(s) })), [data.signals]);
  const flat = useMemo(() => [data.score, ...data.signals.flatMap((s) => s.values)], [data.score, data.signals]);
  const morph = useMorph(flat);
  const score = Math.round(morph[0] ?? data.score);
  const lines: number[][] = [];
  let at = 1;
  for (const s of signals) {
    lines.push(morph.slice(at, at + s.values.length));
    at += s.values.length;
  }

  // Without `asOf`, today is read after mount so the server render matches; the countdown waits for it.
  const [mountedNow, setMountedNow] = useState<number | null>(null);
  useEffect(() => {
    if (asOf !== undefined) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
    setMountedNow(Date.now());
  }, [asOf]);
  const now = asOf ?? mountedNow;
  const ms = data.milestone;
  const days = ms && now !== null ? daysUntil(ms.date, now) : null;
  const pct = ms && now !== null ? stretchPercent(ms, now) : null;

  // What the summary and the action are given: the numbers on screen when they start.
  const healthInput = (): HealthInput => ({
    agent,
    period: key,
    score: data.score,
    band,
    signals: signals.map((s) => ({ id: s.id, label: s.label, description: s.description, value: s.value, status: s.st })),
    milestone: ms ? { label: ms.label, date: new Date(ms.date).toISOString() } : undefined,
  });

  const [run, setRun] = useState<Run>({ state: "idle" });
  const [act, setAct] = useState<Act>({ state: "idle" });
  const runAbort = useRef<AbortController | null>(null);
  const actAbort = useRef<AbortController | null>(null);

  // A new period stops a running summary or action and shows its own text and next step. The abort runs in the same
  // commit as the reset, so an answer that lands right then cannot show under the new period.
  const [shownKey, setShownKey] = useState(key);
  if (key !== shownKey) {
    setShownKey(key);
    setRun({ state: "idle" });
    setAct({ state: "idle" });
  }
  useLayoutEffect(() => {
    runAbort.current?.abort();
    actAbort.current?.abort();
    runAbort.current = actAbort.current = null;
  }, [key]);
  useEffect(
    () => () => {
      runAbort.current?.abort();
      actAbort.current?.abort();
    },
    [],
  );

  const write = async () => {
    if (!summarize) return;
    runAbort.current?.abort();
    const ctl = new AbortController();
    runAbort.current = ctl;
    let text = "";
    setRun({ state: "thinking" });
    try {
      const out = summarize(healthInput(), ctl.signal);
      if (isIterable(out)) {
        for await (const chunk of out) {
          if (ctl.signal.aborted) return;
          text += chunk;
          setRun({ state: "streaming", text });
        }
      } else {
        text = await out;
      }
      if (ctl.signal.aborted) return;
      setRun({ state: "done", text });
    } catch (e) {
      if (ctl.signal.aborted) return;
      setRun({ state: "error", text, message: failure(e, "The model stopped responding. Try again.") });
    }
  };
  const stop = () => {
    runAbort.current?.abort();
    setRun({ state: "idle" });
  };

  const act1 = data.action;
  const perform = async () => {
    if (!act1 || !onAction) return;
    actAbort.current?.abort();
    const ctl = new AbortController();
    actAbort.current = ctl;
    setAct({ state: "pending" });
    try {
      const done = await onAction(act1, healthInput(), ctl.signal);
      if (!ctl.signal.aborted) setAct({ state: "done", text: done || "Done" });
    } catch (e) {
      if (!ctl.signal.aborted) setAct({ state: "error", message: failure(e, "That did not work. Try again.") });
    }
  };

  const written = run.state === "done" || run.state === "streaming" || run.state === "error" ? run.text : null;
  const summaryText = written ?? data.summary ?? null;
  const hasSummary = Boolean(summarize) || Boolean(data.summary);
  const summaryId = `${uid}-summary`;
  const stackedMilestone = days !== null && days > 1;

  return (
    <section aria-label={`Health of ${agent.name}`} className={cn("@container mx-auto w-full max-w-[640px] rounded-2xl border border-border bg-card text-card-foreground", className)}>
      <div className="px-5 pt-5 pb-1 @xl:px-6">
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 items-start gap-3">
            {agent.mark && (
              <span aria-hidden="true" className="mt-0.5 grid size-9 flex-none place-items-center overflow-hidden rounded-[10px] border border-border bg-muted text-foreground [&_img]:size-full [&_img]:object-contain [&_svg]:size-4">
                {agent.mark}
              </span>
            )}
            <div className="min-w-0">
              <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] leading-6 font-medium tracking-[-0.01em]">
                <span className="truncate">{agent.name}</span>
                {agent.environment && (
                  <Badge variant="outline" size="sm">
                    {agent.environment}
                  </Badge>
                )}
              </h3>
              {agent.owner && <p className="text-[13px] text-muted-foreground">{agent.owner.includes(":") ? agent.owner : `Owner: ${agent.owner}`}</p>}
            </div>
          </div>
          {keys.length > 1 && (
            <SegmentedControl
              aria-label="Period"
              size="sm"
              value={key}
              options={keys.map((k) => ({ value: k, label: periodLabel(k) }))}
              onValueChange={(k) => {
                if (periodProp === undefined) setKept(k);
                onPeriodChange?.(k);
              }}
            />
          )}
        </header>

        <div className={cn("mt-4 grid gap-5", ms && "@xl:grid-cols-[auto_minmax(0,1fr)] @xl:items-center")}>
          <div className="justify-self-center">
            <figure className="m-0 flex flex-col items-center gap-1 @xl:flex-row @xl:gap-4">
              <div className="relative h-[98px] w-[140px] flex-none">
                <svg role="img" aria-label={`Health score ${data.score} out of 100, ${BAND_LABEL[band]}.${change === null ? "" : ` ${changeText(change, key)}.`}`} viewBox="0 8 140 98" className="block size-full overflow-visible">
                  <path d="M24.97 96A52 52 0 1 1 115.03 96" pathLength={100} fill="none" strokeWidth={6} strokeLinecap="round" className="stroke-border" />
                  <path d="M24.97 96A52 52 0 1 1 115.03 96" pathLength={100} fill="none" stroke="currentColor" strokeWidth={6} strokeLinecap="round" strokeDasharray={`${Math.max(0, Math.min(100, morph[0] ?? data.score))} 100`} className={TONE[bandSt]} />
                </svg>
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[34%] flex flex-col items-center">
                  <span className="text-[28px] leading-none font-normal tracking-[-0.02em] tabular-nums">{score}</span>
                  <span className="mt-1 text-[13px] text-muted-foreground">out of 100</span>
                </div>
              </div>
              <figcaption className="flex flex-col items-center gap-1 text-center @xl:items-start @xl:text-left">
                <StatusMark status={bandSt}>{BAND_LABEL[band]}</StatusMark>
                {change !== null && (
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
                    <svg viewBox="0 0 12 12" width={10} height={10} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("flex-none", change < 0 && "rotate-180", change === 0 ? "text-muted-foreground" : TONE[change > 0 ? "good" : "risk"])}>
                      <path d="M6 10V2.5M2.75 5.5 6 2.25l3.25 3.25" />
                    </svg>
                    {changeText(change, key)}
                  </span>
                )}
              </figcaption>
            </figure>
          </div>
          {ms && days !== null && (
            <div className="min-w-0 border-t border-border pt-5 @xl:border-t-0 @xl:border-l @xl:py-1 @xl:pl-6">
              <p className="text-[13px] text-muted-foreground">{ms.label}</p>
              <p className="mt-1 flex items-baseline gap-1.5">
                {stackedMilestone ? (
                  <>
                    <span className="sr-only">in </span>
                    <span className="text-[28px] leading-9 font-normal tracking-[-0.02em] tabular-nums">{days}</span>
                    <span className="text-[14px] text-muted-foreground">days</span>
                  </>
                ) : (
                  <span className="text-[22px] leading-9 font-normal tracking-[-0.02em]">{countdownText(days)}</span>
                )}
              </p>
              {pct !== null && <Progress className="mt-3" size="sm" value={pct} valueLabel="none" aria-label={`${ms.label}: ${pct} percent of the way`} />}
            </div>
          )}
        </div>

        <ul aria-label="Signals" className="mt-3 divide-y divide-border">
          {signals.map((s, i) => (
            <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3 @xl:grid-cols-[minmax(0,1fr)_5rem_6rem_5rem]">
              <div className="col-start-1 row-start-1 flex min-w-0 items-start gap-2.5">
                <span aria-hidden="true" className="mt-0.5 flex size-4 flex-none items-center justify-center text-muted-foreground [&>svg]:size-4">
                  {s.icon ?? (s.kind ? KIND_ICON[s.kind] : null)}
                </span>
                <div className="min-w-0">
                  <div className="text-[14px] leading-5 font-medium tracking-[-0.01em]">
                    {s.href ? (
                      <a href={safeHref(s.href)} className="underline-offset-2 hover:underline">
                        {s.label}
                      </a>
                    ) : (
                      s.label
                    )}
                  </div>
                  <p className="text-[13px] leading-[18px] text-muted-foreground">{s.description}</p>
                </div>
              </div>
              <div className="col-start-1 row-start-2 pl-[26px] @xl:col-start-2 @xl:row-start-1 @xl:pl-0">
                <span className={TONE[s.st]}>
                  <Sparkline values={lines[i]!} label={`${s.label}, this period`} color="currentColor" className="w-full max-w-[80px]" width={80} height={24} />
                </span>
              </div>
              <div className="col-start-2 row-start-2 text-right text-[14px] font-normal tabular-nums @xl:col-start-3 @xl:row-start-1">{s.value}</div>
              <div className="col-start-2 row-start-1 justify-self-end @xl:col-start-4">
                <StatusMark status={s.st}>{STATUS_LABEL[s.st]}</StatusMark>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {(hasSummary || act1) && (
        <div className="border-t border-border px-5 py-5 @xl:px-6">
          {hasSummary && (
            <div>
              <div className="flex items-center justify-between gap-3">
                <h4 id={summaryId} className="text-[14px] font-medium tracking-[-0.01em]">
                  Summary
                </h4>
                {(run.state === "thinking" || run.state === "streaming") && (
                  <Button variant="secondary" size="xs" onClick={stop}>
                    Stop
                  </Button>
                )}
                {run.state === "done" && summarize && (
                  <Button variant="quiet" size="sm" onClick={write}>
                    Write again
                  </Button>
                )}
              </div>
              <div aria-labelledby={summaryId} className="mt-2 text-[14px] leading-6">
                {run.state === "thinking" && (
                  <ThinkingState
                    variant="compact"
                    status="thinking"
                    label="Reading the signals…"
                    steps={[
                      { id: "read", kind: "read", title: `Reading ${signals.length} signals`, status: "done" },
                      { id: "write", kind: "step", title: "Writing the summary", status: "running" },
                    ]}
                  />
                )}
                {summaryText !== null && run.state !== "thinking" && <p className="text-foreground">{summaryText}</p>}
                {(run.state === "done" || (summaryText !== null && run.state === "idle" && !summarize)) && model && <p className="mt-2 text-[13px] text-muted-foreground">Written by {model} from the signals above.</p>}
                {summaryText === null && run.state === "idle" && summarize && (
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-muted-foreground">Written from the {signals.length} signals above.</p>
                    <Button variant="secondary" size="sm" onClick={write}>
                      Write summary
                    </Button>
                  </div>
                )}
                {run.state === "idle" && summaryText !== null && summarize && (
                  <div className="mt-2">
                    <Button variant="quiet" size="sm" onClick={write}>
                      Write again
                    </Button>
                  </div>
                )}
                {run.state === "error" && (
                  <div role="alert" className="mt-2 flex items-center gap-2.5 rounded-xl border border-border px-3 py-2">
                    <span className={cn("flex-none", TONE.risk)}>{STATUS_ICON.risk}</span>
                    <span className="min-w-0 flex-1">{run.message}</span>
                    <Button variant="secondary" size="xs" onClick={write}>
                      Try again
                    </Button>
                    <span className="sr-only">The summary failed.</span>
                  </div>
                )}
              </div>
              <p role="status" className="sr-only">
                {run.state === "thinking" ? "Writing the summary." : run.state === "done" ? "Summary ready." : ""}
              </p>
            </div>
          )}
          {act1 && (
            <div className={cn(hasSummary && "mt-4")}>
              <div className="flex flex-col gap-3 @xl:flex-row @xl:items-center @xl:justify-between">
                <p className="min-w-0 text-[14px] leading-6 text-muted-foreground">{act1.text}</p>
                {act1.label && (
                  <div className="flex flex-none flex-wrap items-center gap-2">
                    {act1.secondaryLabel && (
                      <Button variant="quiet" size="sm" disabled={act.state === "pending"} onClick={() => onSecondary?.(act1)}>
                        {act1.secondaryLabel}
                      </Button>
                    )}
                    {act.state === "done" ? (
                      <span className="inline-flex items-center gap-2 text-[14px] text-muted-foreground">
                        <span className={TONE.good}>
                          <svg {...g} width={16} height={16}>
                            <path d="m3.5 8.5 3 3 6-7" />
                          </svg>
                        </span>
                        {act.text}
                      </span>
                    ) : (
                      <Button size="sm" loading={act.state === "pending"} disabled={!onAction} onClick={perform}>
                        {act.state === "error" ? "Try again" : act1.label}
                      </Button>
                    )}
                  </div>
                )}
              </div>
              {act.state === "error" && (
                <p role="alert" className="mt-2 text-[14px] leading-6">
                  {act.message}
                </p>
              )}
              <p role="status" className="sr-only">
                {act.state === "pending" ? `Running: ${act1.label}.` : act.state === "done" ? `Done: ${act1.label}.` : ""}
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default AgentHealth;
