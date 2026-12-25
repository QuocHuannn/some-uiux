"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { useAbortable } from "@/lib/some-uiux/use-abortable";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Badge, type BadgeTone } from "@/components/ui/some-uiux/badge";
import { Button } from "@/components/ui/some-uiux/button";
import { AgentLoader } from "@/components/ui/some-uiux/agent-loader/agent-loader";
import {
  BAND_LABEL,
  bandOf,
  clampScore,
  readAnswer,
  scaleOf,
  signedAscii,
  sortSignals,
  sparkPath,
  trendOf,
  type Band,
  type ExplainAnswer,
  type ExplainContext,
  type LeadSignal,
  type ScorePoint,
} from "./lead-score-utils";

export * from "./lead-score-utils";

export interface LeadScoreProps {
  /** 0 to 100. A value outside that range, or not a number, is clamped. */
  score: number;
  /** The reasons. weight is -100 to 100: positive adds to the score, negative takes away. Drawn largest effect first. */
  signals: LeadSignal[];
  /** Scores over time, oldest first. Two or more points draw the sparkline and set the trend. */
  history?: ScorePoint[];
  /** The score before the last run, for a trend when there is no history. */
  previousScore?: number;
  /** Reasons shown before Show all. Default 5. */
  maxSignals?: number;
  /** Draws "Why did it change?". Cancel aborts the signal; a late or unreadable answer is dropped or shown as an error. */
  onExplain?: (ctx: ExplainContext, signal: AbortSignal) => Promise<ExplainAnswer>;
  /** The heading. Default "Lead score". */
  title?: string;
  /** The line under the heading. */
  subject?: string;
  className?: string;
}

type Panel = { kind: "loading" } | { kind: "error"; message: string } | { kind: "answer"; answer: ExplainAnswer };

const BAND_TONE: Record<Band, BadgeTone> = { cold: "info", warm: "warning", hot: "success" };
const BAND_INK: Record<Band, { ring: string; line: string; dot: string; area: string }> = {
  cold: { ring: "stroke-sky-500", line: "stroke-sky-500", dot: "fill-sky-500", area: "fill-sky-500/12" },
  warm: { ring: "stroke-amber-500", line: "stroke-amber-500", dot: "fill-amber-500", area: "fill-amber-500/12" },
  hot: { ring: "stroke-emerald-500", line: "stroke-emerald-500", dot: "fill-emerald-500", area: "fill-emerald-500/12" },
};
const POSITIVE = "text-emerald-700 dark:text-emerald-300";
const NEGATIVE = "text-red-700 dark:text-red-300";

const noSubscribe = () => () => {};
const readerZone = () => undefined;
const serverZone = () => "UTC" as const;

const RING = 84;
const STROKE = 7;
const RADIUS = 35;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SPARK_W = 133;
const SPARK_H = 44;

