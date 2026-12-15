"use client";
/** @registry name="ai-insight-card" type="ui" title="AI Insight Card" description="A metric card that can tell you why its number moved. Ask and a short explanation types itself out, the causes line up as ranked rows with bars that grow left for losses and right for gains, and a numbered marker lights on the trend line as each cause is mentioned. Rate the answer, stop it, regenerate it or retry after a failure." */

/*
 * AI Insight Card. One metric, its daily trend and an on-demand explanation. Asking runs a short "reading" step (a
 * caller's `explain` promise or the bundled `insight` after a pause), then reveals the answer a few words at a time
 * on a 36ms timer. The whole answer is laid out invisibly underneath, so the card does not grow while it types. Each
 * text segment may name the driver it describes: when the reveal reaches that segment, the driver's marker on the
 * chart and its row light up, and the row's bar grows to its share. One button in the answer footer changes role
 * (Stop / Regenerate / Retry) so focus never drops. The live region speaks once per outcome: the finished answer, a
 * stop or an error. Every request owns an AbortController; Hide, Stop, a new request and unmount abort it.
 * Reduced motion: no typing (the answer appears whole after the reading step), no bar growth, no marker scale.
 */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { Fold, MotionStyle, prefersReducedMotion } from "@/lib/some-uiux/motion";
import { STATE_TEXT } from "@/lib/some-uiux/status";
import { Button } from "../button";
import { ShimmerText } from "../text-animation/shimmer-text";

export interface InsightDriver {
  id: string;
  label: string;
  /** Optional second line under the label. */
  detail?: string;
  /** Signed contribution to the change, in the metric's unit. */
  impact: number;
  /** Index in `series` where the marker for this driver sits. */
  index: number;
}

export interface InsightSegment {
  text: string;
  /** Id of the driver this sentence is about; reaching it lights that driver. */
  driver?: string;
}

export interface Insight {
  segments: InsightSegment[];
  /** Ranked, biggest effect first. Numbered in this order. */
  drivers: InsightDriver[];
}

export interface AiInsightCardProps {
  title: string;
  /** Short period label beside the title, e.g. "Last 14 days". */
  period?: string;
  value: number;
  /** The comparison value; the delta badge is computed from it. */
  previous: number;
  /** What the delta compares against, e.g. "vs previous 14 days". */
  comparisonLabel?: string;
  /** One value per point, oldest first. */
  series: number[];
  /** Labels for the first and last point, shown under the chart. */
  range?: [string, string];
  /** A dashed reference line across the chart, e.g. the previous period's daily average. The label is read to screen readers. */
  reference?: { value: number; label: string };
  /** Formats the value, the reference line and driver impacts (impacts get their own sign). Default grouped integer. */
  format?: (n: number) => string;
  /** A rise is bad news (costs, wait times, churn): flips the colours. */
  lowerIsBetter?: boolean;
  /** Fetches an explanation. Called with an abort signal and the attempt number (1, 2…). */
  explain?: (request: { signal: AbortSignal; attempt: number }) => Promise<Insight>;
  /** Used when `explain` is not set: revealed after a short simulated pause. */
  insight?: Insight;
  /** Status line while the answer is being prepared. Default "Looking through the numbers". */
  readingLabel?: string;
  /** Caption at the foot of the answer, e.g. what the explanation is based on. */
  source?: ReactNode;
  /** Open the answer on mount (and start explaining). Default false. */
  defaultOpen?: boolean;
  onExplain?: (attempt: number) => void;
  onExplained?: (insight: Insight) => void;
  onFeedback?: (vote: "up" | "down" | null) => void;
  className?: string;
}

type Phase = "idle" | "reading" | "typing" | "done" | "stopped" | "error";

interface Word {
  text: string;
  seg: number;
}

const defaultFormat = (n: number) => Math.round(n).toLocaleString("en-US");

/** Words of every segment, in order, each tagged with its segment. Spaces stay attached to the word before. */
export function tokenize(segments: InsightSegment[]): Word[] {
  const out: Word[] = [];
  segments.forEach((s, seg) => {
    for (const m of s.text.matchAll(/\S+\s*/g)) out.push({ text: m[0], seg });
  });
  return out;
}

/** Words revealed per tick: 3 to 6, varied but deterministic. */
export const chunkAt = (i: number) => 3 + ((i * 7) % 4);

/** Signed relative change, or null with no usable comparison. */
export function relativeChange(value: number, previous: number): number | null {
  if (!Number.isFinite(previous) || previous === 0) return null;
  return (value - previous) / Math.abs(previous);
}

const Spark = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden className="size-3.5">
    <path d="M8 1.5c.3 2.9 1.6 4.2 4.5 4.5-2.9.3-4.2 1.6-4.5 4.5-.3-2.9-1.6-4.2-4.5-4.5 2.9-.3 4.2-1.6 4.5-4.5Z" />
    <path d="M12.5 10c.15 1.3.7 1.85 2 2-1.3.15-1.85.7-2 2-.15-1.3-.7-1.85-2-2 1.3-.15 1.85-.7 2-2Z" opacity=".6" />
  </svg>
);
const Thumb = ({ down }: { down?: boolean }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden className={cn("size-4", down && "rotate-180")}>
    <path d="M5 7v6.5H2.5V7H5Zm0 0 2.6-4.6a1.2 1.2 0 0 1 2.2.8L9.3 6h3.3a1.3 1.3 0 0 1 1.3 1.6l-1 4.8a1.4 1.4 0 0 1-1.4 1.1H5" />
  </svg>
);
const Arrow = ({ up }: { up: boolean }) => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cn("size-3", !up && "rotate-180")}>
    <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" />
  </svg>
);

/** Destructive, pulled toward the foreground in light mode so small text keeps its contrast on muted fills. */
const BAD_TEXT = "text-[color-mix(in_oklab,var(--destructive)_72%,var(--foreground))] dark:text-destructive";

const W = 100;
const H = 40;
const PAD = 4;