const Arrow = ({ up }: { up: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="size-3">
    <path d={up ? "M8 13V3M3.5 7.5L8 3l4.5 4.5" : "M8 3v10M3.5 8.5L8 13l4.5-4.5"} />
  </svg>
);

/** A panel that folds open and shut under the button; it stays in the tree so the height can move. */
function Fold({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div
      aria-hidden={!open || undefined}
      inert={!open}
      className={cn(
        "grid transition-[grid-template-rows,opacity] ease-out motion-reduce:transition-none",
        open ? "grid-rows-[1fr] opacity-100 duration-[180ms]" : "grid-rows-[0fr] opacity-0 duration-[120ms]",
      )}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

/** A lead's score and the reasons behind it: a ring with the band, a trend and sparkline, signed bars with their source, and a model's answer to "Why did it change?". */
export function LeadScore({ score: scoreProp, signals: signalsProp, history, previousScore, maxSignals = 5, onExplain, title = "Lead score", subject, className }: LeadScoreProps) {
  const ids = useId();
  const score = clampScore(scoreProp);
  const band = bandOf(score);
  const ink = BAND_INK[band];
  const signals = useMemo(() => sortSignals(signalsProp), [signalsProp]);
  const scale = useMemo(() => scaleOf(signals), [signals]);
  const limit = Math.max(1, Math.floor(Number.isFinite(maxSignals) ? maxSignals : 5));
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? signals : signals.slice(0, limit);
  // The reader's zone is unknown to the server: the server and the hydrating render write the day in UTC.
  const zone = useSyncExternalStore(noSubscribe, readerZone, serverZone);
  const trend = trendOf(score, history, previousScore, zone);
  const spark = useMemo(() => (history ? sparkPath(history, SPARK_W, SPARK_H) : undefined), [history]);

  const [panel, setPanel] = useState<Panel | null>(null);
  const [lastPanel, setLastPanel] = useState<Panel | null>(null);
  if (panel && panel !== lastPanel) setLastPanel(panel);
  const content = panel ?? lastPanel;
  const { next: nextSignal, cancel: cancelRun } = useAbortable();
  const call = useRef(0);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // An answer is about the score it was asked for: when the score moves, the panel and a run in flight go away.
  useEffect(
    () => () => {
      call.current++;
      cancelRun();
      setPanel(null);
    },
    [score, cancelRun],
  );

  const ask = async () => {
    if (!onExplain) return;
    const signal = nextSignal();
    const n = ++call.current;
    setPanel({ kind: "loading" });
    let answer: ExplainAnswer | undefined;
    let message = "";
    try {
      answer = readAnswer(await onExplain({ from: trend ? score - trend.delta : undefined, to: score, signals }, signal));
      if (!answer) message = "The answer could not be read.";
    } catch (e) {
      message = e instanceof Error && e.message ? e.message : "The answer did not come through.";
    }
    // A late answer (cancelled, asked again, score moved or unmounted since) is dropped.
    if (!mounted.current || n !== call.current || signal.aborted) return;
    setPanel(answer ? { kind: "answer", answer } : { kind: "error", message });
  };

  const close = () => {
    call.current++;
    cancelRun();
    setPanel(null);
  };

  const trendTone = !trend || trend.delta === 0 ? "bg-muted text-muted-foreground" : trend.delta > 0 ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" : "bg-red-500/12 text-red-700 dark:text-red-300";
  const trendText = trend ? `${trend.delta === 0 ? "No change" : signedAscii(trend.delta)} since ${trend.since ?? "the last run"}` : "";

  return (
    <section aria-labelledby={`${ids}-title`} className={cn("@container flex w-full flex-col rounded-2xl border bg-card p-5 text-card-foreground shadow-xs", className)}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id={`${ids}-title`} className="text-[15px] leading-[22px] font-semibold">
            {title}
          </h3>
          {subject && <p className="text-[12.5px] leading-[18px] text-muted-foreground">{subject}</p>}
        </div>
        <Badge tone={BAND_TONE[band]} size="md" className="mt-0.5 flex-none">
          {BAND_LABEL[band]}
        </Badge>
      </header>

      <div className="mt-4 flex items-center gap-5">
        <div aria-hidden className="relative flex-none" style={{ width: RING, height: RING }}>
          <svg viewBox={`0 0 ${RING} ${RING}`} className="size-full -rotate-90" fill="none">
            <circle cx={RING / 2} cy={RING / 2} r={RADIUS} strokeWidth={STROKE} className="stroke-border" />
            <circle
              cx={RING / 2}
              cy={RING / 2}
              r={RADIUS}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - score / 100)}
              className={cn("transition-[stroke-dashoffset,stroke] duration-[280ms] ease-in-out motion-reduce:transition-none", ink.ring)}
            />
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center">
            <AnimatedNumber value={score} className="text-[28px] leading-8 font-semibold tracking-tight" />
            <span className="-mt-0.5 text-[11px] leading-3.5 text-muted-foreground">of 100</span>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
          <p className="text-[13px] leading-5 text-muted-foreground">
            {BAND_LABEL[band]} lead, score {score} of 100
          </p>
          {trend && (
            <span className={cn("inline-flex h-[22px] items-center gap-1 rounded-full px-[9px] text-[12px] font-medium", trendTone)}>
              {trend.delta !== 0 && <Arrow up={trend.delta > 0} />}
              {trendText}
            </span>
          )}
        </div>

        {spark && (
          <svg aria-hidden viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} width={SPARK_W} height={SPARK_H} className="flex-none overflow-visible @max-[420px]:hidden" fill="none">
            <path d={spark.area} className={cn("stroke-none", ink.area)} />
            <path d={spark.line} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={ink.line} />
            <circle cx={spark.end[0]} cy={spark.end[1]} r="2.5" className={cn("stroke-none", ink.dot)} />
          </svg>
        )}
      </div>

      {signals.length > 0 && (
        <>
          <h4 className="mt-[22px] text-[12px] leading-4 font-normal tracking-[0.04em] text-muted-foreground uppercase">Top reasons</h4>
          <ul id={`${ids}-signals`} className="mt-px">
            {shown.map((s) => (
              <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_min(40%,191px)_35px] items-center border-t py-[7px] first:border-t-0">
                <div className="min-w-0 pr-3">
                  <p className="truncate text-[13px] leading-5 font-medium">{s.label}</p>
                  {(s.source || s.detail) && <p className="truncate text-[12px] leading-[18px] text-muted-foreground">{[s.source, s.detail].filter(Boolean).join(" · ")}</p>}
                </div>
                <div aria-hidden className="relative h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "absolute inset-y-0 rounded-full transition-[width] duration-[280ms] ease-in-out motion-reduce:transition-none",
                      s.weight < 0 ? "right-1/2 bg-red-500/80 dark:bg-red-400/80" : "left-1/2 bg-emerald-500/80 dark:bg-emerald-400/80",
                    )}
                    style={{ width: `${(Math.abs(s.weight) / scale) * 50}%` }}
                  />
                </div>
                <p className={cn("text-right text-[13px] leading-5 font-semibold tabular-nums", s.weight < 0 ? NEGATIVE : POSITIVE)}>
                  <span className="sr-only">{s.weight < 0 ? "takes away " : "adds "}</span>
                  {signedAscii(s.weight)}
                </p>
              </li>
            ))}
          </ul>
          {signals.length > limit && (
            <div className="flex pt-px pb-2">
              <Button variant="quiet" size="sm" className="-ml-0.5 h-[18px]" aria-expanded={expanded} aria-controls={`${ids}-signals`} onClick={() => setExpanded((v) => !v)}>
                {expanded ? "Show fewer" : `Show all ${signals.length}`}
              </Button>
            </div>
          )}
        </>
      )}

      {onExplain && (
        <div className="mt-[9px] border-t pt-[17px]">
          <Button variant="secondary" size="sm" disabled={panel?.kind === "loading"} aria-expanded={panel !== null} aria-controls={`${ids}-panel`} onClick={() => void ask()}>
            Why did it change?
          </Button>
          <Fold open={panel !== null}>
            <div id={`${ids}-panel`} className="pt-4">
              <div className="rounded-xl border bg-muted/40">
                {content?.kind === "loading" && (
                  <div role="status" className="flex items-center justify-between gap-3 py-3 pr-2 pl-3.5">
                    <AgentLoader phase="think" label="Comparing the signals" className="min-h-7" />
                    <Button variant="ghost" size="sm" onClick={close}>
                      Cancel
                    </Button>
                  </div>
                )}
                {content?.kind === "error" && (
                  <div role="alert" className="flex items-center justify-between gap-3 py-3 pr-2 pl-3.5">
                    <p className="text-[13px] leading-5 text-red-700 dark:text-red-300">{content.message}</p>
                    <div className="flex flex-none items-center gap-1">
                      <Button variant="secondary" size="sm" onClick={() => void ask()}>
                        Try again
                      </Button>
                      <Button variant="ghost" size="sm" onClick={close}>
                        Close
                      </Button>
                    </div>
                  </div>
                )}
                {content?.kind === "answer" && (
                  <div role="status" className="p-3.5">
                    <p className="text-[13px] leading-5">{content.answer.summary}</p>
                    {content.answer.changes.length > 0 && (
                      <ul className="mt-3 flex flex-col gap-[5px]">
                        {content.answer.changes.map((c, i) => (
                          <li key={`${c.label}-${i}`} className="flex text-[13px] leading-5">
                            <span className={cn("w-[34px] flex-none font-semibold tabular-nums", c.delta < 0 ? NEGATIVE : POSITIVE)}>{signedAscii(c.delta)}</span>
                            <span className="min-w-0">
                              {c.label}
                              {c.source && <span className="text-muted-foreground"> · {c.source}</span>}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-3 flex justify-end">
                      <Button variant="ghost" size="xs" onClick={close}>
                        Close
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Fold>
        </div>
      )}
    </section>
  );
}

export default LeadScore;