export function AiInsightCard({
  title,
  period,
  value,
  previous,
  comparisonLabel = "vs previous period",
  series,
  range,
  reference,
  format = defaultFormat,
  lowerIsBetter = false,
  explain,
  insight: localInsight,
  readingLabel = "Looking through the numbers",
  source,
  defaultOpen = false,
  onExplain,
  onExplained,
  onFeedback,
  className,
}: AiInsightCardProps) {
  const uid = useId();
  const panelId = `${uid}-answer`;
  // defaultOpen paints the reading state on the first frame; the mount effect below starts the request.
  const [open, setOpen] = useState(defaultOpen);
  const [phase, setPhase] = useState<Phase>(defaultOpen ? "reading" : "idle");
  const [answer, setAnswer] = useState<Insight | null>(null);
  const [shown, setShown] = useState(0);
  const [error, setError] = useState("");
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const [live, setLive] = useState("");
  const [hover, setHover] = useState<string | null>(null);
  const attempt = useRef(0);
  const ctrl = useRef<AbortController | null>(null);
  const explainRef = useRef(explain);
  const localRef = useRef(localInsight);
  const onExplainedRef = useRef(onExplained);
  useEffect(() => {
    explainRef.current = explain;
    localRef.current = localInsight;
    onExplainedRef.current = onExplained;
  });

  const words = answer ? tokenize(answer.segments) : [];
  const total = words.length;

  const run = () => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    attempt.current += 1;
    const n = attempt.current;
    setOpen(true);
    setPhase("reading");
    setAnswer(null);
    setShown(0);
    setError("");
    setVote(null);
    setLive("");
    onExplain?.(n);
    const fn = explainRef.current;
    const job: Promise<Insight> = fn
      ? fn({ signal: c.signal, attempt: n })
      : new Promise((resolve, reject) => {
          const t = setTimeout(() => (localRef.current ? resolve(localRef.current) : reject(new Error("No explanation is available for this metric."))), 1100);
          c.signal.addEventListener("abort", () => clearTimeout(t));
        });
    job.then(
      (res) => {
        if (c.signal.aborted) return;
        setAnswer(res);
        if (prefersReducedMotion()) finish(res, tokenize(res.segments).length);
        else setPhase("typing");
      },
      (err: unknown) => {
        if (c.signal.aborted) return;
        const msg = err instanceof Error && err.message ? err.message : "Something went wrong while explaining.";
        setPhase("error");
        setError(msg);
        setLive(`Couldn't explain the change. ${msg}`);
      },
    );
  };

  const finish = (res: Insight, count: number) => {
    setShown(count);
    setPhase("done");
    setLive(`Explanation ready. ${res.segments.map((s) => s.text.trim()).join(" ")}`);
    onExplainedRef.current?.(res);
  };

  // The typing timer: one tick reveals the next 3 to 6 words; the last tick settles the answer.
  useEffect(() => {
    if (phase !== "typing" || !answer) return;
    const t = setTimeout(() => {
      const next = Math.min(total, shown + chunkAt(shown));
      if (next >= total) finish(answer, total);
      else setShown(next);
    }, 36);
    return () => clearTimeout(t);
  }, [phase, answer, shown, total]);

  // Opening on mount explains straight away. The timer (cleared on cleanup) keeps a dev double effect to one request.
  useEffect(() => {
    if (!defaultOpen) return;
    const t = setTimeout(run, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount only
  }, []);

  useEffect(() => () => ctrl.current?.abort(), []);

  const stop = () => {
    ctrl.current?.abort();
    if (phase === "typing") {
      setPhase("stopped");
      setLive("Stopped. Part of the explanation is shown.");
    } else {
      setPhase("stopped");
      setLive("Stopped before an answer arrived.");
    }
  };

  const toggle = () => {
    if (open) {
      ctrl.current?.abort();
      setOpen(false);
      if (phase === "reading" || phase === "typing") setPhase(answer && shown > 0 ? "stopped" : "idle");
      return;
    }
    if (phase === "idle" || phase === "error" || (phase === "stopped" && !answer)) run();
    else setOpen(true);
  };

  const castVote = (v: "up" | "down") => {
    const next = vote === v ? null : v;
    setVote(next);
    onFeedback?.(next);
  };

  // Which driver the reader is on, and which have been reached.
  const segStart: number[] = [];
  words.forEach((w, i) => {
    if (segStart[w.seg] === undefined) segStart[w.seg] = i;
  });
  const reached = new Set<string>();
  let current: string | null = null;
  answer?.segments.forEach((s, i) => {
    if (!s.driver || segStart[i] === undefined) return;
    if (segStart[i] < shown) reached.add(s.driver);
  });
  if (phase === "typing" && words[shown - 1]) current = answer?.segments[words[shown - 1].seg]?.driver ?? null;
  const drivers = answer?.drivers ?? [];
  // Drivers that no sentence names are reached once the answer is complete.
  if (phase === "done") drivers.forEach((d) => reached.add(d.id));
  const focus = hover ?? current;
  const maxImpact = Math.max(1, ...drivers.map((d) => Math.abs(d.impact)));

  // Chart geometry: a 100×40 box stretched to the width; markers are HTML placed by percentage.
  const lo = Math.min(...series, reference?.value ?? Infinity);
  const hi = Math.max(...series, reference?.value ?? -Infinity);
  const span = hi - lo || 1;
  const px = (i: number) => (series.length < 2 ? W / 2 : (i / (series.length - 1)) * W);
  const py = (v: number) => PAD + (1 - (v - lo) / span) * (H - PAD * 2);
  const line = series.map((v, i) => `${i ? "L" : "M"}${px(i).toFixed(2)} ${py(v).toFixed(2)}`).join(" ");
  const area = series.length ? `${line} L${W} ${H} L0 ${H} Z` : "";

  const change = relativeChange(value, previous);
  const up = value >= previous;
  const good = change === null || change === 0 ? null : up !== lowerIsBetter;
  const tone = (positive: boolean) => (positive !== lowerIsBetter ? STATE_TEXT.finished : BAD_TEXT);
  const pct = change === null ? null : `${Math.abs(change * 100).toFixed(1)}%`;

  const busy = phase === "reading" || phase === "typing";
  const footerAction =
    phase === "error"
      ? { label: "Retry", onClick: run }
      : busy
        ? { label: "Stop", onClick: stop }
        : { label: "Regenerate", onClick: run };

  return (
    <section aria-labelledby={`${uid}-title`} className={cn("w-full max-w-[600px] min-w-0 rounded-2xl border border-border bg-card text-card-foreground shadow-sm", className)}>
      <MotionStyle />
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 p-4 pb-0 sm:p-5 sm:pb-0">
        <div className="min-w-0">
          <h3 id={`${uid}-title`} className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium text-muted-foreground">
            <span className="text-foreground">{title}</span>
            {period ? <span className="text-xs">{period}</span> : null}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-[28px] leading-8 font-semibold tracking-tight tabular-nums">{format(value)}</span>
            {pct ? (
              <span className={cn("inline-flex items-center gap-0.5 rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums", good === null ? "text-muted-foreground" : good ? STATE_TEXT.finished : BAD_TEXT)}>
                {change ? <Arrow up={up} /> : null}
                <span className="sr-only">{change && change > 0 ? "Up" : change && change < 0 ? "Down" : "Unchanged"}</span>
                {pct}
              </span>
            ) : null}
            <span className="text-xs text-muted-foreground">{comparisonLabel}</span>
          </div>
        </div>
        <Button variant={open ? "secondary" : "primary"} size="sm" icon={open ? undefined : <Spark />} aria-expanded={open} aria-controls={panelId} onClick={toggle}>
          {open ? "Hide answer" : "Why did it change?"}
        </Button>
      </div>

      <div className="px-4 pt-4 sm:px-5">
        <div className="relative h-24" role="img" aria-label={series.length ? `${title}, ${series.length} points from ${format(series[0])} to ${format(series[series.length - 1])}.${reference ? ` Dashed line: ${reference.label}, ${format(reference.value)}.` : ""}` : `${title}: no data`}>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible text-foreground" aria-hidden>
            <path d={area} fill="currentColor" opacity={0.05} />
            {reference ? <line x1={0} x2={W} y1={py(reference.value)} y2={py(reference.value)} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" /> : null}
            <path d={line} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {drivers.map((d, i) => {
            const at = Math.max(0, Math.min(series.length - 1, d.index));
            const lit = reached.has(d.id);
            const on = focus === d.id;
            return (
              <span
                key={d.id}
                aria-hidden
                data-su-insight-marker={lit ? (on ? "active" : "lit") : "off"}
                className={cn(
                  "absolute flex size-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-[10px] font-semibold tabular-nums transition-[opacity,transform,background-color,color,border-color] duration-200 ease-out motion-reduce:transition-none",
                  lit ? "opacity-100" : "scale-50 opacity-0 motion-reduce:scale-100",
                  on ? "scale-110 border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground",
                )}
                style={{ left: `${(px(at) / W) * 100}%`, top: `${(py(series[at] ?? 0) / H) * 100}%` }}
              >
                {i + 1}
              </span>
            );
          })}
        </div>
        {range ? (
          <div className="mt-2 flex justify-between gap-4 text-xs text-muted-foreground">
            <span>{range[0]}</span>
            <span>{range[1]}</span>
          </div>
        ) : null}
      </div>

      <Fold open={open}>
        <div id={panelId} className="mt-4 border-t border-border px-4 pt-4 pb-4 sm:px-5 sm:pb-5" aria-busy={busy || undefined}>
          {phase === "reading" ? (
            <p className="flex min-h-5 items-center gap-2 text-sm text-foreground">
              <span className="text-primary">
                <Spark />
              </span>
              <ShimmerText text={`${readingLabel}…`} />
            </p>
          ) : null}
          {phase === "reading" ? (
            // Placeholder of roughly the answer's size, so the card does not jump when it arrives.
            <div aria-hidden className="mt-3 grid gap-2">
              {["w-full", "w-11/12", "w-2/3"].map((w) => (
                <span key={w} className={cn("h-3 animate-pulse rounded-full bg-muted motion-reduce:animate-none", w)} />
              ))}
              <div className="mt-3 grid gap-4">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-start gap-2.5">
                    <span className="size-5 shrink-0 rounded-full bg-muted" />
                    <div className="grid flex-1 gap-2 pt-1">
                      <span className="h-3 w-1/2 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
                      <span className="h-1.5 w-full rounded-full bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
          {phase === "error" ? (
            <p className="text-sm text-destructive" role="alert">
              <span className="font-medium">Couldn&apos;t explain the change.</span> {error}
            </p>
          ) : null}
          {phase === "stopped" && !answer ? <p className="text-sm text-muted-foreground">Stopped before an answer arrived.</p> : null}

          {answer ? (
            <>
              <div className="grid text-sm leading-6">
                <p aria-hidden className="invisible col-start-1 row-start-1">
                  {answer.segments.map((s, i) => (
                    <span key={i}>{s.text}</span>
                  ))}
                </p>
                <p className="col-start-1 row-start-1">
                  {words.slice(0, shown).map((w, i) => {
                    const d = answer.segments[w.seg].driver;
                    return (
                      <span
                        key={i}
                        className={cn(
                          "animate-[su-ai-insight-word_140ms_ease-out] decoration-1 underline-offset-4 transition-colors motion-reduce:animate-none",
                          d && "underline decoration-border",
                          d && d === focus && "decoration-primary",
                        )}
                      >
                        {w.text}
                      </span>
                    );
                  })}
                  {phase === "stopped" ? <span className="text-muted-foreground"> (stopped)</span> : null}
                </p>
              </div>

              {drivers.length ? (
                <ol className="mt-4 grid gap-1" aria-label="What drove the change">
                  {drivers.map((d, i) => {
                    const lit = reached.has(d.id);
                    const positive = d.impact >= 0;
                    const share = Math.abs(d.impact) / maxImpact;
                    return (
                      <li
                        key={d.id}
                        aria-hidden={!lit || undefined}
                        onPointerEnter={() => setHover(d.id)}
                        onPointerLeave={() => setHover((h) => (h === d.id ? null : h))}
                        className={cn("-mx-2 rounded-lg px-2 py-2 transition-[opacity,background-color] duration-200 motion-reduce:transition-none", lit ? "opacity-100" : "opacity-40", focus === d.id && "bg-muted")}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className={cn("mt-px flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold tabular-nums transition-colors", focus === d.id ? "border-primary bg-primary text-primary-foreground" : "border-border")}>{i + 1}</span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="min-w-0 text-sm font-medium break-words">{d.label}</span>
                              <span className={cn("shrink-0 text-sm font-medium tabular-nums", tone(positive))}>
                                {positive ? "+" : "−"}
                                {format(Math.abs(d.impact))}
                              </span>
                            </div>
                            {d.detail ? <p className="mt-0.5 text-xs text-muted-foreground break-words">{d.detail}</p> : null}
                            <div className="mt-2 grid h-1.5 grid-cols-2 gap-px" aria-hidden>
                              <span className="overflow-hidden rounded-l-full bg-muted">
                                <span
                                  className={cn("block h-full origin-right rounded-l-full transition-transform duration-[240ms] ease-out motion-reduce:transition-none", !positive && (lowerIsBetter ? "bg-current " + STATE_TEXT.finished : "bg-destructive"))}
                                  style={{ transform: `scaleX(${!positive && lit ? share : 0})` }}
                                />
                              </span>
                              <span className="overflow-hidden rounded-r-full bg-muted">
                                <span
                                  className={cn("block h-full origin-left rounded-r-full transition-transform duration-[240ms] ease-out motion-reduce:transition-none", positive && (lowerIsBetter ? "bg-destructive" : "bg-current " + STATE_TEXT.finished))}
                                  style={{ transform: `scaleX(${positive && lit ? share : 0})` }}
                                />
                              </span>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : null}
            </>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            {source ? <span className="min-w-0 text-xs text-muted-foreground">{source}</span> : <span />}
            <div className="ml-auto flex items-center gap-1">
              {phase === "done" ? (
                <>
                  <span className="mr-1 text-xs text-muted-foreground">{vote ? "Thanks" : "Useful?"}</span>
                  <Button variant="ghost" size="xs" icon={<Thumb />} aria-label="Useful" aria-pressed={vote === "up"} onClick={() => castVote("up")} className={cn(vote === "up" && "bg-muted text-foreground")} />
                  <Button variant="ghost" size="xs" icon={<Thumb down />} aria-label="Not useful" aria-pressed={vote === "down"} onClick={() => castVote("down")} className={cn("mr-1", vote === "down" && "bg-muted text-foreground")} />
                </>
              ) : null}
              <Button variant="secondary" size="xs" onClick={footerAction.onClick}>
                {footerAction.label}
              </Button>
            </div>
          </div>
        </div>
      </Fold>
      {!open ? <div className="h-4 sm:h-5" /> : null}
      <p className="sr-only" aria-live="polite">
        {live}
      </p>
    </section>
  );
}

export default AiInsightCard;
